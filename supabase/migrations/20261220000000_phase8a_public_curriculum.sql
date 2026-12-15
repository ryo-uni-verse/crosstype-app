-- =============================================================================
-- Phase 8-A-3: 体感速度（3）
--   1. 科目・単元マスタを未ログインでも読めるようにする（名前と並びだけ。サーバー側でキャッシュするため）
--   2. 単元ごとの進み具合の集計を「単元の問題数（全員共通・キャッシュ）」と「自分の記録」に分ける
--      （get_unit_progress は公開中の全問題を毎回数えていた。自分の記録だけなら、取り組んだ問題の数で済む）
-- =============================================================================

-- 1. 科目・単元: 有効なものの名前と並びだけを anon に見せる（作成日時は見せない）
grant select (id, subject, name, sort_order, is_active) on public.courses to anon;
grant select (id, course_id, parent_id, name, sort_order, is_active) on public.units to anon;
create policy courses_select_public on public.courses for select to anon using (is_active);
create policy units_select_public on public.units for select to anon using (is_active);

-- 2-a. 単元ごとの公開中の公式問題の数（全員共通。アプリはサーバーにキャッシュして使う）
create function public.get_unit_question_totals(p_course_ids text[] default null)
returns table (course_id text, unit_id text, total bigint, explain bigint)
language sql
stable
set search_path = ''
as $$
  select q.course_id, q.unit_id,
         count(*) filter (where q.kind <> 'explain'),
         count(*) filter (where q.kind = 'explain')
  from public.questions q
  join public.question_sets s on s.id = q.set_id
  where s.is_official and not s.is_official_test_pool
    and q.status = 'published'
    and q.unit_id is not null
    and (p_course_ids is null or q.course_id = any (p_course_ids))
  group by q.course_id, q.unit_id;
$$;
revoke all on function public.get_unit_question_totals(text[]) from public, anon;
grant execute on function public.get_unit_question_totals(text[]) to authenticated, service_role;

-- 2-b. 自分の進み具合（取り組んだ問題だけを数える。数え方は get_unit_progress と同じ）
create function public.get_my_unit_stats(p_course_ids text[] default null)
returns table (course_id text, unit_id text, learning bigint, mastered bigint, due_today bigint)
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
         count(*) filter (where st.srs_stage between 1 and 4),
         count(*) filter (where st.srs_stage = 5),
         count(*) filter (where st.srs_due_on <= v_today)
  from public.user_question_stats st
  join public.questions q on q.id = st.question_id
  join public.question_sets s on s.id = q.set_id
  where st.user_id = v_user
    and st.srs_stage > 0
    and q.kind <> 'explain'
    and s.is_official and not s.is_official_test_pool
    and q.status = 'published'
    and q.unit_id is not null
    and (p_course_ids is null or q.course_id = any (p_course_ids))
  group by q.course_id, q.unit_id;
end;
$$;
revoke all on function public.get_my_unit_stats(text[]) from public, anon;
grant execute on function public.get_my_unit_stats(text[]) to authenticated;
