-- =============================================================================
-- Step 2-C: 名簿のメンテナンス（生徒の移動）と参加コードの停止・再発行
--   1. classes.join_code_disabled_at（NULL = 受付中）。止めたコードでは参加できない
--   2. set_join_code_enabled: 担任が参加コードを停止・再開する
--   3. reissue_join_code: 担任が新しい参加コードに切り替える（古いコードは使えなくなる。受付も再開）
--   4. move_class_member: 担任が自分のクラス間で生徒を移動する（アーカイブ済みのクラスへは不可）
--      出席番号は移動先で空いていれば引き継ぎ、使われていれば新しい番号を受け取る
--   移動・外す・参加コードの操作の操作記録（audit_logs）はアプリ側で書く（ほかの操作と同じ）
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. 参加コードの停止
-- -----------------------------------------------------------------------------
alter table public.classes add column join_code_disabled_at timestamptz;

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
  v_disabled timestamptz;
begin
  if v_uid is null then
    raise exception 'not authenticated' using errcode = '42501';
  end if;
  select id, archived_at, join_code_disabled_at into v_class_id, v_archived, v_disabled
    from public.classes where join_code = upper(trim(p_join_code));
  if v_class_id is null then
    raise exception 'class not found' using errcode = 'P0002';
  end if;
  if v_archived is not null then
    raise exception 'class is archived' using errcode = 'P0001', hint = 'archived';
  end if;
  if v_disabled is not null then
    raise exception 'join code is disabled' using errcode = 'P0001', hint = 'code_disabled';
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
-- 2. 担任: 参加コードの停止・再開
-- -----------------------------------------------------------------------------
create or replace function public.set_join_code_enabled(p_class_id uuid, p_enabled boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_class_teacher(p_class_id) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  update public.classes
     set join_code_disabled_at = case when p_enabled then null else coalesce(join_code_disabled_at, now()) end
   where id = p_class_id;
end;
$$;

-- -----------------------------------------------------------------------------
-- 3. 担任: 参加コードの再発行（新しいコードに切り替え、受付を再開する）
-- -----------------------------------------------------------------------------
create or replace function public.reissue_join_code(p_class_id uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_code text;
begin
  if not public.is_class_teacher(p_class_id) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  loop
    v_code := upper(substr(md5(gen_random_uuid()::text), 1, 8));
    begin
      update public.classes
         set join_code = v_code, join_code_disabled_at = null
       where id = p_class_id;
      exit;
    exception when unique_violation then
      -- まれにほかのクラスのコードと重なったら作り直す
    end;
  end loop;
  return v_code;
end;
$$;

-- -----------------------------------------------------------------------------
-- 4. 担任: 生徒を自分のクラス間で移動する
--    p_attendance_no が NULL なら、移動前の出席番号を引き継ぐ（移動先で使われていれば hint = attendance_taken）。
--    元のクラスからは外れる（実施回の成績一覧からも外れる）。プレイ記録・受験記録はそのまま残る。
-- -----------------------------------------------------------------------------
create or replace function public.move_class_member(
  p_from_class_id uuid,
  p_to_class_id   uuid,
  p_user_id       uuid,
  p_attendance_no integer default null
)
returns smallint
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_old_no smallint;
  v_new_no smallint;
begin
  if p_from_class_id = p_to_class_id
     or not public.is_class_teacher(p_from_class_id)
     or not public.is_class_teacher(p_to_class_id) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  if exists (select 1 from public.classes where id = p_to_class_id and archived_at is not null) then
    raise exception 'class is archived' using errcode = 'P0001', hint = 'archived';
  end if;
  select attendance_no into v_old_no
    from public.class_members where class_id = p_from_class_id and user_id = p_user_id
    for update;
  if not found then
    raise exception 'not a member' using errcode = 'P0002';
  end if;
  if exists (select 1 from public.class_members where class_id = p_to_class_id and user_id = p_user_id) then
    raise exception 'already a member' using errcode = 'P0001', hint = 'already_member';
  end if;
  if p_attendance_no is not null and p_attendance_no not between 1 and 999 then
    raise exception 'invalid attendance number' using errcode = '22023', hint = 'attendance_range';
  end if;
  v_new_no := coalesce(p_attendance_no, v_old_no)::smallint;
  if v_new_no is not null and exists (
    select 1 from public.class_members where class_id = p_to_class_id and attendance_no = v_new_no
  ) then
    raise exception 'attendance number taken' using errcode = '23505', hint = 'attendance_taken', detail = v_new_no::text;
  end if;

  delete from public.class_members where class_id = p_from_class_id and user_id = p_user_id;
  begin
    insert into public.class_members (class_id, user_id, attendance_no)
    values (p_to_class_id, p_user_id, v_new_no)
    returning attendance_no into v_new_no;
  exception when unique_violation then
    raise exception 'attendance number taken' using errcode = '23505', hint = 'attendance_taken', detail = v_new_no::text;
  end;
  return v_new_no;
end;
$$;

-- -----------------------------------------------------------------------------
-- 5. 権限
-- -----------------------------------------------------------------------------
revoke all on function public.join_class(text, integer)                         from public, anon;
revoke all on function public.set_join_code_enabled(uuid, boolean)              from public, anon;
revoke all on function public.reissue_join_code(uuid)                           from public, anon;
revoke all on function public.move_class_member(uuid, uuid, uuid, integer)      from public, anon;
grant execute on function public.join_class(text, integer)                      to authenticated;
grant execute on function public.set_join_code_enabled(uuid, boolean)           to authenticated;
grant execute on function public.reissue_join_code(uuid)                        to authenticated;
grant execute on function public.move_class_member(uuid, uuid, uuid, integer)   to authenticated;
