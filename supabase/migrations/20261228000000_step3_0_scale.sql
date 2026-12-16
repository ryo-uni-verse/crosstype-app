-- =============================================================================
-- Step 3-0: 問題の大量追加への備え
--   1. questions.pick_key（問題ごとの乱数）と、公開中の問題を pick_key 順に引ける索引
--      → 「ランダムに数問」を、全問題の並べ替えなしで選べるようにする
--   2. get_today_review: 新しい問題（1 日 3 問まで）を pick_key の索引で選ぶ（問題数が増えても速さが変わらない）
--   3. get_weakness_candidates: 苦手練習の候補を、公開中の問題から無作為に決まった数だけ選ぶ
-- 何度流しても同じ結果になる（if not exists / create or replace）。
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. 問題ごとの乱数（0 以上 1 未満）。既存の問題にも乱数が入る。seed・CSV 取り込みで入る問題は既定値で付く
-- -----------------------------------------------------------------------------
alter table public.questions add column if not exists pick_key real not null default random();

create index if not exists questions_pick_idx on public.questions (pick_key) where status = 'published';

-- -----------------------------------------------------------------------------
-- 2. 今日の復習（8-B-1 の get_today_review を置き換え。返す形は同じ）
--    復習日が来た問題 → 足りない分を、まだ取り組んでいない公式問題から 1 回 3 問まで。
--    新しい問題は「乱数の位置から pick_key 順に、条件に合う最初の 1 問」を 3 回選ぶ（索引をたどるだけで済む）
-- -----------------------------------------------------------------------------
create or replace function public.get_today_review(p_subject public.subject_code default null)
returns jsonb
language plpgsql
volatile
set search_path = ''
as $$
declare
  v_status    jsonb := public.review_day_status(p_subject);
  v_remaining integer := case when (v_status ->> 'cleared')::boolean then 0 else (v_status ->> 'remaining')::integer end;
  v_today     date := public.jst_today();
  v_uid       uuid := (select auth.uid());
  v_need      integer;
  v_picked    uuid[] := '{}';
  v_id        uuid;
  v_r         real;
  v_sets      uuid[];
  v_questions jsonb;
begin
  -- 復習日が来た問題の数は review_day_status と同じ条件で数えている
  v_need := least(3, greatest(v_remaining - least((v_status ->> 'due')::integer, v_remaining), 0));

  -- 新しい問題を出す問題集（公式・公開・評価テスト用でない。教科を指定したらその教科）。
  -- 問題集を先に決めておくと、問題は pick_key の索引をたどるだけで探せる（教科で絞っても速さが変わらない）
  select coalesce(array_agg(qs.id), '{}') into v_sets
  from public.question_sets qs
  where qs.is_official and qs.is_public and not qs.is_official_test_pool
    and (p_subject is null or qs.subject = p_subject);

  for i in 1 .. v_need loop
    v_r := random()::real;
    -- 乱数の位置から後ろを探し、見つからなければ先頭から乱数の位置までを探す（どちらも索引の範囲を読むだけ）
    select q.id into v_id
    from public.questions q
    where q.status = 'published' and q.pick_key >= v_r
      and q.set_id = any (v_sets)
      and q.input_type <> 'code' and q.prompt_hint is not null and q.kind <> 'explain'
      and q.id <> all (v_picked)
      and not exists (select 1 from public.user_question_stats st
                       where st.user_id = v_uid and st.question_id = q.id and st.srs_stage > 0)
    order by q.pick_key
    limit 1;
    if v_id is null then
      select q.id into v_id
      from public.questions q
      where q.status = 'published' and q.pick_key < v_r
        and q.set_id = any (v_sets)
        and q.input_type <> 'code' and q.prompt_hint is not null and q.kind <> 'explain'
        and q.id <> all (v_picked)
        and not exists (select 1 from public.user_question_stats st
                         where st.user_id = v_uid and st.question_id = q.id and st.srs_stage > 0)
      order by q.pick_key
      limit 1;
    end if;
    exit when v_id is null; -- 新しい問題が残っていない
    v_picked := v_picked || v_id;
    v_id := null;
  end loop;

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
           1000 + array_position(v_picked, q.id) as ord
    from public.questions q
    join public.question_sets qs on qs.id = q.set_id
    where q.id = any (v_picked)
  )
  select coalesce(jsonb_agg(to_jsonb(x) - 'ord' order by x.ord), '[]'::jsonb) into v_questions
  from (select * from due union all select * from fresh) x;

  return v_status || jsonb_build_object('questions', v_questions);
end;
$$;
revoke all on function public.get_today_review(public.subject_code) from public, anon;
grant execute on function public.get_today_review(public.subject_code) to authenticated;

-- -----------------------------------------------------------------------------
-- 3. 苦手練習の候補（公開中・評価テスト用でない・見える問題から、無作為に p_limit 問まで）
--    乱数の位置から pick_key 順に読み、足りなければ先頭から続きを読む。間違えた問題はアプリが別に足す
-- -----------------------------------------------------------------------------
create or replace function public.get_weakness_candidates(p_subject public.subject_code default null, p_limit integer default 400)
returns table (
  id uuid, display_text text, reading_kana text, prompt_hint text, explanation text,
  input_type public.input_type, difficulty smallint, unit text, kind public.question_kind, extra jsonb
)
language plpgsql
volatile
set search_path = ''
as $$
declare
  v_r     real := random()::real;
  v_limit integer := least(greatest(coalesce(p_limit, 400), 1), 1000);
  v_n     integer;
  v_sets  uuid[];
begin
  -- 候補の問題集（見えるもの・評価テスト用でない。教科を指定したらその教科）を先に決め、問題は pick_key の索引をたどる
  select coalesce(array_agg(qs.id), '{}') into v_sets
  from public.question_sets qs
  where not qs.is_official_test_pool
    and (p_subject is null or qs.subject = p_subject);
  return query
    select q.id, q.display_text, q.reading_kana, q.prompt_hint, q.explanation, q.input_type, q.difficulty, q.unit, q.kind, q.extra
    from public.questions q
    where q.status = 'published' and q.pick_key >= v_r
      and q.set_id = any (v_sets)
    order by q.pick_key
    limit v_limit;
  get diagnostics v_n = row_count;
  if v_n < v_limit then
    return query
      select q.id, q.display_text, q.reading_kana, q.prompt_hint, q.explanation, q.input_type, q.difficulty, q.unit, q.kind, q.extra
      from public.questions q
      where q.status = 'published' and q.pick_key < v_r
        and q.set_id = any (v_sets)
      order by q.pick_key
      limit v_limit - v_n;
  end if;
end;
$$;
revoke all on function public.get_weakness_candidates(public.subject_code, integer) from public, anon;
grant execute on function public.get_weakness_candidates(public.subject_code, integer) to authenticated;
