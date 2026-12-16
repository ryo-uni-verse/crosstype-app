-- =============================================================================
-- Phase 8-C: 評価テストの実施回の出題を固定する
--
--  - 実施回を作った時点で、出題（問題の中身と順番）を 1 回だけ決めて保存する（evaluation_exam_questions）。
--    同じ実施回を受ける生徒は全員、受け直しも含めて同じ問題・同じ順番になる。
--  - 長さの目安は制限時間ごとに 1 分 = 600 字・3 分 = 1,500 字・5 分 = 2,500 字（target_length の合計）。
--    出題プールが足りないときは、固定した並びを最後まで打ったら先頭からくり返す（ブラウザ側。全員同じ順）。
--  - 問題の中身ごと保存するので、作成後に問題が直されたり非公開になったりしても、その実施回の出題は変わらない。
--  - 生徒は実施回の一覧（evaluation_exams）を読めるが、出題は別の表にあり担任しか読めない（受験前に見えない）。
--  - 問題別結果は「出題した回ごと」に記録する（同じ問題の 2 周目・3 周目も別の行。round = 何周目か）。
--  - 練習の評価テスト（実施回なし）は今までどおり受験ごとにランダム。
--  - 受験期間が終わった実施回はそのまま（受験済みの記録は当時の出題で残る）。
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. 実施回の出題（担任だけが読める。書き込みはトリガーだけ）
-- -----------------------------------------------------------------------------
create table public.evaluation_exam_questions (
  exam_id    uuid primary key references public.evaluation_exams (id) on delete cascade,
  -- [{id, display_text, reading_kana, input_type, difficulty, target_length}, ...]（出題順）
  questions  jsonb not null check (jsonb_typeof(questions) = 'array' and jsonb_array_length(questions) > 0),
  created_at timestamptz not null default now()
);
alter table public.evaluation_exam_questions enable row level security;

create policy evaluation_exam_questions_select on public.evaluation_exam_questions
  for select to authenticated
  using (exists (
    select 1 from public.evaluation_exams e
    where e.id = exam_id and public.is_class_teacher(e.class_id)
  ));
grant select on public.evaluation_exam_questions to authenticated;

-- 受験が実施回の固定の出題で、くり返して出すものか
alter table public.evaluation_attempts
  add column repeats boolean not null default false;

-- -----------------------------------------------------------------------------
-- 2. 出題を決める（start_evaluation_test と同じ層化抽出: 難易度 × 入力方式ごとに乱順で 1 つずつ順に取る）
-- -----------------------------------------------------------------------------
create or replace function public.exam_target_chars(p_time_limit_sec integer)
returns integer
language sql
immutable
set search_path = ''
as $$
  select case
    when p_time_limit_sec <= 60  then 600
    when p_time_limit_sec <= 180 then 1500
    else 2500
  end;
$$;

create or replace function public.pick_evaluation_questions(p_subject public.subject_code, p_target_chars integer)
returns jsonb
language sql
volatile
security definer
set search_path = ''
as $$
  with pool as (
    select q.id, q.display_text, q.reading_kana, q.input_type, q.difficulty, q.target_length,
           row_number() over (partition by q.difficulty, q.input_type order by random()) as rn
    from public.questions q
    join public.question_sets s on s.id = q.set_id
    where s.is_official_test_pool
      and q.status = 'published'
      and (p_subject is null or s.subject = p_subject)
  ), ordered as (
    select *,
           row_number() over w as seq,
           sum(target_length) over (w rows between unbounded preceding and current row) as cum
    from pool
    window w as (order by rn, difficulty, input_type, id)
  )
  select jsonb_agg(jsonb_build_object(
           'id',            id,
           'display_text',  display_text,
           'reading_kana',  reading_kana,
           'input_type',    input_type,
           'difficulty',    difficulty,
           'target_length', target_length) order by seq)
  from ordered
  where cum - target_length < p_target_chars;
$$;

-- 実施回を作ったときに出題を固定する（アプリの作成処理はそのまま insert するだけ）
create or replace function public.freeze_exam_questions()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_questions jsonb;
begin
  v_questions := public.pick_evaluation_questions(new.subject, public.exam_target_chars(new.time_limit_sec));
  if v_questions is null then
    raise exception 'no evaluation questions available' using errcode = 'P0002';
  end if;
  insert into public.evaluation_exam_questions (exam_id, questions) values (new.id, v_questions);
  return null;
end;
$$;

create trigger evaluation_exams_freeze_questions
  after insert on public.evaluation_exams
  for each row execute function public.freeze_exam_questions();

-- すでにある実施回: 受験期間が終わっていないものは、今ここで出題を固定する
insert into public.evaluation_exam_questions (exam_id, questions)
select e.id, p.questions
from public.evaluation_exams e
cross join lateral (
  select public.pick_evaluation_questions(e.subject, public.exam_target_chars(e.time_limit_sec)) as questions
) p
where e.closes_at > now()
  and p.questions is not null
on conflict (exam_id) do nothing;

-- -----------------------------------------------------------------------------
-- 3. 実施回で受験を始める: 固定した出題をそのまま返す（抽選しない）
-- -----------------------------------------------------------------------------
create or replace function public.start_exam_attempt(p_exam_id uuid)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_uid        uuid := (select auth.uid());
  v_exam       public.evaluation_exams%rowtype;
  v_questions  jsonb;
  v_used       integer;
  v_attempt_id uuid;
  v_result     jsonb;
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

  select questions into v_questions from public.evaluation_exam_questions where exam_id = p_exam_id;

  if v_questions is null then
    -- 出題を固定していない実施回（8-C より前に終わったもの）: これまでどおり受験ごとに抽選
    v_result := public.start_evaluation_test(v_exam.subject, v_exam.time_limit_sec);
    update public.evaluation_attempts set exam_id = p_exam_id where id = (v_result ->> 'attempt_id')::uuid;
    return v_result || jsonb_build_object('exam_id', p_exam_id, 'attempts_used', v_used + 1, 'max_attempts', v_exam.max_attempts);
  end if;

  -- 受験し直し (リセマラ) は abandoned として残し、教員が確認できるようにする
  update public.evaluation_attempts
     set status = 'abandoned'
   where user_id = v_uid and status = 'in_progress';

  insert into public.evaluation_attempts (user_id, subject, question_ids, time_limit_sec, exam_id, repeats)
  values (
    v_uid, v_exam.subject,
    (select array_agg((e ->> 'id')::uuid order by n) from jsonb_array_elements(v_questions) with ordinality as x(e, n)),
    v_exam.time_limit_sec, p_exam_id, true
  )
  returning id into v_attempt_id;

  return jsonb_build_object(
    'attempt_id',     v_attempt_id,
    'time_limit_sec', v_exam.time_limit_sec,
    'questions',      (select jsonb_agg(e - 'target_length' order by n) from jsonb_array_elements(v_questions) with ordinality as x(e, n)),
    'repeat',         true,
    'exam_id',        p_exam_id,
    'attempts_used',  v_used + 1,
    'max_attempts',   v_exam.max_attempts
  );
end;
$$;

-- -----------------------------------------------------------------------------
-- 4. 提出: 問題別結果を「出題した回ごと」に記録する（同じ問題の 2 周目以降も別の行）
--    ほかの処理は 6-B と同じ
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

  -- 打鍵数・ミス数の合計と問題ごとの通算（user_question_stats は問題ごとにまとめる）は submit_play_session が記録する
  perform set_config('crosstype.eval_submit', 'on', true);
  v_result := public.submit_play_session(p);
  perform set_config('crosstype.eval_submit', 'off', true);

  -- 問題別結果: 出題した問題の記録を、打った順にすべて（くり返しで同じ問題が何度出ても、それぞれ 1 行）。
  -- 受験の出題に含まれない ID は捨てる。出題の ID は重複しないので、結合で行が増えることはない
  select coalesce(jsonb_agg(jsonb_build_object(
           'question_id',  r.question_id,
           'round',        r.round,
           'correct_keys', r.correct_keys,
           'misses',       r.misses,
           'elapsed_ms',   r.elapsed_ms,
           'completed',    r.completed) order by r.n), '[]'::jsonb)
    into v_results
  from (
    select x.n,
           t.id as question_id,
           row_number() over (partition by t.id order by x.n)                         as round,
           least(greatest(coalesce((e ->> 'correct_keys')::integer, 0), 0), 10000)   as correct_keys,
           least(greatest(coalesce((e ->> 'misses')::integer, 0), 0), 10000)         as misses,
           least(greatest(coalesce((e ->> 'elapsed_ms')::integer, 0), 0), 1800000)   as elapsed_ms,
           coalesce((e ->> 'completed')::boolean, false)                             as completed
    from jsonb_array_elements(coalesce(p -> 'question_stats', '[]'::jsonb)) with ordinality as x(e, n)
    join (select distinct u.id from unnest(v_attempt.question_ids) as u(id)) t
      on t.id::text = lower(e ->> 'question_id')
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

-- -----------------------------------------------------------------------------
-- 5. レポート: 何周目か・くり返しの有無を返す。問題の中身は固定した出題を優先する
-- -----------------------------------------------------------------------------
create or replace function public.get_evaluation_report(p_attempt_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_uid       uuid := (select auth.uid());
  v_attempt   public.evaluation_attempts%rowtype;
  v_session   public.play_sessions%rowtype;
  v_student   public.profiles%rowtype;
  v_fixed     jsonb;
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
  select questions into v_fixed from public.evaluation_exam_questions where exam_id = v_attempt.exam_id;

  return jsonb_build_object(
    'attempt', jsonb_build_object(
      'id',             v_attempt.id,
      'subject',        v_attempt.subject,
      'time_limit_sec', v_attempt.time_limit_sec,
      'status',         v_attempt.status,
      'started_at',     v_attempt.started_at,
      'submitted_at',   v_attempt.submitted_at,
      'question_count', cardinality(v_attempt.question_ids),
      'repeats',        v_attempt.repeats,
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
               'question_id',  (r ->> 'question_id')::uuid,
               'round',        coalesce((r ->> 'round')::integer, 1),
               'display_text', coalesce(f.e ->> 'display_text', q.display_text),
               'reading_kana', case when f.e is not null then f.e ->> 'reading_kana' else q.reading_kana end,
               'input_type',   coalesce(f.e ->> 'input_type', q.input_type::text),
               'difficulty',   coalesce((f.e ->> 'difficulty')::integer, q.difficulty),
               'correct_keys', (r ->> 'correct_keys')::integer,
               'misses',       (r ->> 'misses')::integer,
               'elapsed_ms',   (r ->> 'elapsed_ms')::integer,
               'completed',    (r ->> 'completed')::boolean) order by x.n), '[]'::jsonb)
      from jsonb_array_elements(v_attempt.question_results) with ordinality as x(r, n)
      left join public.questions q on q.id = (r ->> 'question_id')::uuid
      left join lateral (
        select fe as e from jsonb_array_elements(v_fixed) as fe where fe ->> 'id' = r ->> 'question_id' limit 1
      ) f on true
      where q.id is not null or f.e is not null
    ) end
  );
end;
$$;

-- -----------------------------------------------------------------------------
-- 権限
-- -----------------------------------------------------------------------------
revoke all on function public.exam_target_chars(integer)                                  from public, anon;
revoke all on function public.pick_evaluation_questions(public.subject_code, integer)      from public, anon, authenticated;
revoke all on function public.freeze_exam_questions()                                     from public, anon, authenticated;
grant execute on function public.exam_target_chars(integer) to authenticated;
