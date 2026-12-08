-- =============================================================================
-- CrossType 初期スキーマ (Phase 0 / 設計レビュー用ドラフト)
--
-- 方針
--   * 全テーブル RLS 有効。クライアント(anon/authenticated)には必要最小限の権限のみ GRANT。
--   * スコア・XP・ランク・キー統計など「成績やランキングに効く値」はクライアントから
--     直接 INSERT/UPDATE させず、SECURITY DEFINER の RPC 経由でサーバー側計算・検証する。
--   * 教員は「自分のクラスに所属する生徒」のデータのみ参照可能 (classes / class_members)。
--   * SECURITY DEFINER 関数は search_path = '' とし、すべて完全修飾名で参照する。
--   * 日付境界 (連続ログイン・週間ランキング) は Asia/Tokyo 基準。
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 0. 列挙型
-- -----------------------------------------------------------------------------
create type public.user_role    as enum ('student', 'teacher');
create type public.subject_code as enum ('japanese', 'math', 'english', 'science', 'social', 'info');
create type public.input_type   as enum ('romaji', 'english', 'code');
create type public.play_mode    as enum ('score_attack', 'precision', 'rpg_battle', 'endless', 'weakness', 'evaluation');
create type public.play_format  as enum ('learning', 'quiz');
create type public.eval_rank    as enum ('S', 'A', 'B', 'C', 'D');
create type public.attempt_status as enum ('in_progress', 'submitted', 'abandoned');

-- -----------------------------------------------------------------------------
-- 1. 共通: updated_at 自動更新
-- -----------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- -----------------------------------------------------------------------------
-- 2. profiles
-- -----------------------------------------------------------------------------
create table public.profiles (
  id               uuid primary key references auth.users (id) on delete cascade,
  display_name     text not null check (char_length(display_name) between 1 and 30),
  role             public.user_role not null default 'student',
  level            integer not null default 1 check (level >= 1),
  xp               bigint  not null default 0 check (xp >= 0),
  current_title    text,                               -- achievements.code (FK は後段で付与)
  streak_days      integer not null default 0 check (streak_days >= 0),
  last_played_on   date,                               -- 連続日数計算用 (JST)
  show_in_ranking  boolean not null default true,      -- ランキング掲載のオプトアウト
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- サインアップ時にプロフィールを自動作成 (role は必ず student。教員昇格は管理者が行う)
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name)
  values (
    new.id,
    left(coalesce(nullif(trim(new.raw_user_meta_data ->> 'display_name'), ''),
                  split_part(coalesce(new.email, 'user'), '@', 1)), 30)
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- -----------------------------------------------------------------------------
-- 3. クラス (教員 ⇔ 生徒の参照範囲を定義)
-- -----------------------------------------------------------------------------
create table public.classes (
  id          uuid primary key default gen_random_uuid(),
  name        text not null check (char_length(name) between 1 and 50),
  teacher_id  uuid not null references public.profiles (id) on delete cascade,
  join_code   text not null unique default upper(substr(md5(gen_random_uuid()::text), 1, 8)),
  created_at  timestamptz not null default now()
);
create index classes_teacher_id_idx on public.classes (teacher_id);

create table public.class_members (
  class_id   uuid not null references public.classes (id) on delete cascade,
  user_id    uuid not null references public.profiles (id) on delete cascade,
  joined_at  timestamptz not null default now(),
  primary key (class_id, user_id)
);
create index class_members_user_id_idx on public.class_members (user_id);

-- -----------------------------------------------------------------------------
-- 4. RLS ヘルパー (SECURITY DEFINER で RLS の再帰を回避)
-- -----------------------------------------------------------------------------
create or replace function public.is_teacher()
returns boolean
language sql stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = (select auth.uid()) and role = 'teacher'
  );
$$;

-- 呼び出し元が student の担任 (いずれかのクラスの担当教員) か
create or replace function public.is_teacher_of(student uuid)
returns boolean
language sql stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.class_members m
    join public.classes c on c.id = m.class_id
    where m.user_id = student
      and c.teacher_id = (select auth.uid())
  );
$$;

create or replace function public.is_class_member(cid uuid)
returns boolean
language sql stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.class_members
    where class_id = cid and user_id = (select auth.uid())
  );
$$;

create or replace function public.is_class_teacher(cid uuid)
returns boolean
language sql stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.classes
    where id = cid and teacher_id = (select auth.uid())
  );
$$;

-- -----------------------------------------------------------------------------
-- 5. 実績・称号
-- -----------------------------------------------------------------------------
create table public.achievements (
  code         text primary key check (code ~ '^[a-z0-9_]{2,40}$'),
  name         text not null,                 -- 例: 情報の達人
  description  text not null,                 -- 例: 情報の問題を累計500問正解
  category     text not null default 'general',
  is_title     boolean not null default false, -- 称号として装備可能か
  sort_order   integer not null default 0
);

create table public.user_achievements (
  user_id           uuid not null references public.profiles (id) on delete cascade,
  achievement_code  text not null references public.achievements (code) on delete cascade,
  earned_at         timestamptz not null default now(),
  play_session_id   uuid,                        -- 獲得契機となったプレイ (FK は後段)
  primary key (user_id, achievement_code)
);
create index user_achievements_earned_at_idx on public.user_achievements (user_id, earned_at desc);

alter table public.profiles
  add constraint profiles_current_title_fkey
  foreign key (current_title) references public.achievements (code) on delete set null;

-- 装備できる称号は「自分が獲得済み かつ is_title」のものだけ
create or replace function public.validate_current_title()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.current_title is not null
     and new.current_title is distinct from old.current_title
     and not exists (
       select 1
       from public.user_achievements ua
       join public.achievements a on a.code = ua.achievement_code
       where ua.user_id = new.id
         and ua.achievement_code = new.current_title
         and a.is_title
     ) then
    raise exception 'title % is not earned', new.current_title using errcode = '42501';
  end if;
  return new;
end;
$$;

create trigger profiles_validate_current_title
  before update of current_title on public.profiles
  for each row execute function public.validate_current_title();

-- -----------------------------------------------------------------------------
-- 6. 問題集 / 問題
-- -----------------------------------------------------------------------------
create table public.question_sets (
  id                     uuid primary key default gen_random_uuid(),
  subject                public.subject_code not null,
  title                  text not null check (char_length(title) between 1 and 100),
  description            text not null default '',
  is_public              boolean not null default false,
  is_official_test_pool  boolean not null default false,  -- 評価テスト用プール (教員のみ作成可)
  created_by             uuid references public.profiles (id) on delete set null, -- NULL = 公式シード
  created_at             timestamptz not null default now(),
  updated_at             timestamptz not null default now()
);
create index question_sets_subject_public_idx on public.question_sets (subject) where is_public;
create index question_sets_created_by_idx     on public.question_sets (created_by);
create index question_sets_test_pool_idx      on public.question_sets (subject) where is_official_test_pool;

create trigger question_sets_set_updated_at
  before update on public.question_sets
  for each row execute function public.set_updated_at();

create table public.questions (
  id            uuid primary key default gen_random_uuid(),
  set_id        uuid not null references public.question_sets (id) on delete cascade,
  display_text  text not null check (char_length(display_text) between 1 and 500), -- 表示用 (漢字・英文・コード)
  reading_kana  text,         -- romaji 入力時の打鍵対象 (ひらがな)。english/code では NULL 可
  prompt_hint   text,         -- クイズモードの問題文・定義・ヒント
  explanation   text,         -- 学習モードの解説
  input_type    public.input_type not null,
  difficulty    smallint not null default 2 check (difficulty between 1 and 5),
  sort_order    integer  not null default 0,
  -- 打鍵対象の文字数 (評価テストの総文字数均等化に使用)
  target_length integer generated always as (
    char_length(case when input_type = 'romaji' then reading_kana else display_text end)
  ) stored,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  constraint questions_romaji_needs_kana check (
    input_type <> 'romaji'
    or (reading_kana is not null
        and reading_kana ~ '^[ぁ-ゖゝゞー、。・「」！？!?,.0-9A-Za-z ]{1,200}$')
  )
);
create index questions_set_order_idx       on public.questions (set_id, sort_order);
create index questions_type_difficulty_idx on public.questions (input_type, difficulty);

create trigger questions_set_updated_at
  before update on public.questions
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- 7. 評価テストの受験記録 (出題はサーバー側でランダム抽出し、ここに固定する)
-- -----------------------------------------------------------------------------
create table public.evaluation_attempts (
  id               uuid primary key default gen_random_uuid(),
  user_id          uuid not null references public.profiles (id) on delete cascade,
  subject          public.subject_code,            -- NULL = 全教科混合
  question_ids     uuid[] not null,
  time_limit_sec   integer not null check (time_limit_sec between 30 and 1800),
  status           public.attempt_status not null default 'in_progress',
  started_at       timestamptz not null default now(),
  submitted_at     timestamptz,
  play_session_id  uuid                             -- FK は後段
);
create index evaluation_attempts_user_idx on public.evaluation_attempts (user_id, started_at desc);

-- -----------------------------------------------------------------------------
-- 8. プレイ履歴
-- -----------------------------------------------------------------------------
create table public.play_sessions (
  id                     uuid primary key default gen_random_uuid(),
  user_id                uuid not null references public.profiles (id) on delete cascade,
  mode                   public.play_mode   not null,
  format                 public.play_format not null,
  subject                public.subject_code,         -- NULL = 教科混合
  question_set_id        uuid references public.question_sets (id) on delete set null,
  -- 生計測値 (クライアント送信・サーバーで妥当性検証)
  duration_sec           numeric(7,2) not null check (duration_sec > 0 and duration_sec <= 7200),
  correct_keys           integer not null check (correct_keys >= 0),
  miss_count             integer not null check (miss_count >= 0),
  max_combo              integer not null default 0 check (max_combo >= 0),
  questions_answered     integer not null default 0 check (questions_answered >= 0),
  first_try_correct      integer not null default 0 check (first_try_correct >= 0), -- クイズ: 初回正答数
  no_miss_questions      integer not null default 0 check (no_miss_questions >= 0), -- ノーミス問題数
  score                  integer not null default 0 check (score >= 0),             -- モード固有スコア
  time_series_wpm        jsonb   not null default '[]'::jsonb,                     -- 10秒刻みの WPM 配列
  tab_blur_count         integer not null default 0 check (tab_blur_count >= 0),
  -- サーバー計算値
  wpm                    numeric(6,2) not null,
  accuracy               numeric(5,2) not null check (accuracy between 0 and 100),
  effective_wpm          numeric(6,2) not null,
  xp_gained              integer not null default 0,
  is_evaluation_test     boolean not null default false,
  eval_rank              public.eval_rank,
  evaluation_attempt_id  uuid unique references public.evaluation_attempts (id) on delete set null,
  created_at             timestamptz not null default now(),
  constraint play_sessions_eval_consistency check (
    (is_evaluation_test and eval_rank is not null and mode = 'evaluation')
    or (not is_evaluation_test and eval_rank is null and mode <> 'evaluation')
  ),
  constraint play_sessions_time_series_is_array check (jsonb_typeof(time_series_wpm) = 'array')
);
create index play_sessions_user_created_idx on public.play_sessions (user_id, created_at desc);
create index play_sessions_leaderboard_idx  on public.play_sessions (mode, subject, created_at desc, effective_wpm desc)
  where not is_evaluation_test;
create index play_sessions_eval_idx         on public.play_sessions (user_id, created_at desc)
  where is_evaluation_test;

alter table public.evaluation_attempts
  add constraint evaluation_attempts_play_session_fkey
  foreign key (play_session_id) references public.play_sessions (id) on delete set null;
alter table public.user_achievements
  add constraint user_achievements_play_session_fkey
  foreign key (play_session_id) references public.play_sessions (id) on delete set null;

-- -----------------------------------------------------------------------------
-- 9. キー別累積統計
-- -----------------------------------------------------------------------------
create table public.user_key_stats (
  user_id           uuid not null references public.profiles (id) on delete cascade,
  key_char          text not null check (char_length(key_char) between 1 and 16), -- 'a', ';', 'Enter' 等
  hit_count         bigint not null default 0 check (hit_count >= 0),
  miss_count        bigint not null default 0 check (miss_count >= 0),
  latency_samples   bigint not null default 0 check (latency_samples >= 0),
  total_latency_ms  bigint not null default 0 check (total_latency_ms >= 0),
  avg_latency_ms    numeric(8,2) generated always as (
    case when latency_samples > 0 then round(total_latency_ms::numeric / latency_samples, 2) end
  ) stored,
  updated_at        timestamptz not null default now(),
  primary key (user_id, key_char)
);

-- =============================================================================
-- 10. ドメイン計算関数 (サーバー側を正とする)
-- =============================================================================

-- 実効WPM = WPM × (正確率)^2   ※ 正確率は 0..1
create or replace function public.compute_effective_wpm(p_wpm numeric, p_accuracy numeric)
returns numeric
language sql immutable
set search_path = ''
as $$
  select round(p_wpm * power(p_accuracy / 100.0, 2), 2);
$$;

-- ランク判定: 実効WPM と 最低正確率 の両方を満たした最上位ランク
--   S: eWPM >= 55 かつ 正確率 >= 97%
--   A: eWPM >= 42 かつ 正確率 >= 95%
--   B: eWPM >= 30 かつ 正確率 >= 92%
--   C: eWPM >= 18 かつ 正確率 >= 85%
--   D: それ以外
create or replace function public.compute_eval_rank(p_effective_wpm numeric, p_accuracy numeric)
returns public.eval_rank
language sql immutable
set search_path = ''
as $$
  select case
    when p_effective_wpm >= 55 and p_accuracy >= 97 then 'S'
    when p_effective_wpm >= 42 and p_accuracy >= 95 then 'A'
    when p_effective_wpm >= 30 and p_accuracy >= 92 then 'B'
    when p_effective_wpm >= 18 and p_accuracy >= 85 then 'C'
    else 'D'
  end::public.eval_rank;
$$;

-- レベル: Lv = floor(sqrt(xp / 50)) + 1   (Lv2=50XP, Lv3=200XP, Lv5=800XP, Lv10=4050XP)
create or replace function public.level_for_xp(p_xp bigint)
returns integer
language sql immutable
set search_path = ''
as $$
  select floor(sqrt(greatest(p_xp, 0) / 50.0))::integer + 1;
$$;

-- -----------------------------------------------------------------------------
-- 10-1. 評価テスト開始: サーバー側でランダム・層化抽出して出題を固定
--   難易度 × 入力種別 ごとにランダム順位を振り、順位 → 難易度 → 種別 の順に
--   ラウンドロビンで並べる。累積文字数が p_target_chars に達するまで採用。
--   => どの受験でも「先頭から打てた範囲」の難易度・かな/英字比率が揃う。
-- -----------------------------------------------------------------------------
create or replace function public.start_evaluation_test(
  p_subject        public.subject_code default null,
  p_time_limit_sec integer default 300,
  p_target_chars   integer default 2000
)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_ids uuid[];
  v_attempt_id uuid;
begin
  if v_uid is null then
    raise exception 'not authenticated' using errcode = '42501';
  end if;
  if p_time_limit_sec not between 30 and 1800 or p_target_chars not between 50 and 20000 then
    raise exception 'invalid parameters' using errcode = '22023';
  end if;

  -- 受験し直し (リセマラ) は abandoned として残し、教員が確認できるようにする
  update public.evaluation_attempts
     set status = 'abandoned'
   where user_id = v_uid and status = 'in_progress';

  with pool as (
    select q.id, q.input_type, q.difficulty, q.target_length,
           row_number() over (partition by q.difficulty, q.input_type order by random()) as rn
    from public.questions q
    join public.question_sets s on s.id = q.set_id
    where s.is_official_test_pool
      and (p_subject is null or s.subject = p_subject)
  ), ordered as (
    select id, target_length,
           row_number() over w as seq,
           sum(target_length) over (w rows between unbounded preceding and current row) as cum
    from pool
    window w as (order by rn, difficulty, input_type, id)
  )
  select array_agg(id order by seq) into v_ids
  from ordered
  where cum - target_length < p_target_chars;

  if v_ids is null or cardinality(v_ids) = 0 then
    raise exception 'no evaluation questions available' using errcode = 'P0002';
  end if;

  insert into public.evaluation_attempts (user_id, subject, question_ids, time_limit_sec)
  values (v_uid, p_subject, v_ids, p_time_limit_sec)
  returning id into v_attempt_id;

  return jsonb_build_object(
    'attempt_id', v_attempt_id,
    'time_limit_sec', p_time_limit_sec,
    'questions', (
      select jsonb_agg(jsonb_build_object(
               'id', q.id,
               'display_text', q.display_text,
               'reading_kana', q.reading_kana,
               'input_type', q.input_type,
               'difficulty', q.difficulty) order by t.ord)
      from unnest(v_ids) with ordinality as t(id, ord)
      join public.questions q on q.id = t.id
    )
  );
end;
$$;

-- -----------------------------------------------------------------------------
-- 10-2. プレイ結果の送信 (唯一の play_sessions 書き込み経路)
--   入力 p jsonb:
--     mode, format, subject?, question_set_id?, duration_sec, correct_keys, miss_count,
--     max_combo, questions_answered, first_try_correct, no_miss_questions, score,
--     time_series_wpm[], tab_blur_count, evaluation_attempt_id?,
--     key_stats: [{ "key": "a", "hits": 10, "misses": 1, "latency_samples": 9, "total_latency_ms": 1800 }, ...]
--   戻り値: { session_id, wpm, accuracy, effective_wpm, eval_rank, xp_gained, level, level_up, streak_days }
-- -----------------------------------------------------------------------------
create or replace function public.submit_play_session(p jsonb)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_uid         uuid := (select auth.uid());
  v_mode        public.play_mode   := (p ->> 'mode')::public.play_mode;
  v_format      public.play_format := (p ->> 'format')::public.play_format;
  v_duration    numeric := (p ->> 'duration_sec')::numeric;
  v_correct     integer := coalesce((p ->> 'correct_keys')::integer, 0);
  v_miss        integer := coalesce((p ->> 'miss_count')::integer, 0);
  v_attempt_id  uuid    := nullif(p ->> 'evaluation_attempt_id', '')::uuid;
  v_attempt     public.evaluation_attempts%rowtype;
  v_is_eval     boolean := v_mode = 'evaluation';
  v_wpm         numeric;
  v_accuracy    numeric;
  v_eff         numeric;
  v_rank        public.eval_rank;
  v_xp          integer;
  v_session_id  uuid;
  v_profile     public.profiles%rowtype;
  v_today       date := (now() at time zone 'Asia/Tokyo')::date;
  v_new_level   integer;
  v_streak      integer;
begin
  if v_uid is null then
    raise exception 'not authenticated' using errcode = '42501';
  end if;

  -- ---- 妥当性検証 (人間の上限を超える値・矛盾を拒否) ----
  if v_duration is null or v_duration <= 0 or v_duration > 7200 then
    raise exception 'invalid duration' using errcode = '22023';
  end if;
  if v_correct < 0 or v_miss < 0 or v_correct / v_duration > 25 then   -- 25打鍵/秒超は不正とみなす
    raise exception 'implausible keystroke rate' using errcode = '22023';
  end if;

  if v_is_eval then
    select * into v_attempt from public.evaluation_attempts
     where id = v_attempt_id and user_id = v_uid
     for update;
    if not found or v_attempt.status <> 'in_progress' then
      raise exception 'invalid or already submitted evaluation attempt' using errcode = '22023';
    end if;
    -- 申告時間は「サーバー計測の経過時間」「制限時間」を超えられない (5秒の通信猶予)
    if v_duration > extract(epoch from now() - v_attempt.started_at) + 5
       or v_duration > v_attempt.time_limit_sec + 5 then
      raise exception 'duration exceeds server-side elapsed time' using errcode = '22023';
    end if;
  elsif v_attempt_id is not null then
    raise exception 'evaluation_attempt_id is only allowed in evaluation mode' using errcode = '22023';
  end if;

  -- ---- 指標計算 ----
  v_wpm      := round((v_correct / 5.0) / (v_duration / 60.0), 2);
  v_accuracy := case when v_correct + v_miss = 0 then 0
                     else round(v_correct * 100.0 / (v_correct + v_miss), 2) end;
  v_eff      := public.compute_effective_wpm(v_wpm, v_accuracy);
  v_rank     := case when v_is_eval then public.compute_eval_rank(v_eff, v_accuracy) end;

  -- XP = 正打鍵/10 × 正確率係数 + モードボーナス (評価テストは XP 対象外にしない: 参加賞として付与)
  v_xp := floor(
            (v_correct / 10.0) * power(v_accuracy / 100.0, 2)
            * case v_mode
                when 'precision'  then 1.3
                when 'rpg_battle' then 1.2
                when 'weakness'   then 1.2
                when 'endless'    then 1.1
                else 1.0
              end
          )::integer;

  insert into public.play_sessions (
    user_id, mode, format, subject, question_set_id,
    duration_sec, correct_keys, miss_count, max_combo,
    questions_answered, first_try_correct, no_miss_questions, score,
    time_series_wpm, tab_blur_count,
    wpm, accuracy, effective_wpm, xp_gained,
    is_evaluation_test, eval_rank, evaluation_attempt_id
  ) values (
    v_uid, v_mode, v_format,
    nullif(p ->> 'subject', '')::public.subject_code,
    nullif(p ->> 'question_set_id', '')::uuid,
    v_duration, v_correct, v_miss,
    coalesce((p ->> 'max_combo')::integer, 0),
    coalesce((p ->> 'questions_answered')::integer, 0),
    coalesce((p ->> 'first_try_correct')::integer, 0),
    coalesce((p ->> 'no_miss_questions')::integer, 0),
    coalesce((p ->> 'score')::integer, 0),
    coalesce(p -> 'time_series_wpm', '[]'::jsonb),
    coalesce((p ->> 'tab_blur_count')::integer, 0),
    v_wpm, v_accuracy, v_eff, v_xp,
    v_is_eval, v_rank, v_attempt_id
  ) returning id into v_session_id;

  if v_is_eval then
    update public.evaluation_attempts
       set status = 'submitted', submitted_at = now(), play_session_id = v_session_id
     where id = v_attempt_id;
  end if;

  -- ---- キー別統計のマージ ----
  insert into public.user_key_stats as s
    (user_id, key_char, hit_count, miss_count, latency_samples, total_latency_ms, updated_at)
  select v_uid,
         k ->> 'key',
         greatest(coalesce((k ->> 'hits')::bigint, 0), 0),
         greatest(coalesce((k ->> 'misses')::bigint, 0), 0),
         greatest(coalesce((k ->> 'latency_samples')::bigint, 0), 0),
         greatest(coalesce((k ->> 'total_latency_ms')::bigint, 0), 0),
         now()
  from jsonb_array_elements(coalesce(p -> 'key_stats', '[]'::jsonb)) as k
  where char_length(coalesce(k ->> 'key', '')) between 1 and 16
  on conflict (user_id, key_char) do update
    set hit_count        = s.hit_count        + excluded.hit_count,
        miss_count       = s.miss_count       + excluded.miss_count,
        latency_samples  = s.latency_samples  + excluded.latency_samples,
        total_latency_ms = s.total_latency_ms + excluded.total_latency_ms,
        updated_at       = now();

  -- ---- XP・レベル・連続日数 ----
  select * into v_profile from public.profiles where id = v_uid for update;

  v_streak := case
    when v_profile.last_played_on = v_today     then greatest(v_profile.streak_days, 1)
    when v_profile.last_played_on = v_today - 1 then v_profile.streak_days + 1
    else 1
  end;
  v_new_level := public.level_for_xp(v_profile.xp + v_xp);

  update public.profiles
     set xp = xp + v_xp,
         level = v_new_level,
         streak_days = v_streak,
         last_played_on = v_today
   where id = v_uid;

  return jsonb_build_object(
    'session_id',    v_session_id,
    'wpm',           v_wpm,
    'accuracy',      v_accuracy,
    'effective_wpm', v_eff,
    'eval_rank',     v_rank,
    'xp_gained',     v_xp,
    'level',         v_new_level,
    'level_up',      v_new_level > v_profile.level,
    'streak_days',   v_streak
  );
end;
$$;

-- -----------------------------------------------------------------------------
-- 10-3. ランキング (他人の行は直接読ませず、公開可能な列だけ集計して返す)
--   指標: 実効WPM (サーバー計算値) の自己ベスト。評価テストは除外。
-- -----------------------------------------------------------------------------
create or replace function public.get_leaderboard(
  p_mode    public.play_mode,
  p_subject public.subject_code default null,   -- NULL = 全教科
  p_period  text default 'all',                 -- 'weekly' | 'all'
  p_limit   integer default 50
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
  achieved_at    timestamptz
)
language sql stable
security definer
set search_path = ''
as $$
  with best as (
    select distinct on (s.user_id)
           s.user_id, s.effective_wpm, s.wpm, s.accuracy, s.created_at
    from public.play_sessions s
    where not s.is_evaluation_test
      and s.mode = p_mode
      and (p_subject is null or s.subject = p_subject)
      and (p_period <> 'weekly'
           or s.created_at >= (date_trunc('week', now() at time zone 'Asia/Tokyo') at time zone 'Asia/Tokyo'))
    order by s.user_id, s.effective_wpm desc, s.created_at asc
  )
  select rank() over (order by b.effective_wpm desc, b.created_at asc),
         b.user_id = (select auth.uid()), pr.display_name, pr.level, a.name,
         b.effective_wpm, b.wpm, b.accuracy, b.created_at
  from best b
  join public.profiles pr on pr.id = b.user_id and pr.show_in_ranking
  left join public.achievements a on a.code = pr.current_title
  where (select auth.uid()) is not null
  order by 1
  limit least(greatest(p_limit, 1), 200);
$$;

-- -----------------------------------------------------------------------------
-- 10-4. 参加コードでクラスに参加
-- -----------------------------------------------------------------------------
create or replace function public.join_class(p_join_code text)
returns uuid
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_class_id uuid;
begin
  if v_uid is null then
    raise exception 'not authenticated' using errcode = '42501';
  end if;
  select id into v_class_id from public.classes where join_code = upper(trim(p_join_code));
  if v_class_id is null then
    raise exception 'class not found' using errcode = 'P0002';
  end if;
  insert into public.class_members (class_id, user_id) values (v_class_id, v_uid)
  on conflict do nothing;
  return v_class_id;
end;
$$;

-- =============================================================================
-- 11. Row Level Security
-- =============================================================================
alter table public.profiles            enable row level security;
alter table public.classes             enable row level security;
alter table public.class_members       enable row level security;
alter table public.achievements        enable row level security;
alter table public.user_achievements   enable row level security;
alter table public.question_sets       enable row level security;
alter table public.questions           enable row level security;
alter table public.evaluation_attempts enable row level security;
alter table public.play_sessions       enable row level security;
alter table public.user_key_stats      enable row level security;

-- ---- profiles: 本人と担任のみ参照。本人は表示名・称号・ランキング掲載のみ更新可 ----
create policy profiles_select on public.profiles for select to authenticated
  using (id = (select auth.uid()) or public.is_teacher_of(id));
create policy profiles_update_self on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

-- ---- classes ----
create policy classes_select on public.classes for select to authenticated
  using (teacher_id = (select auth.uid()) or public.is_class_member(id));
create policy classes_insert on public.classes for insert to authenticated
  with check (teacher_id = (select auth.uid()) and public.is_teacher());
create policy classes_update on public.classes for update to authenticated
  using (teacher_id = (select auth.uid())) with check (teacher_id = (select auth.uid()));
create policy classes_delete on public.classes for delete to authenticated
  using (teacher_id = (select auth.uid()));

-- ---- class_members: 参加は join_class() 経由。退出は本人、除名は担任 ----
create policy class_members_select on public.class_members for select to authenticated
  using (user_id = (select auth.uid()) or public.is_class_teacher(class_id));
create policy class_members_delete on public.class_members for delete to authenticated
  using (user_id = (select auth.uid()) or public.is_class_teacher(class_id));

-- ---- achievements: マスタは全員参照可 ----
create policy achievements_select on public.achievements for select to authenticated
  using (true);

-- ---- user_achievements: 本人と担任が参照。付与はサーバー関数のみ ----
create policy user_achievements_select on public.user_achievements for select to authenticated
  using (user_id = (select auth.uid()) or public.is_teacher_of(user_id));

-- ---- question_sets ----
--   参照: 公開 / 自作 / (教員なら) 評価テストプール
--   作成・更新: 自作のみ。評価テストプールフラグは教員のみ立てられる
create policy question_sets_select on public.question_sets for select to authenticated
  using (
    is_public
    or created_by = (select auth.uid())
    or (is_official_test_pool and public.is_teacher())
  );
create policy question_sets_insert on public.question_sets for insert to authenticated
  with check (
    created_by = (select auth.uid())
    and (not is_official_test_pool or public.is_teacher())
  );
create policy question_sets_update on public.question_sets for update to authenticated
  using (created_by = (select auth.uid()))
  with check (
    created_by = (select auth.uid())
    and (not is_official_test_pool or public.is_teacher())
  );
create policy question_sets_delete on public.question_sets for delete to authenticated
  using (created_by = (select auth.uid()));

-- ---- questions: 親の問題集の可視性・所有権に従う (サブクエリにも question_sets の RLS が効く) ----
create policy questions_select on public.questions for select to authenticated
  using (exists (select 1 from public.question_sets s where s.id = set_id));
create policy questions_insert on public.questions for insert to authenticated
  with check (exists (select 1 from public.question_sets s
                      where s.id = set_id and s.created_by = (select auth.uid())));
create policy questions_update on public.questions for update to authenticated
  using      (exists (select 1 from public.question_sets s
                      where s.id = set_id and s.created_by = (select auth.uid())))
  with check (exists (select 1 from public.question_sets s
                      where s.id = set_id and s.created_by = (select auth.uid())));
create policy questions_delete on public.questions for delete to authenticated
  using (exists (select 1 from public.question_sets s
                 where s.id = set_id and s.created_by = (select auth.uid())));

-- ---- evaluation_attempts / play_sessions / user_key_stats: 本人と担任が参照のみ ----
create policy evaluation_attempts_select on public.evaluation_attempts for select to authenticated
  using (user_id = (select auth.uid()) or public.is_teacher_of(user_id));
create policy play_sessions_select on public.play_sessions for select to authenticated
  using (user_id = (select auth.uid()) or public.is_teacher_of(user_id));
create policy user_key_stats_select on public.user_key_stats for select to authenticated
  using (user_id = (select auth.uid()) or public.is_teacher_of(user_id));

-- =============================================================================
-- 12. 権限 (Supabase 既定の GRANT ALL を絞り込む。RLS との二重防御)
-- =============================================================================
revoke all on all tables    in schema public from anon, authenticated;
revoke all on all functions in schema public from public, anon, authenticated;

grant select                                           on public.profiles            to authenticated;
grant update (display_name, current_title, show_in_ranking) on public.profiles       to authenticated;
grant select, insert, update, delete                   on public.classes             to authenticated;
grant select, delete                                   on public.class_members       to authenticated;
grant select                                           on public.achievements        to authenticated;
grant select                                           on public.user_achievements   to authenticated;
grant select, insert, update, delete                   on public.question_sets       to authenticated;
grant select, insert, update, delete                   on public.questions           to authenticated;
grant select                                           on public.evaluation_attempts to authenticated;
grant select                                           on public.play_sessions       to authenticated;
grant select                                           on public.user_key_stats      to authenticated;

-- classes.teacher_id / join_code の付け替えを防ぐ
revoke update on public.classes from authenticated;
grant  update (name) on public.classes to authenticated;
-- question_sets.created_by の付け替えを防ぐ
revoke update on public.question_sets from authenticated;
grant  update (subject, title, description, is_public, is_official_test_pool) on public.question_sets to authenticated;
-- questions.set_id の付け替えを防ぐ
revoke update on public.questions from authenticated;
grant  update (display_text, reading_kana, prompt_hint, explanation, input_type, difficulty, sort_order)
  on public.questions to authenticated;

-- RLS ヘルパー (ポリシー評価時に authenticated 権限で実行される)
grant execute on function public.is_teacher()            to authenticated;
grant execute on function public.is_teacher_of(uuid)     to authenticated;
grant execute on function public.is_class_member(uuid)   to authenticated;
grant execute on function public.is_class_teacher(uuid)  to authenticated;
-- 公開 RPC
grant execute on function public.start_evaluation_test(public.subject_code, integer, integer) to authenticated;
grant execute on function public.submit_play_session(jsonb)                                   to authenticated;
grant execute on function public.get_leaderboard(public.play_mode, public.subject_code, text, integer) to authenticated;
grant execute on function public.join_class(text)                                             to authenticated;
grant execute on function public.compute_effective_wpm(numeric, numeric) to authenticated;
grant execute on function public.compute_eval_rank(numeric, numeric)     to authenticated;
grant execute on function public.level_for_xp(bigint)                    to authenticated;
