-- =============================================================================
-- CrossType Phase 4: 評価テスト（厳格モード・離脱ログ・評価レポート）
--   1. evaluation_attempts に離脱ログ・問題別結果の列を追加
--   2. log_evaluation_event       : 受験中の画面離脱/復帰をサーバー時刻で記録
--   3. submit_evaluation_test     : 評価テスト専用の提出口（submit_play_session を内部で呼ぶ）
--   4. play_sessions のトリガー   : 評価テストの記録は 3 を経由しないと保存できない
--   5. get_evaluation_report      : 評価レポート（本人・担任のみ）
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. 列の追加
--   events           : [{kind, at, elapsed_ms, away_ms?}]（kind = hidden | blur | return）
--   leave_count      : 画面から離れた回数（events が上限で切れても数え続ける）
--   question_results : 提出時の問題別結果 [{question_id, correct_keys, misses, elapsed_ms, completed}]
-- -----------------------------------------------------------------------------
alter table public.evaluation_attempts
  add column events           jsonb   not null default '[]'::jsonb,
  add column leave_count      integer not null default 0 check (leave_count >= 0),
  add column question_results jsonb   not null default '[]'::jsonb,
  add constraint evaluation_attempts_events_is_array  check (jsonb_typeof(events) = 'array'),
  add constraint evaluation_attempts_results_is_array check (jsonb_typeof(question_results) = 'array');

-- -----------------------------------------------------------------------------
-- 2. 離脱ログ
--   クライアントは離脱/復帰の「瞬間」に送るので、後からまとめて消すことはできない。
--   時刻・経過時間はサーバーが付ける。受験中（制限時間 + 30 秒以内）の本人の受験だけ受け付ける。
--   戻り値: 現在の leave_count
-- -----------------------------------------------------------------------------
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
  if p_kind is null or p_kind not in ('hidden', 'blur', 'return') then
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
         leave_count = leave_count + case when p_kind in ('hidden', 'blur') then 1 else 0 end
   where id = p_attempt_id
  returning leave_count into v_attempt.leave_count;

  return v_attempt.leave_count;
end;
$$;

-- -----------------------------------------------------------------------------
-- 4. 評価テストの記録は submit_evaluation_test 経由でのみ作れる
--   （submit_play_session を直接呼ぶと離脱回数・問題別結果の検証を通らないため）
--   トランザクション内だけ有効な設定値で経由を判定する。PostgREST からは設定できない。
-- -----------------------------------------------------------------------------
create or replace function public.guard_evaluation_insert()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.is_evaluation_test and coalesce(current_setting('crosstype.eval_submit', true), '') <> 'on' then
    raise exception 'evaluation results must be submitted via submit_evaluation_test' using errcode = '42501';
  end if;
  return new;
end;
$$;

create trigger play_sessions_guard_evaluation
  before insert on public.play_sessions
  for each row execute function public.guard_evaluation_insert();

-- -----------------------------------------------------------------------------
-- 3. 評価テストの提出
--   - 速度・正確率・ランクなどの計算と検証は submit_play_session に任せる
--   - 離脱回数はクライアント申告とサーバー記録の大きい方を採用する
--   - 問題別結果は出題した問題のものだけ、出題順に保存する（重複・範囲外は捨てる）
--   戻り値: submit_play_session の戻り値 + attempt_id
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

  return v_result || jsonb_build_object('attempt_id', v_attempt_id);
end;
$$;

-- -----------------------------------------------------------------------------
-- 5. 評価レポート
--   本人または担任だけが読める。出題内容は提出済みの受験だけ返す
--   （評価用問題プールは生徒から直接は読めないため、定義者権限でまとめて返す）
-- -----------------------------------------------------------------------------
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
      'events',         v_attempt.events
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
revoke all on function public.log_evaluation_event(uuid, text, integer) from public, anon;
revoke all on function public.submit_evaluation_test(jsonb)            from public, anon;
revoke all on function public.get_evaluation_report(uuid)              from public, anon;
revoke all on function public.guard_evaluation_insert()                from public, anon, authenticated;
grant execute on function public.log_evaluation_event(uuid, text, integer) to authenticated;
grant execute on function public.submit_evaluation_test(jsonb)            to authenticated;
grant execute on function public.get_evaluation_report(uuid)              to authenticated;
