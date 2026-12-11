-- =============================================================================
-- CrossType Phase 7-D: 出題の形式（年代・化学式・並べ替え・穴埋め・説明文）
--   説明文（explain）は模範解答を見て写して打つ形式（案 1）。思い出して答えるものではないため、
--   間隔反復の段階・復習日・定着率には数えない（apply_srs・今日の復習・定着の集計から外す）。
--   今日の復習の出題に、形式と追加情報（kind / extra）を返す。
-- =============================================================================

CREATE OR REPLACE FUNCTION public.apply_srs(p_user uuid, p_format play_format, p_stats jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
    -- 説明文は模範解答を写して打つ形式なので、記憶の定着（段階・復習日）には数えない
    where q.kind <> 'explain'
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
$function$;

CREATE OR REPLACE FUNCTION public.get_retention_summary(p_user_id uuid DEFAULT NULL::uuid)
 RETURNS TABLE(subject subject_code, total_questions bigint, stage_0 bigint, stage_1 bigint, stage_2 bigint, stage_3 bigint, stage_4 bigint, stage_5 bigint, due_today bigint)
 LANGUAGE sql
 STABLE
 SET search_path TO ''
AS $function$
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
      and q.status = 'published'
      and q.kind <> 'explain'
      and ((qs.is_official and qs.is_public) or st.srs_stage > 0)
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
$function$;

CREATE OR REPLACE FUNCTION public.get_class_retention(p_class_id uuid)
 RETURNS TABLE(subject subject_code, total_questions bigint, member_count bigint, mastered bigint, learning bigint, due_today bigint)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
    where qs.is_official and qs.is_public and not qs.is_official_test_pool
      and q.status = 'published'
      and q.kind <> 'explain'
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
$function$;

drop function if exists public.get_review_queue(public.subject_code, integer);
create function public.get_review_queue(p_subject public.subject_code default null, p_limit integer default 20)
returns table (id uuid, display_text text, reading_kana text, prompt_hint text, explanation text, input_type public.input_type,
               difficulty smallint, unit text, kind public.question_kind, extra jsonb, subject public.subject_code,
               srs_stage smallint, srs_due_on date, is_new boolean)
language sql
set search_path = ''
as $$
  with params as (
    select least(greatest(coalesce(p_limit, 20), 1), 50) as lim, public.jst_today() as today
  ),
  due as (
    select q.id, q.display_text, q.reading_kana, q.prompt_hint, q.explanation, q.input_type, q.difficulty,
           q.unit, q.kind, q.extra, qs.subject, st.srs_stage, st.srs_due_on, false as is_new
    from public.user_question_stats st
    join public.questions q on q.id = st.question_id
    join public.question_sets qs on qs.id = q.set_id
    cross join params
    where st.user_id = (select auth.uid())
      and st.srs_stage > 0
      and st.srs_due_on <= params.today
      and not qs.is_official_test_pool
      and q.status = 'published'
      and q.kind <> 'explain'
      and (p_subject is null or qs.subject = p_subject)
    order by st.srs_due_on, st.srs_stage, st.last_played_at
    limit (select lim from params)
  ),
  fresh as (
    select q.id, q.display_text, q.reading_kana, q.prompt_hint, q.explanation, q.input_type, q.difficulty,
           q.unit, q.kind, q.extra, qs.subject, 0::smallint, null::date, true
    from public.questions q
    join public.question_sets qs on qs.id = q.set_id
    where qs.is_official and qs.is_public and not qs.is_official_test_pool
      and q.status = 'published'
      and q.input_type <> 'code' and q.prompt_hint is not null and q.kind <> 'explain'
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
revoke all on function public.get_review_queue(public.subject_code, integer) from public, anon;
grant execute on function public.get_review_queue(public.subject_code, integer) to authenticated;

-- 単元の進み具合: 説明文は定着の対象外なので別に数える（total・learning・mastered・due_today は説明文を除く）
drop function if exists public.get_unit_progress(text[]);
create function public.get_unit_progress(p_course_ids text[] default null)
returns table (course_id text, unit_id text, total bigint, learning bigint, mastered bigint, due_today bigint, explain bigint)
language plpgsql
stable
set search_path = ''
as $$
declare
  v_user  uuid := (select auth.uid());
  v_today date := public.jst_today();
begin
  return query
  select q.course_id, q.unit_id,
         count(*) filter (where q.kind <> 'explain'),
         count(*) filter (where q.kind <> 'explain' and st.srs_stage between 1 and 4),
         count(*) filter (where q.kind <> 'explain' and st.srs_stage = 5),
         count(*) filter (where q.kind <> 'explain' and st.srs_stage > 0 and st.srs_due_on <= v_today),
         count(*) filter (where q.kind = 'explain')
  from public.questions q
  join public.question_sets s on s.id = q.set_id
  left join public.user_question_stats st on st.question_id = q.id and st.user_id = v_user
  where s.is_official and not s.is_official_test_pool
    and q.status = 'published'
    and q.unit_id is not null
    and (p_course_ids is null or q.course_id = any (p_course_ids))
  group by q.course_id, q.unit_id;
end;
$$;
revoke all on function public.get_unit_progress(text[]) from public, anon;
grant execute on function public.get_unit_progress(text[]) to authenticated;
