-- =============================================================================
-- CrossType Phase 3: プレイモード・ゲーミフィケーション
--
--   1. play_sessions.cleared        RPG の討伐成功・丁寧モードの完走など「クリアしたか」
--   2. user_question_stats          問題ごとの累積成績（苦手克服モードの「誤答した用語」の抽出元）
--   3. achievements の初期データ     実績・称号のマスタ
--   4. submit_play_session の拡張    入力検証の強化、問題別成績のマージ、RPG 討伐ボーナス、実績の自動付与
--
-- 成績に効く値（XP・実績）はこれまでどおりサーバー側の関数だけが書き込む。
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. クリア判定
-- -----------------------------------------------------------------------------
alter table public.play_sessions
  add column cleared boolean not null default false;

-- -----------------------------------------------------------------------------
-- 2. 問題ごとの累積成績
--   attempts        出題されて打ち終えた（または途中でミスした）回数
--   wrong_attempts  ミスした、またはクイズでヒントを使った回数（= 定着していない）
--   quiz_attempts / quiz_first_try  クイズ形式での出題数と、ヒントなし・ミスなしで答えられた数
-- -----------------------------------------------------------------------------
create table public.user_question_stats (
  user_id         uuid not null references public.profiles (id) on delete cascade,
  question_id     uuid not null references public.questions (id) on delete cascade,
  attempts        integer not null default 0 check (attempts >= 0),
  miss_count      integer not null default 0 check (miss_count >= 0),
  wrong_attempts  integer not null default 0 check (wrong_attempts >= 0),
  quiz_attempts   integer not null default 0 check (quiz_attempts >= 0),
  quiz_first_try  integer not null default 0 check (quiz_first_try >= 0),
  last_played_at  timestamptz not null default now(),
  primary key (user_id, question_id)
);
create index user_question_stats_wrong_idx
  on public.user_question_stats (user_id, wrong_attempts desc, last_played_at desc);

alter table public.user_question_stats enable row level security;
create policy user_question_stats_select on public.user_question_stats for select to authenticated
  using (user_id = (select auth.uid()) or public.is_teacher_of(user_id));

revoke all on public.user_question_stats from anon, authenticated;
grant select on public.user_question_stats to authenticated;

-- -----------------------------------------------------------------------------
-- 3. 実績・称号マスタ（何度実行しても同じ内容になる）
-- -----------------------------------------------------------------------------
insert into public.achievements (code, name, description, category, is_title, sort_order) values
  ('first_play',       'はじめの一歩',         '初めてプレイを記録した',                                   'general',  false,  10),
  ('streak_3',         '三日坊主卒業',         '3日連続でプレイした',                                     'streak',   false,  20),
  ('streak_7',         '継続は力なり',         '7日連続でプレイした（7日連続ログイン）',                     'streak',   true,   21),
  ('streak_30',        '習慣の達人',           '30日連続でプレイした',                                    'streak',   true,   22),
  ('level_5',          '見習いタイピスト',     'レベル5に到達した',                                        'level',    false,  30),
  ('level_10',         '一人前のタイピスト',   'レベル10に到達した',                                       'level',    true,   31),
  ('level_20',         'タイピングマスター',   'レベル20に到達した',                                       'level',    true,   32),
  ('accuracy_100',     '正確無比',             '100打鍵以上をミスなし（正確率100%）で打ち切った',            'skill',    true,   40),
  ('precision_98',     '精密機械',             '丁寧モードで200打鍵以上・正確率98%以上を達成した',           'skill',    true,   41),
  ('combo_100',        '百連撃',               '1回のプレイで100コンボを達成した',                          'skill',    false,  42),
  ('ewpm_40',          '指先の風',             '実効WPM 40以上を達成した',                                 'skill',    false,  43),
  ('ewpm_60',          '疾風の指',             '実効WPM 60以上を達成した',                                 'skill',    true,   44),
  ('speed_up_20',      '成長の証',             '速度上昇率+20%を達成した（最初の3回の平均実効WPMから20%以上向上）', 'growth', true, 50),
  ('rpg_first_win',    'モンスターハンター',   'RPGバトルで初めてモンスターを討伐した',                     'mode',     false,  60),
  ('rpg_win_10',       '歴戦の勇者',           'RPGバトルでモンスターを10体討伐した',                       'mode',     true,   61),
  ('endless_100',      '不屈の探究者',         'エンドレスモードで1回に100問以上を解いた',                   'mode',     true,   62),
  ('quiz_perfect_10',  '完全想起',             'クイズ形式で10問以上を、すべてヒントなし・ミスなしで答えた',   'mode',     true,   63),
  ('weakness_10',      '弱点ハンター',         '苦手克服モードを10回プレイした',                            'mode',     false,  64),
  ('master_japanese',  '国語の達人',           '国語の問題を累計150問以上・正確率90%以上で解いた',           'subject',  true,   70),
  ('master_math',      '数学の達人',           '数学の問題を累計150問以上・正確率90%以上で解いた',           'subject',  true,   71),
  ('master_english',   '英語の達人',           '英語の問題を累計150問以上・正確率90%以上で解いた',           'subject',  true,   72),
  ('master_science',   '理科の達人',           '理科の問題を累計150問以上・正確率90%以上で解いた',           'subject',  true,   73),
  ('master_social',    '地歴公民の達人',       '地歴公民の問題を累計150問以上・正確率90%以上で解いた',       'subject',  true,   74),
  ('master_info',      '情報の達人',           '情報の問題を累計150問以上・正確率90%以上で解いた',           'subject',  true,   75)
on conflict (code) do update
  set name = excluded.name,
      description = excluded.description,
      category = excluded.category,
      is_title = excluded.is_title,
      sort_order = excluded.sort_order;

-- -----------------------------------------------------------------------------
-- 4. プレイ結果の保存（Phase 0 版を置き換え。引数・戻り値の型は同じなので権限は引き継がれる）
--
-- 追加の入力（すべて省略可）
--   cleared          boolean  RPG: 討伐成功 / 丁寧: ライフを残して完走
--   question_stats   array    [{question_id, misses, hint_level, first_try, completed}] 出題 1 回につき 1 要素
--
-- 追加の戻り値
--   bonus_xp       RPG の討伐ボーナス（正打鍵 ÷ 4、上限 30）
--   achievements   今回新しく獲得した実績 [{code, name, description, is_title}]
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
  v_mode        public.play_mode;
  v_format      public.play_format;
  v_subject     public.subject_code;
  v_duration    numeric;
  v_correct     integer;
  v_miss        integer;
  v_max_combo   integer;
  v_answered    integer;
  v_first_try   integer;
  v_no_miss     integer;
  v_score       integer;
  v_cleared     boolean;
  v_series      jsonb;
  v_attempt_id  uuid;
  v_attempt     public.evaluation_attempts%rowtype;
  v_is_eval     boolean;
  v_wpm         numeric;
  v_accuracy    numeric;
  v_eff         numeric;
  v_rank        public.eval_rank;
  v_xp          integer;
  v_bonus_xp    integer := 0;
  v_session_id  uuid;
  v_profile     public.profiles%rowtype;
  v_today       date := (now() at time zone 'Asia/Tokyo')::date;
  v_new_level   integer;
  v_streak      integer;
  v_new_achievements jsonb;
begin
  if v_uid is null then
    raise exception 'not authenticated' using errcode = '42501';
  end if;
  if p is null or jsonb_typeof(p) <> 'object' then
    raise exception 'invalid payload' using errcode = '22023';
  end if;

  v_mode       := (p ->> 'mode')::public.play_mode;
  v_format     := (p ->> 'format')::public.play_format;
  v_subject    := nullif(p ->> 'subject', '')::public.subject_code;
  v_duration   := (p ->> 'duration_sec')::numeric;
  v_correct    := coalesce((p ->> 'correct_keys')::integer, 0);
  v_miss       := coalesce((p ->> 'miss_count')::integer, 0);
  v_max_combo  := coalesce((p ->> 'max_combo')::integer, 0);
  v_answered   := coalesce((p ->> 'questions_answered')::integer, 0);
  v_first_try  := coalesce((p ->> 'first_try_correct')::integer, 0);
  v_no_miss    := coalesce((p ->> 'no_miss_questions')::integer, 0);
  v_score      := coalesce((p ->> 'score')::integer, 0);
  v_cleared    := coalesce((p ->> 'cleared')::boolean, false);
  v_series     := coalesce(p -> 'time_series_wpm', '[]'::jsonb);
  v_attempt_id := nullif(p ->> 'evaluation_attempt_id', '')::uuid;
  v_is_eval    := v_mode = 'evaluation';

  -- ---- 妥当性検証 (人間の上限を超える値・矛盾を拒否) ----
  if v_mode is null or v_format is null then
    raise exception 'mode and format are required' using errcode = '22023';
  end if;
  if v_duration is null or v_duration <= 0 or v_duration > 7200 then
    raise exception 'invalid duration' using errcode = '22023';
  end if;
  if v_correct < 0 or v_miss < 0 or v_correct / v_duration > 25 then   -- 25打鍵/秒超は不正とみなす
    raise exception 'implausible keystroke rate' using errcode = '22023';
  end if;
  if v_max_combo < 0 or v_max_combo > v_correct
     or v_answered < 0 or v_answered > v_correct
     or v_first_try < 0 or v_first_try > v_answered
     or v_no_miss < 0 or v_no_miss > v_answered
     or v_score < 0 or v_score > 10000000 then
    raise exception 'inconsistent counters' using errcode = '22023';
  end if;
  if jsonb_typeof(v_series) <> 'array' or jsonb_array_length(v_series) > ceil(v_duration / 10) + 1 then
    raise exception 'invalid time series' using errcode = '22023';
  end if;
  if jsonb_array_length(coalesce(p -> 'key_stats', '[]'::jsonb)) > 300
     or jsonb_array_length(coalesce(p -> 'question_stats', '[]'::jsonb)) > 2000 then
    raise exception 'payload too large' using errcode = '22023';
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

  -- クリアはモードごとに意味がある場合だけ記録する。
  -- RPG の討伐は「10 打鍵以上・正確率 70% 以上」を満たさないと認めない
  v_cleared := case
    when v_mode = 'rpg_battle' then v_cleared and v_correct >= 10 and v_accuracy >= 70
    when v_mode = 'precision'  then v_cleared
    else false
  end;

  -- XP = 正打鍵/10 × 正確率² × モード係数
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
  -- 討伐ボーナス = 正打鍵 ÷ 4（上限 30）。
  -- 固定値にすると「やさしい」を数秒で倒す周回で XP を稼げてしまうので、打った量に比例させる
  if v_mode = 'rpg_battle' and v_cleared then
    v_bonus_xp := least(30, floor(v_correct / 4.0)::integer);
  end if;
  v_xp := v_xp + v_bonus_xp;

  insert into public.play_sessions (
    user_id, mode, format, subject, question_set_id,
    duration_sec, correct_keys, miss_count, max_combo,
    questions_answered, first_try_correct, no_miss_questions, score, cleared,
    time_series_wpm, tab_blur_count,
    wpm, accuracy, effective_wpm, xp_gained,
    is_evaluation_test, eval_rank, evaluation_attempt_id
  ) values (
    v_uid, v_mode, v_format, v_subject,
    nullif(p ->> 'question_set_id', '')::uuid,
    v_duration, v_correct, v_miss, v_max_combo,
    v_answered, v_first_try, v_no_miss, v_score, v_cleared,
    v_series,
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
         sum(greatest(coalesce((k ->> 'hits')::bigint, 0), 0)),
         sum(greatest(coalesce((k ->> 'misses')::bigint, 0), 0)),
         sum(greatest(coalesce((k ->> 'latency_samples')::bigint, 0), 0)),
         sum(greatest(coalesce((k ->> 'total_latency_ms')::bigint, 0), 0)),
         now()
  from jsonb_array_elements(coalesce(p -> 'key_stats', '[]'::jsonb)) as k
  where char_length(coalesce(k ->> 'key', '')) between 1 and 16
  group by k ->> 'key'
  on conflict (user_id, key_char) do update
    set hit_count        = s.hit_count        + excluded.hit_count,
        miss_count       = s.miss_count       + excluded.miss_count,
        latency_samples  = s.latency_samples  + excluded.latency_samples,
        total_latency_ms = s.total_latency_ms + excluded.total_latency_ms,
        updated_at       = now();

  -- ---- 問題別成績のマージ（存在する問題だけ。同じ問題の複数回の出題はまとめる） ----
  insert into public.user_question_stats as s
    (user_id, question_id, attempts, miss_count, wrong_attempts, quiz_attempts, quiz_first_try, last_played_at)
  select v_uid, q.id,
         count(*),
         sum(least(greatest(coalesce((e ->> 'misses')::integer, 0), 0), 1000)),
         count(*) filter (where coalesce((e ->> 'misses')::integer, 0) > 0
                             or coalesce((e ->> 'hint_level')::integer, 0) > 0
                             or not coalesce((e ->> 'completed')::boolean, true)),
         case when v_format = 'quiz' then count(*) else 0 end,
         case when v_format = 'quiz'
              then count(*) filter (where coalesce((e ->> 'first_try')::boolean, false)
                                      and coalesce((e ->> 'misses')::integer, 0) = 0
                                      and coalesce((e ->> 'hint_level')::integer, 0) = 0)
              else 0 end,
         now()
  from jsonb_array_elements(coalesce(p -> 'question_stats', '[]'::jsonb)) as e
  join public.questions q
    on q.id = case when (e ->> 'question_id') ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
                   then (e ->> 'question_id')::uuid end
  group by q.id
  on conflict (user_id, question_id) do update
    set attempts       = s.attempts       + excluded.attempts,
        miss_count     = s.miss_count     + excluded.miss_count,
        wrong_attempts = s.wrong_attempts + excluded.wrong_attempts,
        quiz_attempts  = s.quiz_attempts  + excluded.quiz_attempts,
        quiz_first_try = s.quiz_first_try + excluded.quiz_first_try,
        last_played_at = now();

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

  -- ---- 実績の判定と付与（獲得済みのものは on conflict で無視） ----
  with
  subject_total as (
    select coalesce(sum(s.questions_answered), 0) as answered,
           coalesce(sum(s.correct_keys), 0)       as correct,
           coalesce(sum(s.miss_count), 0)         as misses
    from public.play_sessions s
    where s.user_id = v_uid and v_subject is not null and s.subject = v_subject
  ),
  -- 速度上昇率の基準: 最初の 3 回（50 打鍵以上のプレイ）の平均実効 WPM
  baseline as (
    select avg(f.effective_wpm) as eff, count(*) as n
    from (select s.effective_wpm from public.play_sessions s
          where s.user_id = v_uid and s.correct_keys >= 50 and s.id <> v_session_id
          order by s.created_at asc limit 3) f
  ),
  mode_counts as (
    select count(*) filter (where s.mode = 'rpg_battle' and s.cleared) as rpg_wins,
           count(*) filter (where s.mode = 'weakness')                  as weakness_plays
    from public.play_sessions s
    where s.user_id = v_uid
  ),
  candidates (code) as (
              select 'first_play'
    union all select 'streak_3'        where v_streak >= 3
    union all select 'streak_7'        where v_streak >= 7
    union all select 'streak_30'       where v_streak >= 30
    union all select 'level_5'         where v_new_level >= 5
    union all select 'level_10'        where v_new_level >= 10
    union all select 'level_20'        where v_new_level >= 20
    union all select 'accuracy_100'    where v_correct >= 100 and v_miss = 0
    union all select 'precision_98'    where v_mode = 'precision' and v_correct >= 200 and v_accuracy >= 98
    union all select 'combo_100'       where v_max_combo >= 100
    union all select 'ewpm_40'         where v_eff >= 40 and v_correct >= 50
    union all select 'ewpm_60'         where v_eff >= 60 and v_correct >= 50
    union all select 'speed_up_20'     from baseline b
                                       where b.n >= 3 and b.eff > 0 and v_correct >= 50 and v_eff >= b.eff * 1.2
    union all select 'rpg_first_win'   from mode_counts m where m.rpg_wins >= 1
    union all select 'rpg_win_10'      from mode_counts m where m.rpg_wins >= 10
    union all select 'endless_100'     where v_mode = 'endless' and v_answered >= 100
    union all select 'quiz_perfect_10' where v_format = 'quiz' and v_answered >= 10 and v_first_try = v_answered
    union all select 'weakness_10'     from mode_counts m where m.weakness_plays >= 10
    union all select 'master_' || v_subject::text
                                       from subject_total t
                                       where t.answered >= 150 and t.correct + t.misses > 0
                                         and t.correct * 100.0 / (t.correct + t.misses) >= 90
  ),
  inserted as (
    insert into public.user_achievements (user_id, achievement_code, play_session_id)
    select v_uid, c.code, v_session_id
    from candidates c
    join public.achievements a on a.code = c.code
    on conflict (user_id, achievement_code) do nothing
    returning achievement_code
  )
  select coalesce(jsonb_agg(jsonb_build_object(
           'code', a.code, 'name', a.name, 'description', a.description, 'is_title', a.is_title)
           order by a.sort_order), '[]'::jsonb)
    into v_new_achievements
  from inserted i
  join public.achievements a on a.code = i.achievement_code;

  return jsonb_build_object(
    'session_id',    v_session_id,
    'wpm',           v_wpm,
    'accuracy',      v_accuracy,
    'effective_wpm', v_eff,
    'eval_rank',     v_rank,
    'xp_gained',     v_xp,
    'bonus_xp',      v_bonus_xp,
    'cleared',       v_cleared,
    'xp_total',      v_profile.xp + v_xp,
    'level',         v_new_level,
    'level_up',      v_new_level > v_profile.level,
    'streak_days',   v_streak,
    'achievements',  v_new_achievements
  );
end;
$$;
