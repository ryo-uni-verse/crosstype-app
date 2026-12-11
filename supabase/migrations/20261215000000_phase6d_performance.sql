-- Phase 6-D: 性能の改善（生徒 1,000 人・プレイ 10 万件で主な画面の DB 処理を 0.3 秒以内にする）
-- 計測方法と結果は docs/PERFORMANCE.md（scripts/perf/）。
--
-- 1. RLS: 「担任している生徒か」を行ごとに関数で調べていた（is_teacher_of(user_id)）。
--    検索条件を索引で先に絞れない呼び出し方（関数の引数経由など）では全行で関数が実行され、2 秒以上かかっていた。
--    担任している生徒・クラスの ID を 1 回だけ求める集合（my_student_ids / my_class_ids）との IN に変える。
-- 2. get_daily_progress / get_subject_mastery: 引数を plpgsql の変数に入れてから検索し、利用者 ID の索引を使えるようにする。
-- 3. get_leaderboard: 全プレイを並べ替えていた自己ベストの抽出を、利用者ごとに索引で 1 件ずつ取る形に変える。

-- ---------------------------------------------------------------------------
-- 1. RLS 用の集合関数
-- ---------------------------------------------------------------------------
create or replace function public.my_student_ids()
returns setof uuid
language sql
stable
security definer
set search_path = ''
as $$
  select m.user_id
  from public.class_members m
  join public.classes c on c.id = m.class_id
  where c.teacher_id = (select auth.uid());
$$;

create or replace function public.my_class_ids()
returns setof uuid
language sql
stable
security definer
set search_path = ''
as $$
  select c.id from public.classes c where c.teacher_id = (select auth.uid());
$$;

revoke all on function public.my_student_ids() from public, anon;
revoke all on function public.my_class_ids() from public, anon;
grant execute on function public.my_student_ids() to authenticated, service_role;
grant execute on function public.my_class_ids() to authenticated, service_role;

-- 意味は変えない（本人 / 担任 / 管理者）。is_admin() など引数のない関数も (select ...) で 1 回だけ評価させる
drop policy if exists play_sessions_select on public.play_sessions;
create policy play_sessions_select on public.play_sessions for select to authenticated
  using (user_id = (select auth.uid()) or user_id in (select public.my_student_ids()));

drop policy if exists user_question_stats_select on public.user_question_stats;
create policy user_question_stats_select on public.user_question_stats for select to authenticated
  using (user_id = (select auth.uid()) or user_id in (select public.my_student_ids()));

drop policy if exists user_key_stats_select on public.user_key_stats;
create policy user_key_stats_select on public.user_key_stats for select to authenticated
  using (user_id = (select auth.uid()) or user_id in (select public.my_student_ids()));

drop policy if exists user_achievements_select on public.user_achievements;
create policy user_achievements_select on public.user_achievements for select to authenticated
  using (user_id = (select auth.uid()) or user_id in (select public.my_student_ids()));

drop policy if exists evaluation_attempts_select on public.evaluation_attempts;
create policy evaluation_attempts_select on public.evaluation_attempts for select to authenticated
  using (user_id = (select auth.uid()) or user_id in (select public.my_student_ids()));

drop policy if exists profiles_select on public.profiles;
create policy profiles_select on public.profiles for select to authenticated
  using (id = (select auth.uid()) or id in (select public.my_student_ids()) or (select public.is_admin()));

drop policy if exists class_members_select on public.class_members;
create policy class_members_select on public.class_members for select to authenticated
  using (user_id = (select auth.uid()) or class_id in (select public.my_class_ids()) or (select public.is_admin()));

-- ---------------------------------------------------------------------------
-- 2. ダッシュボードの集計
-- ---------------------------------------------------------------------------
create or replace function public.get_daily_progress(p_user_id uuid default null, p_days integer default 180)
returns table (day date, plays bigint, correct_keys bigint, misses bigint, duration_sec numeric, best_effective_wpm numeric)
language plpgsql
stable
set search_path = ''
as $$
declare
  v_user uuid := coalesce(p_user_id, (select auth.uid()));
  v_since timestamptz := now() - make_interval(days => least(greatest(p_days, 1), 730));
begin
  return query
  select (s.created_at at time zone 'Asia/Tokyo')::date,
         count(*),
         sum(s.correct_keys)::bigint,
         sum(s.miss_count)::bigint,
         sum(s.duration_sec),
         max(s.effective_wpm) filter (where s.correct_keys >= 50)
  from public.play_sessions s
  where s.user_id = v_user
    and s.correct_keys >= 20
    and s.created_at >= v_since
  group by 1
  order by 1;
end;
$$;

create or replace function public.get_subject_mastery(p_user_id uuid default null)
returns table (subject public.subject_code, total_questions bigint, practiced_questions bigint, attempts bigint, wrong_attempts bigint)
language plpgsql
stable
set search_path = ''
as $$
declare
  v_user uuid := coalesce(p_user_id, (select auth.uid()));
begin
  return query
  select qs.subject,
         count(q.id),
         count(st.question_id),
         coalesce(sum(st.attempts), 0)::bigint,
         coalesce(sum(st.wrong_attempts), 0)::bigint
  from public.question_sets qs
  join public.questions q on q.set_id = qs.id
  left join (
    select x.question_id, x.attempts, x.wrong_attempts
    from public.user_question_stats x
    where x.user_id = v_user
  ) st on st.question_id = q.id
  where qs.created_by is null and not qs.is_official_test_pool
  group by qs.subject
  order by qs.subject;
end;
$$;

-- ---------------------------------------------------------------------------
-- 3. ランキング
-- ---------------------------------------------------------------------------
-- 利用者ごとの自己ベストを索引だけで取り出す（ランキングに載る条件の部分索引）
create index if not exists play_sessions_best_idx on public.play_sessions (user_id, effective_wpm desc, created_at)
  include (mode, subject, wpm, accuracy)
  where not is_evaluation_test and ranking_status = 'ok' and correct_keys >= 50;

create or replace function public.get_leaderboard(
  p_mode     public.play_mode    default null,
  p_subject  public.subject_code default null,
  p_period   text                default 'all',
  p_limit    integer             default 50,
  p_class_id uuid                default null
)
returns table (rank bigint, is_me boolean, display_name text, level integer, current_title text,
               effective_wpm numeric, wpm numeric, accuracy numeric, mode public.play_mode,
               achieved_at timestamptz, session_id uuid, can_review boolean)
language sql
stable
security definer
set search_path = ''
as $$
  with best as (
    -- 掲載する利用者ごとに、条件に合う最高の記録を 1 件（play_sessions_best_idx を利用者 ID で引く）
    select b.*
    from public.profiles pr
    cross join lateral (
      select s.id, s.user_id, s.effective_wpm, s.wpm, s.accuracy, s.mode, s.created_at
      from public.play_sessions s
      where s.user_id = pr.id
        and not s.is_evaluation_test
        and s.ranking_status = 'ok'
        and s.correct_keys >= 50
        and (p_mode is null or s.mode = p_mode)
        and (p_subject is null or s.subject = p_subject)
        and (p_period <> 'weekly'
             or s.created_at >= (date_trunc('week', now() at time zone 'Asia/Tokyo') at time zone 'Asia/Tokyo'))
      order by s.effective_wpm desc, s.created_at asc
      limit 1
    ) b
    where pr.show_in_ranking
      and (p_class_id is null
           or exists (select 1 from public.class_members m where m.class_id = p_class_id and m.user_id = pr.id))
  ), ranked as (
    select rank() over (order by b.effective_wpm desc, b.created_at asc) as rnk, b.*
    from best b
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
