-- =============================================================================
-- Phase 8-B-1: 習熟度の仕組みの見直し・今日の復習は 1 日 10 問・卒業
--
-- 間隔反復（user_question_stats.srs_*）の新しい規則（日付は日本時間）
--   段階 1〜4 の次の復習まで: 1・3・7・14 日。段階 5 = 卒業（定着済み）。卒業した問題は復習に出さない
--   クイズ形式（お題だけを見て思い出して打つ）で
--     ミスした・途中で終わった                     → 段階 1 に戻す（翌日）
--     ヒントを使ったが、ミスなしで打ち切った（ヒントあり正答）→ 段階は据え置き、翌日もう一度。連続は 0 に戻す
--     ヒントなし・ミスなし
--       復習日（または初めて）なら                  → 1 段階上げる（最大 4）
--       復習日にヒントなし・ミスなしが 2 回続いたら → 卒業（段階 5）
--       復習日より前なら                            → 変えない（同じ日に何度も解いて稼げないように）
--   学習形式（見ながら打つ）→ 初めての問題だけ段階 1。段階は上げない
--   卒業した問題は、単元の練習で打っても状態を変えない。説明文（写して打つ形式）は今までどおり対象外
-- 今日の復習: 1 日 10 問まで（復習モードで答えた数を数える）。そのうち新しい問題は 1 回 3 問まで。
--   10 問に達したか、答えたあとに今日の分が残っていなければ「今日の復習クリア」
-- これまでの段階 5（30 日後の復習まで進んだ問題）は、そのまま卒業として引き継ぐ
-- =============================================================================

-- 1. 復習日にヒントなし・ミスなしで答えた回数の連続
alter table public.user_question_stats
  add column clean_streak smallint not null default 0 check (clean_streak between 0 and 2);

-- これまでの段階 5 は卒業。卒業した問題には復習日がない
update public.user_question_stats set srs_due_on = null where srs_stage = 5 and srs_due_on is not null;

-- 段階 1〜4 の間隔（5 = 卒業は復習しない）
create or replace function public.srs_interval_days(p_stage integer)
returns integer
language sql immutable
set search_path = ''
as $$
  select case p_stage when 1 then 1 when 2 then 3 when 3 then 7 when 4 then 14 else 1 end;
$$;

-- 2. 間隔反復の更新
create or replace function public.apply_srs(p_user uuid, p_format public.play_format, p_stats jsonb)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_today  date := public.jst_today();
  v_out    jsonb := '[]'::jsonb;
  r        record;
  v_cur    public.user_question_stats%rowtype;
  v_stage  smallint;
  v_due    date;
  v_streak smallint;
  v_review boolean;
begin
  for r in
    select q.id,
           -- クイズとして出題された問題か（コードとヒントのない問題はクイズ形式でも表示打ち）
           (p_format = 'quiz' and q.input_type <> 'code' and q.prompt_hint is not null) as is_quiz,
           bool_or(coalesce((e ->> 'misses')::integer, 0) > 0
                   or not coalesce((e ->> 'completed')::boolean, true)) as missed,
           bool_or(coalesce((e ->> 'hint_level')::integer, 0) > 0) as hinted
    from jsonb_array_elements(coalesce(p_stats, '[]'::jsonb)) as e
    join public.questions q
      on q.id = case when (e ->> 'question_id') ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
                     then (e ->> 'question_id')::uuid end
    -- 説明文は模範解答を写して打つ形式なので、記憶の段階・復習日には数えない（7-D と同じ）
    where q.kind <> 'explain'
    group by q.id, q.input_type, q.prompt_hint
  loop
    select * into v_cur from public.user_question_stats
     where user_id = p_user and question_id = r.id
     for update;
    if not found then
      continue;
    end if;

    v_stage  := v_cur.srs_stage;
    v_due    := v_cur.srs_due_on;
    v_streak := v_cur.clean_streak;
    -- 復習日が来ている（覚えはじめ以降で、復習日が今日以前）
    v_review := v_cur.srs_stage between 1 and 4 and (v_cur.srs_due_on is null or v_cur.srs_due_on <= v_today);

    if v_cur.srs_stage = 5 then
      null;  -- 卒業済み: 変えない
    elsif r.is_quiz and r.missed then
      v_stage := 1; v_due := v_today + 1; v_streak := 0;
    elsif r.is_quiz and r.hinted then
      v_stage := greatest(v_cur.srs_stage, 1); v_due := v_today + 1; v_streak := 0;
    elsif r.is_quiz then
      if v_cur.srs_stage = 0 or v_review then
        v_streak := case when v_review then least(v_cur.clean_streak + 1, 2) else 0 end;
        if v_streak >= 2 then
          v_stage := 5; v_due := null;
        else
          v_stage := least(4, v_cur.srs_stage + 1);
          v_due   := v_today + public.srs_interval_days(v_stage);
        end if;
      end if;
    elsif v_cur.srs_stage = 0 then
      v_stage := 1; v_due := v_today + 1;
    end if;

    if v_stage <> v_cur.srs_stage or v_due is distinct from v_cur.srs_due_on or v_streak <> v_cur.clean_streak then
      update public.user_question_stats
         set srs_stage = v_stage, srs_due_on = v_due, clean_streak = v_streak, srs_reviewed_on = v_today
       where user_id = p_user and question_id = r.id;
    end if;

    v_out := v_out || jsonb_build_object(
      'question_id', r.id, 'stage', v_stage, 'previous_stage', v_cur.srs_stage,
      'due_on', v_due, 'due_in', v_due - v_today, 'graduated', v_stage = 5 and v_cur.srs_stage <> 5);
  end loop;
  return v_out;
end;
$$;
revoke all on function public.apply_srs(uuid, public.play_format, jsonb) from public, anon, authenticated;

-- 3. 今日の復習の進み具合（自分の分）
create function public.review_day_status(p_subject public.subject_code default null)
returns jsonb
language sql
stable
set search_path = ''
as $$
  with p as (
    select (select auth.uid()) as uid, public.jst_today() as today, 10 as day_limit
  ),
  answered as (
    select coalesce(sum(s.questions_answered), 0)::integer as n
    from public.play_sessions s, p
    where s.user_id = p.uid
      and s.mode = 'review'
      and s.created_at >= (p.today::timestamp at time zone 'Asia/Tokyo')
  ),
  due as (
    select count(*)::integer as n
    from public.user_question_stats st
    join public.questions q on q.id = st.question_id
    join public.question_sets qs on qs.id = q.set_id
    cross join p
    where st.user_id = p.uid
      and st.srs_stage between 1 and 4
      and st.srs_due_on <= p.today
      and not qs.is_official_test_pool
      and q.status = 'published'
      and q.kind <> 'explain'
      and (p_subject is null or qs.subject = p_subject)
  )
  select jsonb_build_object(
    'limit', p.day_limit,
    'answered', a.n,
    'remaining', greatest(p.day_limit - a.n, 0),
    'due', d.n,
    'cleared', a.n >= p.day_limit or (a.n > 0 and d.n = 0))
  from p, answered a, due d;
$$;
revoke all on function public.review_day_status(public.subject_code) from public, anon;
grant execute on function public.review_day_status(public.subject_code) to authenticated;

-- 4. 今日の復習の出題: 復習日が来た問題（古い順）→ 足りなければ新しい公式問題（1 回 3 問まで）。合わせて今日の残りまで
create function public.get_today_review(p_subject public.subject_code default null)
returns jsonb
language plpgsql
stable
set search_path = ''
as $$
declare
  v_status    jsonb := public.review_day_status(p_subject);
  v_remaining integer := case when (v_status ->> 'cleared')::boolean then 0 else (v_status ->> 'remaining')::integer end;
  v_today     date := public.jst_today();
  v_uid       uuid := (select auth.uid());
  v_questions jsonb;
begin
  with due as (
    select q.id, q.display_text, q.reading_kana, q.prompt_hint, q.explanation, q.input_type, q.difficulty,
           q.unit, q.kind, q.extra, qs.subject, st.srs_stage, st.srs_due_on, false as is_new,
           row_number() over (order by st.srs_due_on, st.srs_stage, st.last_played_at) as ord
    from public.user_question_stats st
    join public.questions q on q.id = st.question_id
    join public.question_sets qs on qs.id = q.set_id
    where st.user_id = v_uid
      and st.srs_stage between 1 and 4
      and st.srs_due_on <= v_today
      and not qs.is_official_test_pool
      and q.status = 'published'
      and q.kind <> 'explain'
      and (p_subject is null or qs.subject = p_subject)
    order by st.srs_due_on, st.srs_stage, st.last_played_at
    limit v_remaining
  ),
  fresh as (
    select q.id, q.display_text, q.reading_kana, q.prompt_hint, q.explanation, q.input_type, q.difficulty,
           q.unit, q.kind, q.extra, qs.subject, 0::smallint as srs_stage, null::date as srs_due_on, true as is_new,
           1000 + row_number() over () as ord
    from public.questions q
    join public.question_sets qs on qs.id = q.set_id
    where qs.is_official and qs.is_public and not qs.is_official_test_pool
      and q.status = 'published'
      and q.input_type <> 'code' and q.prompt_hint is not null and q.kind <> 'explain'
      and (p_subject is null or qs.subject = p_subject)
      and not exists (select 1 from public.user_question_stats st
                       where st.user_id = v_uid and st.question_id = q.id and st.srs_stage > 0)
    order by random()
    limit least(3, greatest(v_remaining - (select count(*) from due), 0))
  )
  select coalesce(jsonb_agg(to_jsonb(x) - 'ord' order by x.ord), '[]'::jsonb) into v_questions
  from (select * from due union all select * from fresh) x;

  return v_status || jsonb_build_object('questions', v_questions);
end;
$$;
revoke all on function public.get_today_review(public.subject_code) from public, anon;
grant execute on function public.get_today_review(public.subject_code) to authenticated;

-- 5. 練習の保存: 復習モードなら、今日の復習の進み具合も返す（結果画面の「今日の復習クリア」用。通信を増やさない）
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

  v_result := v_result || jsonb_build_object('ranking_status', v_status, 'srs', v_srs);
  if p ->> 'mode' = 'review' then
    v_result := v_result || jsonb_build_object(
      'review', public.review_day_status(case when p ->> 'subject' is null then null
                                              else (p ->> 'subject')::public.subject_code end));
  end if;
  return v_result;
end;
$$;
