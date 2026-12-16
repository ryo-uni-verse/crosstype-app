-- =============================================================================
-- Step 2-A: クラスのアーカイブ
--
--  - classes.archived_at: 終了した年度のクラスを、担任のクラス一覧（タブ）から隠すための印。NULL = 使用中。
--    アーカイブしてもクラス・生徒・記録はそのまま（年度末の「生徒アカウントの一括削除」とは別）。
--  - アーカイブ中のクラスには参加コードで参加できない（参加コードの自動無効化）。戻すと再び参加できる。
--  - 担任は自分のクラスの archived_at を変更できる（RLS の classes_update で担任だけ）。
-- =============================================================================

alter table public.classes
  add column archived_at timestamptz;

grant update (archived_at) on public.classes to authenticated;

-- 参加コードでクラスに参加する: アーカイブ中のクラスは受け付けない
create or replace function public.join_class(p_join_code text)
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
  insert into public.class_members (class_id, user_id) values (v_class_id, v_uid)
  on conflict do nothing;
  return v_class_id;
end;
$$;
