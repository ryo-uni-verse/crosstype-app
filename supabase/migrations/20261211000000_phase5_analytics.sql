-- =============================================================================
-- CrossType Phase 5: 分析ダッシュボード・ランキング・オリジナル問題集
--   1. get_leaderboard        : 全モード・クラス内の絞り込み、50 打鍵未満のプレイを除外
--   2. get_daily_progress     : 日ごとの合計（長期の成長グラフ用）
--   3. get_subject_mastery    : 教科別習熟度の材料
--   4. get_class_overview     : 担任向けのクラス一覧（生徒ごとの要約）
--   5. save_question_set      : 問題集の問題を一括保存（ID を保ったまま更新・追加・削除）
--   6. 評価テスト用プールは公開できない
-- 2〜5 は呼び出した人の権限（RLS）で動く。本人と担任以外のデータは返らない。
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. ランキング
--   - p_mode = NULL で全モード（評価テストは常に対象外）
--   - p_class_id を指定するとそのクラスの生徒だけ（クラスの生徒・担任だけが見られる）
--   - 自己ベストは 50 打鍵以上のプレイから選ぶ（数打鍵だけの記録で上位に入れないように）
-- -----------------------------------------------------------------------------
drop function if exists public.get_leaderboard(public.play_mode, public.subject_code, text, integer);

create or replace function public.get_leaderboard(
  p_mode     public.play_mode    default null,
  p_subject  public.subject_code default null,
  p_period   text                default 'all',   -- 'weekly' | 'all'
  p_limit    integer             default 50,
  p_class_id uuid                default null
)
returns table (
  rank           bigint,
  is_me          boolean,
  display_name   text,
  level          integer,
  current_title  text,
  effective_wpm  numeric,
  wpm            numeric,
  accuracy       numeric,
  mode           public.play_mode,
  achieved_at    timestamptz
)
language sql stable
security definer
set search_path = ''
as $$
  with best as (
    select distinct on (s.user_id)
           s.user_id, s.effective_wpm, s.wpm, s.accuracy, s.mode, s.created_at
    from public.play_sessions s
    where not s.is_evaluation_test
      and s.correct_keys >= 50
      and (p_mode is null or s.mode = p_mode)
      and (p_subject is null or s.subject = p_subject)
      and (p_period <> 'weekly'
           or s.created_at >= (date_trunc('week', now() at time zone 'Asia/Tokyo') at time zone 'Asia/Tokyo'))
      and (p_class_id is null
           or exists (select 1 from public.class_members m where m.class_id = p_class_id and m.user_id = s.user_id))
    order by s.user_id, s.effective_wpm desc, s.created_at asc
  )
  select rank() over (order by b.effective_wpm desc, b.created_at asc),
         b.user_id = (select auth.uid()), pr.display_name, pr.level, a.name,
         b.effective_wpm, b.wpm, b.accuracy, b.mode, b.created_at
  from best b
  join public.profiles pr on pr.id = b.user_id and pr.show_in_ranking
  left join public.achievements a on a.code = pr.current_title
  where (select auth.uid()) is not null
    and (p_class_id is null or public.is_class_member(p_class_id) or public.is_class_teacher(p_class_id))
  order by 1
  limit least(greatest(p_limit, 1), 200);
$$;

-- -----------------------------------------------------------------------------
-- 2. 日ごとの合計（日本時間）。p_user_id = NULL で自分
-- -----------------------------------------------------------------------------
create or replace function public.get_daily_progress(
  p_user_id uuid    default null,
  p_days    integer default 180
)
returns table (
  day                date,
  plays              bigint,
  correct_keys       bigint,
  misses             bigint,
  duration_sec       numeric,
  best_effective_wpm numeric
)
language sql stable
security invoker
set search_path = ''
as $$
  select (s.created_at at time zone 'Asia/Tokyo')::date,
         count(*),
         sum(s.correct_keys),
         sum(s.miss_count),
         sum(s.duration_sec),
         max(s.effective_wpm) filter (where s.correct_keys >= 50)
  from public.play_sessions s
  where s.user_id = coalesce(p_user_id, (select auth.uid()))
    and s.correct_keys >= 20
    and s.created_at >= now() - make_interval(days => least(greatest(p_days, 1), 730))
  group by 1
  order by 1;
$$;

-- -----------------------------------------------------------------------------
-- 3. 教科別習熟度の材料（公式の練習用問題集が対象）
-- -----------------------------------------------------------------------------
create or replace function public.get_subject_mastery(p_user_id uuid default null)
returns table (
  subject             public.subject_code,
  total_questions     bigint,
  practiced_questions bigint,
  attempts            bigint,
  wrong_attempts      bigint
)
language sql stable
security invoker
set search_path = ''
as $$
  select qs.subject,
         count(q.id),
         count(st.question_id),
         coalesce(sum(st.attempts), 0),
         coalesce(sum(st.wrong_attempts), 0)
  from public.question_sets qs
  join public.questions q on q.set_id = qs.id
  left join public.user_question_stats st
    on st.question_id = q.id and st.user_id = coalesce(p_user_id, (select auth.uid()))
  where qs.created_by is null and not qs.is_official_test_pool
  group by qs.subject
  order by qs.subject;
$$;

-- -----------------------------------------------------------------------------
-- 4. 担任向けのクラス一覧
-- -----------------------------------------------------------------------------
create or replace function public.get_class_overview(p_class_id uuid)
returns table (
  user_id            uuid,
  display_name       text,
  level              integer,
  xp                 bigint,
  streak_days        integer,
  joined_at          timestamptz,
  last_played_at     timestamptz,
  plays_7d           bigint,
  keys_7d            bigint,
  best_effective_wpm numeric,
  recent_accuracy    numeric,
  eval_attempt_id    uuid,
  eval_status        public.attempt_status,
  eval_rank          public.eval_rank,
  eval_effective_wpm numeric,
  eval_started_at    timestamptz,
  eval_leave_count   integer
)
language sql stable
security invoker
set search_path = ''
as $$
  select m.user_id, p.display_name, p.level, p.xp, p.streak_days, m.joined_at,
         st.last_played_at, st.plays_7d, st.keys_7d, st.best_eff, rc.accuracy,
         ev.id, ev.status, ev.eval_rank, ev.effective_wpm, ev.started_at, ev.leave_count
  from public.class_members m
  join public.profiles p on p.id = m.user_id
  left join lateral (
    select max(s.created_at) as last_played_at,
           count(*) filter (where s.created_at >= now() - interval '7 days') as plays_7d,
           coalesce(sum(s.correct_keys) filter (where s.created_at >= now() - interval '7 days'), 0) as keys_7d,
           max(s.effective_wpm) filter (where not s.is_evaluation_test and s.correct_keys >= 50) as best_eff
    from public.play_sessions s
    where s.user_id = m.user_id
  ) st on true
  left join lateral (
    select round(sum(r.correct_keys) * 100.0 / nullif(sum(r.correct_keys + r.miss_count), 0), 2) as accuracy
    from (select s.correct_keys, s.miss_count from public.play_sessions s
          where s.user_id = m.user_id order by s.created_at desc limit 20) r
  ) rc on true
  left join lateral (
    select a.id, a.status, ps.eval_rank, ps.effective_wpm, a.started_at, a.leave_count
    from public.evaluation_attempts a
    left join public.play_sessions ps on ps.id = a.play_session_id
    where a.user_id = m.user_id
    order by a.started_at desc
    limit 1
  ) ev on true
  where m.class_id = p_class_id
    and public.is_class_teacher(p_class_id)
  order by p.display_name;
$$;

-- -----------------------------------------------------------------------------
-- 5. 問題集の問題を一括保存
--   p_questions: [{id?, display_text, reading_kana, prompt_hint, explanation, input_type, difficulty}]
--   - id が この問題集の既存の問題なら更新（成績・評価テストの記録が問題に結びついたまま残る）
--   - それ以外は追加、リストにない既存の問題は削除
--   - 並び順は配列の順。最大 500 問。文字種などは questions の CHECK 制約でも検証される
--   戻り値: 保存後の問題数
-- -----------------------------------------------------------------------------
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
  if not exists (select 1 from public.question_sets s where s.id = p_set_id and s.created_by = v_uid) then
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
    difficulty   smallint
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
         coalesce((x.e ->> 'difficulty')::smallint, 2)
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
         sort_order   = i.ord
    from pg_temp.incoming i
   where q.id = i.id and q.set_id = p_set_id;

  insert into public.questions (set_id, display_text, reading_kana, prompt_hint, explanation, input_type, difficulty, sort_order)
  select p_set_id, i.display_text, case when i.input_type = 'romaji' then i.reading_kana end,
         i.prompt_hint, i.explanation, i.input_type, i.difficulty, i.ord
  from pg_temp.incoming i
  where i.id is null
  order by i.ord;

  -- updated_at はトリガーが更新する（利用者は updated_at 列を直接更新できない）
  update public.question_sets set title = title where id = p_set_id;
  return v_count;
end;
$$;

-- -----------------------------------------------------------------------------
-- 6. 評価テスト用プールは公開できない（公開すると生徒が出題を事前に見られる）
-- -----------------------------------------------------------------------------
alter table public.question_sets
  add constraint question_sets_pool_not_public check (not (is_official_test_pool and is_public));

-- -----------------------------------------------------------------------------
-- 権限
-- -----------------------------------------------------------------------------
revoke all on function public.get_leaderboard(public.play_mode, public.subject_code, text, integer, uuid) from public, anon;
revoke all on function public.get_daily_progress(uuid, integer)  from public, anon;
revoke all on function public.get_subject_mastery(uuid)          from public, anon;
revoke all on function public.get_class_overview(uuid)           from public, anon;
revoke all on function public.save_question_set(uuid, jsonb)     from public, anon;
grant execute on function public.get_leaderboard(public.play_mode, public.subject_code, text, integer, uuid) to authenticated;
grant execute on function public.get_daily_progress(uuid, integer)  to authenticated;
grant execute on function public.get_subject_mastery(uuid)          to authenticated;
grant execute on function public.get_class_overview(uuid)           to authenticated;
grant execute on function public.save_question_set(uuid, jsonb)     to authenticated;
