-- =============================================================================
-- CrossType Phase 6-B: 評価の公正さ
--   1. 練習スコアの検証: プレイ開始をサーバーで記録し（start_play_session）、
--      保存（submit_practice_session）で経過時間と 1 回限りの使用を確かめる
--   2. ランキングの確認: 実効WPM 150 超は自動で「要確認」。教員・管理者が除外/承認できる
--   3. 評価テストの実施回（evaluation_exams）: 受験期間・回数・評定に使う記録
--   4. 不審な受験の印（画面離脱・貼り付け・機械的な打鍵間隔・合成イベント・速度）
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. プレイ開始の記録
-- -----------------------------------------------------------------------------
create table public.play_starts (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references public.profiles (id) on delete cascade,
  started_at timestamptz not null default now(),
  used_at    timestamptz
);
create index play_starts_user_idx on public.play_starts (user_id, started_at desc);
alter table public.play_starts enable row level security;
-- ポリシーなし（関数経由でのみ読み書きする）

create or replace function public.start_play_session()
returns uuid
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_id  uuid;
begin
  if v_uid is null then
    raise exception 'not authenticated' using errcode = '42501';
  end if;
  -- 古い開始記録（3 時間以上前）は片付ける
  delete from public.play_starts where user_id = v_uid and started_at < now() - interval '3 hours';
  insert into public.play_starts (user_id) values (v_uid) returning id into v_id;
  return v_id;
end;
$$;

-- -----------------------------------------------------------------------------
-- 2. ランキングの確認状態
--   ok: 通常 / flagged: 自動で要確認（ランキング対象外）/ excluded: 教員・管理者が除外
-- -----------------------------------------------------------------------------
alter table public.play_sessions
  add column ranking_status text not null default 'ok' check (ranking_status in ('ok', 'flagged', 'excluded')),
  add column ranking_note   text check (char_length(ranking_note) <= 200),
  add column reviewed_by    uuid references public.profiles (id) on delete set null,
  add column reviewed_at    timestamptz;
create index play_sessions_review_idx on public.play_sessions (ranking_status, created_at desc)
  where ranking_status <> 'ok';

-- 練習の保存（唯一のクライアント経路）。submit_play_session は直接呼べなくする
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

  return v_result || jsonb_build_object('ranking_status', v_status);
end;
$$;

-- 教員（自分のクラスの生徒）・管理者（全員）がランキング対象から除外 / 戻す / 承認する
create or replace function public.set_ranking_status(p_session_id uuid, p_status text, p_note text default null)
returns uuid
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_uid     uuid := (select auth.uid());
  v_session public.play_sessions%rowtype;
begin
  if v_uid is null or not public.is_teacher() then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  if p_status not in ('ok', 'excluded') then
    raise exception 'invalid status' using errcode = '22023';
  end if;
  select * into v_session from public.play_sessions where id = p_session_id for update;
  if not found or v_session.is_evaluation_test or not public.can_manage_user(v_session.user_id) then
    raise exception 'not found' using errcode = 'P0002';
  end if;
  update public.play_sessions
     set ranking_status = p_status,
         ranking_note   = left(nullif(trim(coalesce(p_note, '')), ''), 200),
         reviewed_by    = v_uid,
         reviewed_at    = now()
   where id = p_session_id;
  return v_session.user_id;
end;
$$;

-- 確認待ち・除外済みの記録の一覧（自分が管理できる利用者のものだけ）
create or replace function public.list_ranking_reviews(p_status text default 'flagged', p_limit integer default 100)
returns table (
  session_id     uuid,
  user_id        uuid,
  login_id       text,
  display_name   text,
  mode           public.play_mode,
  subject        public.subject_code,
  effective_wpm  numeric,
  wpm            numeric,
  accuracy       numeric,
  correct_keys   integer,
  duration_sec   numeric,
  created_at     timestamptz,
  ranking_status text,
  ranking_note   text,
  reviewed_at    timestamptz,
  reviewer_name  text
)
language plpgsql
stable
security definer
set search_path = ''
as $$
#variable_conflict use_column
begin
  if (select auth.uid()) is null or not public.is_teacher() then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  if p_status not in ('flagged', 'excluded') then
    raise exception 'invalid status' using errcode = '22023';
  end if;
  return query
  select s.id, s.user_id, pr.login_id, pr.display_name, s.mode, s.subject,
         s.effective_wpm, s.wpm, s.accuracy, s.correct_keys, s.duration_sec, s.created_at,
         s.ranking_status, s.ranking_note, s.reviewed_at, rv.display_name
  from public.play_sessions s
  join public.profiles pr on pr.id = s.user_id
  left join public.profiles rv on rv.id = s.reviewed_by
  where s.ranking_status = p_status
    and not s.is_evaluation_test
    and public.can_manage_user(s.user_id)
  order by s.created_at desc
  limit least(greatest(p_limit, 1), 500);
end;
$$;

-- ランキング: 確認状態が ok の記録だけ。除外の操作用に記録の ID と操作できるかを返す
drop function if exists public.get_leaderboard(public.play_mode, public.subject_code, text, integer, uuid);

create or replace function public.get_leaderboard(
  p_mode     public.play_mode    default null,
  p_subject  public.subject_code default null,
  p_period   text                default 'all',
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
  achieved_at    timestamptz,
  session_id     uuid,
  can_review     boolean
)
language sql stable
security definer
set search_path = ''
as $$
  with best as (
    select distinct on (s.user_id)
           s.id, s.user_id, s.effective_wpm, s.wpm, s.accuracy, s.mode, s.created_at
    from public.play_sessions s
    where not s.is_evaluation_test
      and s.ranking_status = 'ok'
      and s.correct_keys >= 50
      and (p_mode is null or s.mode = p_mode)
      and (p_subject is null or s.subject = p_subject)
      and (p_period <> 'weekly'
           or s.created_at >= (date_trunc('week', now() at time zone 'Asia/Tokyo') at time zone 'Asia/Tokyo'))
      and (p_class_id is null
           or exists (select 1 from public.class_members m where m.class_id = p_class_id and m.user_id = s.user_id))
    order by s.user_id, s.effective_wpm desc, s.created_at asc
  ), ranked as (
    select rank() over (order by b.effective_wpm desc, b.created_at asc) as rnk, b.*
    from best b
    join public.profiles pr on pr.id = b.user_id and pr.show_in_ranking
    where (select auth.uid()) is not null
      and (p_class_id is null or public.is_class_member(p_class_id) or public.is_class_teacher(p_class_id))
    order by 1
    limit least(greatest(p_limit, 1), 200)
  )
  select r.rnk, r.user_id = (select auth.uid()), pr.display_name, pr.level, a.name,
         r.effective_wpm, r.wpm, r.accuracy, r.mode, r.created_at,
         r.id, public.is_teacher() and public.can_manage_user(r.user_id)
  from ranked r
  join public.profiles pr on pr.id = r.user_id
  left join public.achievements a on a.code = pr.current_title
  order by r.rnk;
$$;

-- -----------------------------------------------------------------------------
-- 3. 評価テストの実施回
-- -----------------------------------------------------------------------------
create table public.evaluation_exams (
  id             uuid primary key default gen_random_uuid(),
  class_id       uuid not null references public.classes (id) on delete cascade,
  created_by     uuid references public.profiles (id) on delete set null,
  title          text not null check (char_length(trim(title)) between 1 and 60),
  subject        public.subject_code,               -- NULL = 全教科
  time_limit_sec integer not null check (time_limit_sec in (60, 180, 300)),
  opens_at       timestamptz not null,
  closes_at      timestamptz not null,
  max_attempts   integer not null default 1 check (max_attempts between 1 and 3),
  score_policy   text not null default 'best' check (score_policy in ('best', 'last')),
  created_at     timestamptz not null default now(),
  constraint evaluation_exams_window check (closes_at > opens_at and closes_at - opens_at <= interval '60 days')
);
create index evaluation_exams_class_idx on public.evaluation_exams (class_id, opens_at desc);
alter table public.evaluation_exams enable row level security;

create policy evaluation_exams_select on public.evaluation_exams
  for select to authenticated
  using (public.is_class_teacher(class_id) or public.is_class_member(class_id));
create policy evaluation_exams_insert on public.evaluation_exams
  for insert to authenticated
  with check (public.is_class_teacher(class_id) and created_by = (select auth.uid()));
create policy evaluation_exams_update on public.evaluation_exams
  for update to authenticated
  using (public.is_class_teacher(class_id))
  with check (public.is_class_teacher(class_id));
create policy evaluation_exams_delete on public.evaluation_exams
  for delete to authenticated
  using (public.is_class_teacher(class_id));
grant select, insert, delete on public.evaluation_exams to authenticated;
grant update (title, opens_at, closes_at, max_attempts, score_policy) on public.evaluation_exams to authenticated;

alter table public.evaluation_attempts
  add column exam_id          uuid references public.evaluation_exams (id) on delete set null,
  add column paste_count      integer not null default 0 check (paste_count >= 0),
  add column interval_cv      numeric(6,3),
  add column interval_samples integer not null default 0 check (interval_samples >= 0),
  add column synthetic_keys   integer not null default 0 check (synthetic_keys >= 0),
  add column flags            text[] not null default '{}';
create index evaluation_attempts_exam_idx on public.evaluation_attempts (exam_id, user_id) where exam_id is not null;

-- 実施回で受験を始める（期間・回数をサーバーで確かめる）
create or replace function public.start_exam_attempt(p_exam_id uuid)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_uid    uuid := (select auth.uid());
  v_exam   public.evaluation_exams%rowtype;
  v_used   integer;
  v_result jsonb;
begin
  if v_uid is null then
    raise exception 'not authenticated' using errcode = '42501';
  end if;
  select * into v_exam from public.evaluation_exams where id = p_exam_id;
  if not found or not public.is_class_member(v_exam.class_id) then
    raise exception 'exam not found' using errcode = 'P0002';
  end if;
  if now() < v_exam.opens_at or now() >= v_exam.closes_at then
    raise exception 'exam is not open' using errcode = 'P0001', hint = 'closed';
  end if;

  -- 回数は「始めた回数」で数える（中断して受け直しても回数は戻らない）
  perform pg_advisory_xact_lock(hashtextextended(v_uid::text || p_exam_id::text, 0));
  select count(*) into v_used from public.evaluation_attempts where exam_id = p_exam_id and user_id = v_uid;
  if v_used >= v_exam.max_attempts then
    raise exception 'attempt limit reached' using errcode = 'P0001', hint = 'limit';
  end if;

  v_result := public.start_evaluation_test(v_exam.subject, v_exam.time_limit_sec);
  update public.evaluation_attempts set exam_id = p_exam_id where id = (v_result ->> 'attempt_id')::uuid;
  return v_result || jsonb_build_object('exam_id', p_exam_id, 'attempts_used', v_used + 1, 'max_attempts', v_exam.max_attempts);
end;
$$;

-- 生徒: 自分のクラスの実施回（終了から 14 日以内）と残り回数
create or replace function public.list_my_exams()
returns table (
  exam_id        uuid,
  title          text,
  class_name     text,
  subject        public.subject_code,
  time_limit_sec integer,
  opens_at       timestamptz,
  closes_at      timestamptz,
  max_attempts   integer,
  attempts_used  integer,
  is_open        boolean,
  is_upcoming    boolean
)
language sql
stable
security definer
set search_path = ''
as $$
  select e.id, e.title, c.name, e.subject, e.time_limit_sec, e.opens_at, e.closes_at, e.max_attempts,
         (select count(*)::integer from public.evaluation_attempts a where a.exam_id = e.id and a.user_id = (select auth.uid())),
         now() >= e.opens_at and now() < e.closes_at,
         now() < e.opens_at
  from public.evaluation_exams e
  join public.classes c on c.id = e.class_id
  join public.class_members m on m.class_id = e.class_id and m.user_id = (select auth.uid())
  where e.closes_at > now() - interval '14 days'
  order by (now() >= e.opens_at and now() < e.closes_at) desc, e.opens_at;
$$;

-- 教員: 実施回の成績一覧（クラスの生徒ごとに 1 行。評定に使う記録を 1 つ選ぶ）
create or replace function public.get_exam_results(p_exam_id uuid)
returns table (
  user_id          uuid,
  login_id         text,
  display_name     text,
  attempts_used    integer,
  submitted_count  integer,
  attempt_id       uuid,
  eval_rank        public.eval_rank,
  effective_wpm    numeric,
  wpm              numeric,
  accuracy         numeric,
  submitted_at     timestamptz,
  leave_count      integer,
  flags            text[],
  other_flags      boolean
)
language plpgsql
stable
security definer
set search_path = ''
as $$
#variable_conflict use_column
declare
  v_exam public.evaluation_exams%rowtype;
begin
  select * into v_exam from public.evaluation_exams where id = p_exam_id;
  if not found or not public.is_class_teacher(v_exam.class_id) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  return query
  with att as (
    select a.*, s.eval_rank as s_rank, s.effective_wpm as s_eff, s.wpm as s_wpm, s.accuracy as s_acc
    from public.evaluation_attempts a
    left join public.play_sessions s on s.id = a.play_session_id
    where a.exam_id = p_exam_id
  ), chosen as (
    select distinct on (a.user_id) a.*
    from att a
    where a.status = 'submitted'
    order by a.user_id,
             case when v_exam.score_policy = 'best' then a.s_eff end desc nulls last,
             a.submitted_at desc
  )
  select pr.id, pr.login_id, pr.display_name,
         (select count(*)::integer from att x where x.user_id = pr.id),
         (select count(*)::integer from att x where x.user_id = pr.id and x.status = 'submitted'),
         c.id, c.s_rank, c.s_eff, c.s_wpm, c.s_acc, c.submitted_at, c.leave_count,
         coalesce(c.flags, '{}'),
         exists (select 1 from att x where x.user_id = pr.id and x.id is distinct from c.id
                   and (cardinality(x.flags) > 0 or x.status = 'abandoned'))
  from public.class_members m
  join public.profiles pr on pr.id = m.user_id
  left join chosen c on c.user_id = pr.id
  where m.class_id = v_exam.class_id
  order by pr.login_id nulls last, pr.display_name;
end;
$$;

-- 受験中の記録に「貼り付け」を追加（log_evaluation_event を置き換え）
create or replace function public.log_evaluation_event(
  p_attempt_id uuid,
  p_kind       text,
  p_away_ms    integer default null
)
returns integer
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_uid     uuid := (select auth.uid());
  v_attempt public.evaluation_attempts%rowtype;
  v_elapsed integer;
  v_event   jsonb;
begin
  if v_uid is null then
    raise exception 'not authenticated' using errcode = '42501';
  end if;
  if p_kind is null or p_kind not in ('hidden', 'blur', 'return', 'paste') then
    raise exception 'invalid event kind' using errcode = '22023';
  end if;

  select * into v_attempt from public.evaluation_attempts
   where id = p_attempt_id and user_id = v_uid
   for update;
  if not found or v_attempt.status <> 'in_progress' then
    raise exception 'attempt is not in progress' using errcode = '22023';
  end if;

  v_elapsed := floor(extract(epoch from now() - v_attempt.started_at) * 1000)::integer;
  if v_elapsed > (v_attempt.time_limit_sec + 30) * 1000 then
    raise exception 'attempt has expired' using errcode = '22023';
  end if;

  v_event := jsonb_build_object('kind', p_kind, 'at', now(), 'elapsed_ms', v_elapsed);
  if p_kind = 'return' and p_away_ms is not null then
    v_event := v_event || jsonb_build_object('away_ms', least(greatest(p_away_ms, 0), 3600000));
  end if;

  update public.evaluation_attempts
     set events      = case when jsonb_array_length(events) < 500 then events || jsonb_build_array(v_event) else events end,
         leave_count = leave_count + case when p_kind in ('hidden', 'blur') then 1 else 0 end,
         paste_count = paste_count + case when p_kind = 'paste' then 1 else 0 end
   where id = p_attempt_id
  returning leave_count into v_attempt.leave_count;

  return v_attempt.leave_count;
end;
$$;

-- -----------------------------------------------------------------------------
-- 4. 提出時に不審な受験の印を付ける（submit_evaluation_test を置き換え）
--   key_intervals  : 打鍵間隔（ms）の配列（最大 5000）
--   synthetic_keys : スクリプトが作ったキー入力（isTrusted = false）の数
--   flags          : leave（離脱 3 回以上）/ paste / mechanical（間隔が一定すぎる）/ synthetic / speed（実効WPM 150 超）
-- -----------------------------------------------------------------------------
create or replace function public.submit_evaluation_test(p jsonb)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_uid        uuid := (select auth.uid());
  v_attempt_id uuid;
  v_attempt    public.evaluation_attempts%rowtype;
  v_result     jsonb;
  v_results    jsonb;
  v_n          integer;
  v_avg        numeric;
  v_sd         numeric;
  v_cv         numeric;
  v_synthetic  integer;
  v_flags      text[] := '{}';
begin
  if v_uid is null then
    raise exception 'not authenticated' using errcode = '42501';
  end if;
  if p is null or jsonb_typeof(p) <> 'object' or p ->> 'mode' is distinct from 'evaluation' then
    raise exception 'invalid payload' using errcode = '22023';
  end if;
  if jsonb_typeof(coalesce(p -> 'question_stats', '[]'::jsonb)) <> 'array' then
    raise exception 'invalid question stats' using errcode = '22023';
  end if;

  v_attempt_id := case when (p ->> 'evaluation_attempt_id') ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
                       then (p ->> 'evaluation_attempt_id')::uuid end;
  select * into v_attempt from public.evaluation_attempts
   where id = v_attempt_id and user_id = v_uid;
  if not found then
    raise exception 'invalid or already submitted evaluation attempt' using errcode = '22023';
  end if;

  -- 教科は受験時に決めたものに固定する。問題集は持たない
  p := p || jsonb_build_object('subject', v_attempt.subject, 'question_set_id', null, 'format', 'learning',
                               'cleared', false);

  perform set_config('crosstype.eval_submit', 'on', true);
  v_result := public.submit_play_session(p);
  perform set_config('crosstype.eval_submit', 'off', true);

  -- 問題別結果: 出題した問題のうち最初の記録だけを、出題順に
  select coalesce(jsonb_agg(jsonb_build_object(
           'question_id',  r.question_id,
           'correct_keys', r.correct_keys,
           'misses',       r.misses,
           'elapsed_ms',   r.elapsed_ms,
           'completed',    r.completed) order by r.ord), '[]'::jsonb)
    into v_results
  from (
    select distinct on (t.id)
           t.id as question_id, t.ord,
           least(greatest(coalesce((e ->> 'correct_keys')::integer, 0), 0), 10000)   as correct_keys,
           least(greatest(coalesce((e ->> 'misses')::integer, 0), 0), 10000)         as misses,
           least(greatest(coalesce((e ->> 'elapsed_ms')::integer, 0), 0), 1800000)   as elapsed_ms,
           coalesce((e ->> 'completed')::boolean, false)                             as completed
    from jsonb_array_elements(coalesce(p -> 'question_stats', '[]'::jsonb)) with ordinality as x(e, n)
    join unnest(v_attempt.question_ids) with ordinality as t(id, ord)
      on t.id::text = lower(e ->> 'question_id')
    order by t.id, x.n
  ) r;

  update public.evaluation_attempts
     set question_results = v_results
   where id = v_attempt_id;

  update public.play_sessions
     set tab_blur_count = greatest(tab_blur_count,
                                   (select a.leave_count from public.evaluation_attempts a where a.id = v_attempt_id))
   where id = (v_result ->> 'session_id')::uuid;

  -- ---- 不審な受験の印（自動では減点しない。教員の確認用） ----
  -- 打鍵間隔: 1〜5000ms の値だけを使う（考え込んだ間は除く）。人の打鍵は CV 0.3〜0.8 程度
  select count(*), avg(x), stddev_pop(x)
    into v_n, v_avg, v_sd
  from (
    select (e #>> '{}')::numeric as x
    from jsonb_array_elements(case when jsonb_typeof(p -> 'key_intervals') = 'array' then p -> 'key_intervals' else '[]'::jsonb end) e
    where jsonb_typeof(e) = 'number'
    limit 5000
  ) t
  where x between 1 and 5000;
  v_cv := case when v_n >= 2 and v_avg > 0 then round(v_sd / v_avg, 3) end;
  v_synthetic := least(greatest(coalesce((p ->> 'synthetic_keys')::integer, 0), 0), 100000);

  select * into v_attempt from public.evaluation_attempts where id = v_attempt_id;
  if v_attempt.leave_count >= 3 then v_flags := v_flags || 'leave'::text; end if;
  if v_attempt.paste_count > 0 then v_flags := v_flags || 'paste'::text; end if;
  if v_n >= 50 and v_cv < 0.15 then v_flags := v_flags || 'mechanical'::text; end if;
  if v_synthetic > 0 then v_flags := v_flags || 'synthetic'::text; end if;
  if (v_result ->> 'effective_wpm')::numeric > 150 then v_flags := v_flags || 'speed'::text; end if;

  update public.evaluation_attempts
     set interval_cv = v_cv, interval_samples = coalesce(v_n, 0), synthetic_keys = v_synthetic, flags = v_flags
   where id = v_attempt_id;

  return v_result || jsonb_build_object('attempt_id', v_attempt_id, 'flags', to_jsonb(v_flags));
end;
$$;

create or replace function public.get_evaluation_report(p_attempt_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_uid     uuid := (select auth.uid());
  v_attempt public.evaluation_attempts%rowtype;
  v_session public.play_sessions%rowtype;
  v_student public.profiles%rowtype;
begin
  if v_uid is null then
    raise exception 'not authenticated' using errcode = '42501';
  end if;

  select * into v_attempt from public.evaluation_attempts where id = p_attempt_id;
  if not found or not (v_attempt.user_id = v_uid or public.is_teacher_of(v_attempt.user_id)) then
    return null;
  end if;

  select * into v_student from public.profiles where id = v_attempt.user_id;
  select * into v_session from public.play_sessions where id = v_attempt.play_session_id;

  return jsonb_build_object(
    'attempt', jsonb_build_object(
      'id',             v_attempt.id,
      'subject',        v_attempt.subject,
      'time_limit_sec', v_attempt.time_limit_sec,
      'status',         v_attempt.status,
      'started_at',     v_attempt.started_at,
      'submitted_at',   v_attempt.submitted_at,
      'question_count', cardinality(v_attempt.question_ids),
      'leave_count',    v_attempt.leave_count,
      'events',         v_attempt.events,
      'paste_count',    v_attempt.paste_count,
      'interval_cv',    v_attempt.interval_cv,
      'flags',          to_jsonb(v_attempt.flags),
      'exam', (select jsonb_build_object('id', e.id, 'title', e.title, 'class_name', c.name)
               from public.evaluation_exams e join public.classes c on c.id = e.class_id
               where e.id = v_attempt.exam_id)
    ),
    'student', jsonb_build_object(
      'id',           v_student.id,
      'display_name', v_student.display_name,
      'classes', (
        select coalesce(jsonb_agg(c.name order by c.name), '[]'::jsonb)
        from public.class_members m
        join public.classes c on c.id = m.class_id
        where m.user_id = v_student.id
      )
    ),
    'is_owner', v_attempt.user_id = v_uid,
    'session', case when v_session.id is null then null else jsonb_build_object(
      'id',                 v_session.id,
      'duration_sec',       v_session.duration_sec,
      'correct_keys',       v_session.correct_keys,
      'miss_count',         v_session.miss_count,
      'max_combo',          v_session.max_combo,
      'questions_answered', v_session.questions_answered,
      'no_miss_questions',  v_session.no_miss_questions,
      'time_series_wpm',    v_session.time_series_wpm,
      'tab_blur_count',     v_session.tab_blur_count,
      'wpm',                v_session.wpm,
      'accuracy',           v_session.accuracy,
      'effective_wpm',      v_session.effective_wpm,
      'eval_rank',          v_session.eval_rank,
      'xp_gained',          v_session.xp_gained
    ) end,
    'questions', case when v_attempt.status <> 'submitted' then '[]'::jsonb else (
      select coalesce(jsonb_agg(jsonb_build_object(
               'question_id',  q.id,
               'display_text', q.display_text,
               'reading_kana', q.reading_kana,
               'input_type',   q.input_type,
               'difficulty',   q.difficulty,
               'correct_keys', (r ->> 'correct_keys')::integer,
               'misses',       (r ->> 'misses')::integer,
               'elapsed_ms',   (r ->> 'elapsed_ms')::integer,
               'completed',    (r ->> 'completed')::boolean) order by x.n), '[]'::jsonb)
      from jsonb_array_elements(v_attempt.question_results) with ordinality as x(r, n)
      join public.questions q on q.id = (r ->> 'question_id')::uuid
    ) end
  );
end;
$$;

-- -----------------------------------------------------------------------------
-- 権限
-- -----------------------------------------------------------------------------
revoke execute on function public.submit_play_session(jsonb) from public, anon, authenticated;

revoke all on function public.start_play_session()                            from public, anon;
revoke all on function public.submit_practice_session(jsonb)                  from public, anon;
revoke all on function public.set_ranking_status(uuid, text, text)            from public, anon;
revoke all on function public.list_ranking_reviews(text, integer)             from public, anon;
revoke all on function public.get_leaderboard(public.play_mode, public.subject_code, text, integer, uuid) from public, anon;
revoke all on function public.start_exam_attempt(uuid)                        from public, anon;
revoke all on function public.list_my_exams()                                 from public, anon;
revoke all on function public.get_exam_results(uuid)                          from public, anon;
grant execute on function public.start_play_session()                            to authenticated;
grant execute on function public.submit_practice_session(jsonb)                  to authenticated;
grant execute on function public.set_ranking_status(uuid, text, text)            to authenticated;
grant execute on function public.list_ranking_reviews(text, integer)             to authenticated;
grant execute on function public.get_leaderboard(public.play_mode, public.subject_code, text, integer, uuid) to authenticated;
grant execute on function public.start_exam_attempt(uuid)                        to authenticated;
grant execute on function public.list_my_exams()                                 to authenticated;
grant execute on function public.get_exam_results(uuid)                          to authenticated;
