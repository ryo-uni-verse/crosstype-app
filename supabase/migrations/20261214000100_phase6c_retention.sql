-- =============================================================================
-- CrossType Phase 6-C（2/2）: 記憶の定着
--   1. 問題の単元（questions.unit。「科目 > 単元」の形で書く）と、問題集の一括保存の対応
--   2. 間隔反復（user_question_stats.srs_*）
--        段階 1〜5 の次の復習まで: 1・3・7・14・30 日
--        クイズ形式で、ヒントなし・ミスなしで答えた → 復習日が来ていれば 1 段階上げる
--        クイズ形式で、ミスした・ヒントを見た・途中で終わった → 段階 1 に戻す
--        学習形式（見ながら打つ）→ 初めての問題だけ段階 1（覚えはじめ）。段階は上げない
--   3. 練習の保存（submit_practice_session）で間隔反復を更新し、結果を返す
--   4. 今日の復習の出題（get_review_queue）・定着の集計（get_retention_summary / get_class_retention）
-- 日付はすべて日本時間で数える。
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. 単元
-- -----------------------------------------------------------------------------
alter table public.questions
  add column unit text check (char_length(unit) between 1 and 60);
create index questions_set_unit_idx on public.questions (set_id, unit);

grant update (unit) on public.questions to authenticated;

create or replace function public.save_question_set(p_set_id uuid, p_questions jsonb)
returns integer
language plpgsql
volatile
security invoker
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_count integer;
begin
  if v_uid is null then
    raise exception 'not authenticated' using errcode = '42501';
  end if;
  if not exists (select 1 from public.question_sets s
                  where s.id = p_set_id
                    and (s.created_by = v_uid or (s.created_by is null and public.is_admin()))) then
    raise exception 'question set not found' using errcode = 'P0002';
  end if;
  if p_questions is null or jsonb_typeof(p_questions) <> 'array' then
    raise exception 'invalid questions' using errcode = '22023';
  end if;
  v_count := jsonb_array_length(p_questions);
  if v_count > 500 then
    raise exception 'too many questions' using errcode = '22023';
  end if;

  create temporary table if not exists pg_temp.incoming (
    ord          integer,
    id           uuid,
    display_text text,
    reading_kana text,
    prompt_hint  text,
    explanation  text,
    input_type   public.input_type,
    difficulty   smallint,
    unit         text
  ) on commit drop;
  truncate pg_temp.incoming;

  insert into pg_temp.incoming
  select x.n::integer - 1,
         -- 他の問題集の ID は使わない（この問題集の問題だけを更新対象にする）
         (select q.id from public.questions q
           where q.set_id = p_set_id
             and q.id::text = lower(x.e ->> 'id')),
         nullif(btrim(x.e ->> 'display_text'), ''),
         nullif(btrim(x.e ->> 'reading_kana'), ''),
         nullif(btrim(x.e ->> 'prompt_hint'), ''),
         nullif(btrim(x.e ->> 'explanation'), ''),
         (x.e ->> 'input_type')::public.input_type,
         coalesce((x.e ->> 'difficulty')::smallint, 2),
         left(nullif(btrim(x.e ->> 'unit'), ''), 60)
  from jsonb_array_elements(p_questions) with ordinality as x(e, n);

  if exists (select 1 from pg_temp.incoming where display_text is null or input_type is null) then
    raise exception 'display_text and input_type are required' using errcode = '22023';
  end if;
  -- 同じ ID を 2 回使ったら 2 回目以降は新しい問題として扱う
  update pg_temp.incoming i set id = null
   where i.id is not null
     and exists (select 1 from pg_temp.incoming j where j.id = i.id and j.ord < i.ord);

  delete from public.questions q
   where q.set_id = p_set_id
     and not exists (select 1 from pg_temp.incoming i where i.id = q.id);

  update public.questions q
     set display_text = i.display_text,
         reading_kana = case when i.input_type = 'romaji' then i.reading_kana end,
         prompt_hint  = i.prompt_hint,
         explanation  = i.explanation,
         input_type   = i.input_type,
         difficulty   = i.difficulty,
         unit         = i.unit,
         sort_order   = i.ord
    from pg_temp.incoming i
   where q.id = i.id and q.set_id = p_set_id;

  insert into public.questions (set_id, display_text, reading_kana, prompt_hint, explanation, input_type, difficulty, unit, sort_order)
  select p_set_id, i.display_text, case when i.input_type = 'romaji' then i.reading_kana end,
         i.prompt_hint, i.explanation, i.input_type, i.difficulty, i.unit, i.ord
  from pg_temp.incoming i
  where i.id is null
  order by i.ord;

  -- updated_at はトリガーが更新する（利用者は updated_at 列を直接更新できない）
  update public.question_sets set title = title where id = p_set_id;
  return v_count;
end;
$$;

-- -----------------------------------------------------------------------------
-- 2. 間隔反復
--   srs_stage        0 = まだ覚えはじめていない / 1〜5（5 = 定着）
--   srs_due_on       次に復習する日（日本時間）
--   srs_reviewed_on  最後に段階を更新した日
-- -----------------------------------------------------------------------------
alter table public.user_question_stats
  add column srs_stage       smallint not null default 0 check (srs_stage between 0 and 5),
  add column srs_due_on      date,
  add column srs_reviewed_on date;
create index user_question_stats_due_idx
  on public.user_question_stats (user_id, srs_due_on) where srs_stage > 0;

-- これまでに取り組んだ問題は「覚えはじめ」とし、最後に打った翌日を復習日にする
update public.user_question_stats
   set srs_stage = 1,
       srs_due_on = (last_played_at at time zone 'Asia/Tokyo')::date + 1
 where srs_stage = 0;

create or replace function public.jst_today()
returns date
language sql stable
set search_path = ''
as $$
  select (now() at time zone 'Asia/Tokyo')::date;
$$;

create or replace function public.srs_interval_days(p_stage integer)
returns integer
language sql immutable
set search_path = ''
as $$
  select case p_stage when 1 then 1 when 2 then 3 when 3 then 7 when 4 then 14 when 5 then 30 else 1 end;
$$;

-- 1 回のプレイの問題別結果から、段階と復習日を更新する（submit_practice_session からだけ呼ぶ）。
-- 戻り値: [{question_id, stage, previous_stage, due_on, due_in}]（変わらなかった問題も含む。due_in = 復習日まであと何日）
create or replace function public.apply_srs(p_user uuid, p_format public.play_format, p_stats jsonb)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_today date := public.jst_today();
  v_out   jsonb := '[]'::jsonb;
  r       record;
  v_cur   public.user_question_stats%rowtype;
  v_stage smallint;
  v_due   date;
begin
  for r in
    select q.id,
           -- クイズとして出題された問題か（コードとヒントのない問題はクイズ形式でも表示打ち）
           (p_format = 'quiz' and q.input_type <> 'code' and q.prompt_hint is not null) as is_quiz,
           bool_or(coalesce((e ->> 'misses')::integer, 0) > 0
                   or coalesce((e ->> 'hint_level')::integer, 0) > 0
                   or not coalesce((e ->> 'completed')::boolean, true)) as failed
    from jsonb_array_elements(coalesce(p_stats, '[]'::jsonb)) as e
    join public.questions q
      on q.id = case when (e ->> 'question_id') ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
                     then (e ->> 'question_id')::uuid end
    group by q.id, q.input_type, q.prompt_hint
  loop
    select * into v_cur from public.user_question_stats
     where user_id = p_user and question_id = r.id
     for update;
    if not found then
      continue;
    end if;

    v_stage := v_cur.srs_stage;
    v_due   := v_cur.srs_due_on;
    if r.is_quiz and r.failed then
      v_stage := 1;
      v_due   := v_today + 1;
    elsif r.is_quiz then
      -- 復習日より前に答えられても段階は上げない（同じ日に何度も解いて段階を稼げないように）
      if v_cur.srs_stage = 0 or v_cur.srs_due_on is null or v_cur.srs_due_on <= v_today then
        v_stage := least(5, v_cur.srs_stage + 1);
        v_due   := v_today + public.srs_interval_days(v_stage);
      end if;
    elsif v_cur.srs_stage = 0 then
      v_stage := 1;
      v_due   := v_today + 1;
    end if;

    if v_stage <> v_cur.srs_stage or v_due is distinct from v_cur.srs_due_on then
      update public.user_question_stats
         set srs_stage = v_stage, srs_due_on = v_due, srs_reviewed_on = v_today
       where user_id = p_user and question_id = r.id;
    end if;

    v_out := v_out || jsonb_build_object(
      'question_id', r.id, 'stage', v_stage, 'previous_stage', v_cur.srs_stage,
      'due_on', v_due, 'due_in', v_due - v_today);
  end loop;
  return v_out;
end;
$$;

-- -----------------------------------------------------------------------------
-- 3. 練習の保存（6-B 版に間隔反復の更新を足す）
-- -----------------------------------------------------------------------------
create or replace function public.submit_practice_session(p jsonb)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_uid      uuid := (select auth.uid());
  v_token    uuid;
  v_start    public.play_starts%rowtype;
  v_duration numeric;
  v_result   jsonb;
  v_status   text := 'ok';
  v_srs      jsonb;
begin
  if v_uid is null then
    raise exception 'not authenticated' using errcode = '42501';
  end if;
  if p is null or jsonb_typeof(p) <> 'object' or p ->> 'mode' = 'evaluation' then
    raise exception 'invalid payload' using errcode = '22023';
  end if;

  v_token := case when (p ->> 'play_token') ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
                  then (p ->> 'play_token')::uuid end;
  select * into v_start from public.play_starts
   where id = v_token and user_id = v_uid
   for update;
  if not found or v_start.used_at is not null then
    raise exception 'invalid or already used play token' using errcode = '22023';
  end if;

  -- 申告時間はサーバーで測った経過時間 + 5 秒（通信の猶予）を超えられない
  v_duration := (p ->> 'duration_sec')::numeric;
  if v_duration is null or v_duration > extract(epoch from now() - v_start.started_at) + 5 then
    raise exception 'duration exceeds server-side elapsed time' using errcode = '22023';
  end if;

  update public.play_starts set used_at = now() where id = v_token;
  v_result := public.submit_play_session(p - 'play_token');

  -- 人の上限を大きく超える記録は保存するが、確認が済むまでランキングに載せない
  if (v_result ->> 'effective_wpm')::numeric > 150 then
    v_status := 'flagged';
    update public.play_sessions
       set ranking_status = 'flagged', ranking_note = '実効WPM が 150 を超えています（自動判定）'
     where id = (v_result ->> 'session_id')::uuid;
  end if;

  v_srs := public.apply_srs(v_uid, (p ->> 'format')::public.play_format, p -> 'question_stats');

  return v_result || jsonb_build_object('ranking_status', v_status, 'srs', v_srs);
end;
$$;

-- -----------------------------------------------------------------------------
-- 4. 今日の復習の出題
--   復習日が来た問題（古い順・段階の低い順）を先に、足りない分を
--   まだ取り組んでいない公式問題（クイズにできるもの）からランダムに選ぶ
-- -----------------------------------------------------------------------------
create or replace function public.get_review_queue(
  p_subject public.subject_code default null,
  p_limit   integer default 20
)
returns table (
  id            uuid,
  display_text  text,
  reading_kana  text,
  prompt_hint   text,
  explanation   text,
  input_type    public.input_type,
  difficulty    smallint,
  unit          text,
  subject       public.subject_code,
  srs_stage     smallint,
  srs_due_on    date,
  is_new        boolean
)
language sql
volatile
security invoker
set search_path = ''
as $$
  with params as (
    select least(greatest(coalesce(p_limit, 20), 1), 50) as lim, public.jst_today() as today
  ),
  due as (
    select q.id, q.display_text, q.reading_kana, q.prompt_hint, q.explanation, q.input_type, q.difficulty,
           q.unit, qs.subject, st.srs_stage, st.srs_due_on, false as is_new
    from public.user_question_stats st
    join public.questions q on q.id = st.question_id
    join public.question_sets qs on qs.id = q.set_id
    cross join params
    where st.user_id = (select auth.uid())
      and st.srs_stage > 0
      and st.srs_due_on <= params.today
      and not qs.is_official_test_pool
      and (p_subject is null or qs.subject = p_subject)
    order by st.srs_due_on, st.srs_stage, st.last_played_at
    limit (select lim from params)
  ),
  fresh as (
    select q.id, q.display_text, q.reading_kana, q.prompt_hint, q.explanation, q.input_type, q.difficulty,
           q.unit, qs.subject, 0::smallint, null::date, true
    from public.questions q
    join public.question_sets qs on qs.id = q.set_id
    where qs.created_by is null and qs.is_public and not qs.is_official_test_pool
      and q.input_type <> 'code' and q.prompt_hint is not null
      and (p_subject is null or qs.subject = p_subject)
      and not exists (select 1 from public.user_question_stats st
                       where st.user_id = (select auth.uid()) and st.question_id = q.id and st.srs_stage > 0)
    order by random()
    limit greatest((select lim from params) - (select count(*) from due), 0)
  )
  select * from due
  union all
  select * from fresh;
$$;

-- -----------------------------------------------------------------------------
-- 5. 定着の集計（教科ごと）。p_user_id = NULL で自分。担任は生徒の分を見られる（RLS）
--   対象: 公式の練習用問題 ＋ 自分が取り組んだ問題（教員の問題集を含む）
-- -----------------------------------------------------------------------------
create or replace function public.get_retention_summary(p_user_id uuid default null)
returns table (
  subject         public.subject_code,
  total_questions bigint,
  stage_0         bigint,
  stage_1         bigint,
  stage_2         bigint,
  stage_3         bigint,
  stage_4         bigint,
  stage_5         bigint,
  due_today       bigint
)
language sql stable
security invoker
set search_path = ''
as $$
  with target as (
    select coalesce(p_user_id, (select auth.uid())) as uid, public.jst_today() as today
  ),
  universe as (
    select q.id, qs.subject, st.srs_stage, st.srs_due_on
    from public.questions q
    join public.question_sets qs on qs.id = q.set_id
    cross join target t
    left join public.user_question_stats st on st.question_id = q.id and st.user_id = t.uid
    where not qs.is_official_test_pool
      and ((qs.created_by is null and qs.is_public) or st.srs_stage > 0)
  )
  select u.subject,
         count(*),
         count(*) filter (where coalesce(u.srs_stage, 0) = 0),
         count(*) filter (where u.srs_stage = 1),
         count(*) filter (where u.srs_stage = 2),
         count(*) filter (where u.srs_stage = 3),
         count(*) filter (where u.srs_stage = 4),
         count(*) filter (where u.srs_stage = 5),
         count(*) filter (where u.srs_stage > 0 and u.srs_due_on <= (select today from target))
  from universe u
  group by u.subject
  order by u.subject;
$$;

-- クラス全体の定着（担任と管理者）。教科ごとの合計
create or replace function public.get_class_retention(p_class_id uuid)
returns table (
  subject         public.subject_code,
  total_questions bigint,
  member_count    bigint,
  mastered        bigint,
  learning        bigint,
  due_today       bigint
)
language plpgsql stable
security definer
set search_path = ''
as $$
begin
  if not (public.is_class_teacher(p_class_id) or public.is_admin()) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  return query
  with members as (
    select m.user_id from public.class_members m where m.class_id = p_class_id
  ),
  official as (
    select q.id, qs.subject
    from public.questions q
    join public.question_sets qs on qs.id = q.set_id
    where qs.created_by is null and qs.is_public and not qs.is_official_test_pool
  ),
  totals as (
    select o.subject, count(*) as n from official o group by o.subject
  ),
  progress as (
    select o.subject,
           count(*) filter (where st.srs_stage = 5) as mastered,
           count(*) filter (where st.srs_stage between 1 and 4) as learning,
           count(*) filter (where st.srs_stage > 0 and st.srs_due_on <= public.jst_today()) as due
    from public.user_question_stats st
    join members mb on mb.user_id = st.user_id
    join official o on o.id = st.question_id
    group by o.subject
  )
  select t.subject, t.n, (select count(*) from members),
         coalesce(p.mastered, 0), coalesce(p.learning, 0), coalesce(p.due, 0)
  from totals t
  left join progress p on p.subject = t.subject
  order by t.subject;
end;
$$;

-- -----------------------------------------------------------------------------
-- 6. 権限
-- -----------------------------------------------------------------------------
revoke all on function public.apply_srs(uuid, public.play_format, jsonb) from public, anon, authenticated;
revoke all on function public.get_review_queue(public.subject_code, integer) from public, anon;
revoke all on function public.get_retention_summary(uuid) from public, anon;
revoke all on function public.get_class_retention(uuid) from public, anon;
grant execute on function public.get_review_queue(public.subject_code, integer) to authenticated;
grant execute on function public.get_retention_summary(uuid) to authenticated;
grant execute on function public.get_class_retention(uuid) to authenticated;
grant execute on function public.jst_today() to authenticated;
grant execute on function public.srs_interval_days(integer) to authenticated;
