-- =============================================================================
-- Step 2-B: 出席番号＋ニックネームの名簿
--   1. class_members.attendance_no（クラスごとの出席番号。同じクラスで重複不可）
--   2. ログインIDの頭がクラスと同じ生徒は、ログインIDの末尾の番号を出席番号にする
--      （既存の生徒の埋め戻し・一括発行・あとから IDの頭 を設定したとき）
--   3. join_class: 参加するときに 1 回だけ出席番号を入れられる（あとから生徒は変更できない）
--   4. set_attendance_no: 担任だけが出席番号を変更できる
--   5. set_student_display_name: 担任（管理者）が生徒のニックネームを変更できる
--   6. get_class_overview / get_exam_results: 出席番号を返し、出席番号順に並べる
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. 列と重複の禁止
-- -----------------------------------------------------------------------------
alter table public.class_members
  add column attendance_no smallint check (attendance_no between 1 and 999);

-- 同じクラスで同じ番号は 1 人だけ（未設定 null は何人でもよい）
create unique index class_members_attendance_no_key
  on public.class_members (class_id, attendance_no);

-- 生徒は class_members を更新できない（出席番号は参加時の 1 回と、担任の変更だけ）。
-- 更新の権限・ポリシーは付けず、変更は下の set_attendance_no を通す。

-- -----------------------------------------------------------------------------
-- 2. ログインIDの末尾 → 出席番号
--    クラスの IDの頭 が「26-1a」なら、ログインID「26-1a-07」→ 7。
--    頭が違う・末尾が数字でない・1〜999 でないときは null。
-- -----------------------------------------------------------------------------
create or replace function public.attendance_no_from_login(p_prefix text, p_login_id text)
returns smallint
language sql
immutable
set search_path = ''
as $$
  select case
    when p_prefix is null or p_login_id is null then null
    when left(p_login_id, char_length(p_prefix) + 1) <> p_prefix || '-' then null
    when substr(p_login_id, char_length(p_prefix) + 2) !~ '^[0-9]{1,3}$' then null
    when substr(p_login_id, char_length(p_prefix) + 2)::integer between 1 and 999
      then substr(p_login_id, char_length(p_prefix) + 2)::smallint
    else null
  end;
$$;

-- クラスの出席番号が空いている生徒に、ログインIDから番号を入れる（使われている番号は飛ばす）
create or replace function public.fill_attendance_from_login(p_class_id uuid)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_count integer;
begin
  with cand as (
    select distinct on (x.n) m.user_id, x.n
    from public.class_members m
    join public.classes c on c.id = m.class_id
    join public.profiles p on p.id = m.user_id
    cross join lateral (select public.attendance_no_from_login(c.login_prefix, p.login_id) as n) x
    where m.class_id = p_class_id
      and m.attendance_no is null
      and x.n is not null
      and not exists (select 1 from public.class_members o
                       where o.class_id = p_class_id and o.attendance_no = x.n)
    order by x.n, m.joined_at
  )
  update public.class_members m
     set attendance_no = cand.n
    from cand
   where m.class_id = p_class_id and m.user_id = cand.user_id;
  get diagnostics v_count = row_count;
  return v_count;
end;
$$;

-- 参加（一括発行・参加コード）で番号が入っていなければ、ログインIDから入れる
create or replace function public.class_members_default_attendance()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_no smallint;
begin
  if new.attendance_no is null then
    select public.attendance_no_from_login(c.login_prefix, p.login_id) into v_no
      from public.classes c, public.profiles p
     where c.id = new.class_id and p.id = new.user_id;
    if v_no is not null and not exists (
      select 1 from public.class_members o where o.class_id = new.class_id and o.attendance_no = v_no
    ) then
      new.attendance_no := v_no;
    end if;
  end if;
  return new;
end;
$$;

create trigger class_members_default_attendance
  before insert on public.class_members
  for each row execute function public.class_members_default_attendance();

-- あとから IDの頭 を設定・変更したクラスでも、空いている生徒に番号を入れる
create or replace function public.classes_prefix_fill_attendance()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.login_prefix is not null and new.login_prefix is distinct from old.login_prefix then
    perform public.fill_attendance_from_login(new.id);
  end if;
  return new;
end;
$$;

create trigger classes_prefix_fill_attendance
  after update of login_prefix on public.classes
  for each row execute function public.classes_prefix_fill_attendance();

-- 既存の生徒の埋め戻し
do $$
declare
  r record;
begin
  for r in select id from public.classes where login_prefix is not null loop
    perform public.fill_attendance_from_login(r.id);
  end loop;
end;
$$;

-- -----------------------------------------------------------------------------
-- 3. 参加: 出席番号を 1 回だけ入れられる
--    すでに参加している場合は何も変えない（番号の書き換えはできない）。
--    番号を入れなかったときは、ログインIDから入れる（上のトリガー）。
-- -----------------------------------------------------------------------------
drop function public.join_class(text);
create or replace function public.join_class(p_join_code text, p_attendance_no integer default null)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid      uuid := (select auth.uid());
  v_class_id uuid;
  v_archived timestamptz;
begin
  if v_uid is null then
    raise exception 'not authenticated' using errcode = '42501';
  end if;
  select id, archived_at into v_class_id, v_archived from public.classes where join_code = upper(trim(p_join_code));
  if v_class_id is null then
    raise exception 'class not found' using errcode = 'P0002';
  end if;
  if v_archived is not null then
    raise exception 'class is archived' using errcode = 'P0001', hint = 'archived';
  end if;
  if exists (select 1 from public.class_members where class_id = v_class_id and user_id = v_uid) then
    return v_class_id;
  end if;
  if p_attendance_no is not null and p_attendance_no not between 1 and 999 then
    raise exception 'invalid attendance number' using errcode = '22023', hint = 'attendance_range';
  end if;
  if p_attendance_no is not null and exists (
    select 1 from public.class_members where class_id = v_class_id and attendance_no = p_attendance_no
  ) then
    raise exception 'attendance number taken' using errcode = '23505', hint = 'attendance_taken';
  end if;
  begin
    insert into public.class_members (class_id, user_id, attendance_no)
    values (v_class_id, v_uid, p_attendance_no::smallint)
    on conflict (class_id, user_id) do nothing;
  exception when unique_violation then
    raise exception 'attendance number taken' using errcode = '23505', hint = 'attendance_taken';
  end;
  return v_class_id;
end;
$$;

-- -----------------------------------------------------------------------------
-- 4. 担任: 出席番号の変更（null で未設定に戻す）
-- -----------------------------------------------------------------------------
create or replace function public.set_attendance_no(p_class_id uuid, p_user_id uuid, p_attendance_no integer)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_class_teacher(p_class_id) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  if p_attendance_no is not null and p_attendance_no not between 1 and 999 then
    raise exception 'invalid attendance number' using errcode = '22023', hint = 'attendance_range';
  end if;
  begin
    update public.class_members
       set attendance_no = p_attendance_no::smallint
     where class_id = p_class_id and user_id = p_user_id;
  exception when unique_violation then
    raise exception 'attendance number taken' using errcode = '23505', hint = 'attendance_taken';
  end;
  if not found then
    raise exception 'not a member' using errcode = 'P0002';
  end if;
end;
$$;

-- -----------------------------------------------------------------------------
-- 5. 担任（管理者）: 生徒のニックネームの変更（中身の確認はアプリ側でも行う）
-- -----------------------------------------------------------------------------
create or replace function public.set_student_display_name(p_user uuid, p_name text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_name text := trim(p_name);
begin
  if not public.can_manage_user(p_user) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  if v_name is null or char_length(v_name) not between 1 and 30 then
    raise exception 'invalid name' using errcode = '22023';
  end if;
  update public.profiles set display_name = v_name where id = p_user;
  return v_name;
end;
$$;

-- -----------------------------------------------------------------------------
-- 6. 概況・実施回の成績: 出席番号を返し、出席番号順に並べる（戻り値の列が変わるので作り直す）
-- -----------------------------------------------------------------------------
drop function public.get_class_overview(uuid);
create or replace function public.get_class_overview(p_class_id uuid)
returns table (
  user_id            uuid,
  attendance_no      smallint,
  display_name       text,
  login_id           text,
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
  select m.user_id, m.attendance_no, p.display_name, p.login_id, p.level, p.xp, p.streak_days, m.joined_at,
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
  order by m.attendance_no nulls last, p.login_id nulls last, p.display_name;
$$;

drop function public.get_exam_results(uuid);
create or replace function public.get_exam_results(p_exam_id uuid)
returns table (
  user_id          uuid,
  attendance_no    smallint,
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
  select pr.id, m.attendance_no, pr.login_id, pr.display_name,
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
  order by m.attendance_no nulls last, pr.login_id nulls last, pr.display_name;
end;
$$;

-- -----------------------------------------------------------------------------
-- 7. 権限
-- -----------------------------------------------------------------------------
revoke all on function public.attendance_no_from_login(text, text)           from public, anon, authenticated;
revoke all on function public.fill_attendance_from_login(uuid)               from public, anon, authenticated;
revoke all on function public.class_members_default_attendance()             from public, anon, authenticated;
revoke all on function public.classes_prefix_fill_attendance()               from public, anon, authenticated;
revoke all on function public.join_class(text, integer)                      from public, anon;
revoke all on function public.set_attendance_no(uuid, uuid, integer)         from public, anon;
revoke all on function public.set_student_display_name(uuid, text)           from public, anon;
revoke all on function public.get_class_overview(uuid)                       from public, anon;
revoke all on function public.get_exam_results(uuid)                         from public, anon;
grant execute on function public.join_class(text, integer)                   to authenticated;
grant execute on function public.set_attendance_no(uuid, uuid, integer)      to authenticated;
grant execute on function public.set_student_display_name(uuid, text)        to authenticated;
grant execute on function public.get_class_overview(uuid)                    to authenticated;
grant execute on function public.get_exam_results(uuid)                      to authenticated;
