-- =============================================================================
-- Phase 6-A (2/2): アカウント（ログインID）・管理者・退会・操作記録
--
--   * 生徒は教員が発行する「ログインID + パスワード」でログインする。
--     Supabase Auth には実在しないドメインの内部アドレス（<ID>@students.invalid）で登録し、
--     メールは一度も送らない。発行時の情報は auth.users.raw_app_meta_data
--     （サービスロールだけが書ける）に入れ、トリガーで profiles / class_members に反映する。
--   * 管理者（admin）: 全ユーザーの閲覧・ロール変更・公式問題集の編集。
--   * アカウントの作成・削除・パスワードの再発行は Supabase Auth の管理 API（サーバー専用の
--     秘密鍵）で行う。権限の確認は下の can_manage_user() などで DB に問い合わせる。
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. 列
-- -----------------------------------------------------------------------------
alter table public.profiles
  add column login_id text unique
    check (login_id ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(login_id) between 3 and 32);

alter table public.classes
  add column login_prefix text unique
    check (login_prefix ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(login_prefix) between 1 and 20);

-- -----------------------------------------------------------------------------
-- 2. ヘルパー
-- -----------------------------------------------------------------------------
create or replace function public.is_admin()
returns boolean
language sql stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = (select auth.uid()) and role = 'admin'
  );
$$;

-- 教員の権限は管理者も持つ（クラス作成・評価テストプールなど）
create or replace function public.is_teacher()
returns boolean
language sql stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = (select auth.uid()) and role in ('teacher', 'admin')
  );
$$;

-- 呼び出し元が対象ユーザーのアカウントを管理（パスワード再発行・削除）してよいか
--   管理者: 自分以外の全員 / 教員: 自分のクラスの生徒
create or replace function public.can_manage_user(p_user uuid)
returns boolean
language sql stable
security definer
set search_path = ''
as $$
  select p_user is distinct from (select auth.uid())
     and exists (select 1 from public.profiles t where t.id = p_user)
     and (
       public.is_admin()
       or (public.is_teacher_of(p_user)
           and exists (select 1 from public.profiles t where t.id = p_user and t.role = 'student'))
     );
$$;

-- -----------------------------------------------------------------------------
-- 3. 発行されたアカウント: ログインID・クラスを反映する
--    Supabase Auth の管理 API は、ユーザーを作成したあとで app_metadata を UPDATE で書き込む。
--    そのため INSERT と UPDATE の両方で、まだ反映していなければ反映する（何度呼ばれても同じ結果）。
-- -----------------------------------------------------------------------------
create or replace function public.apply_issued_account()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_login_id text := lower(nullif(new.raw_app_meta_data ->> 'login_id', ''));
  v_class_id uuid;
begin
  -- 反映済み（パスワード変更などで app_metadata が更新された場合）は何もしない。
  -- 教員がクラスから外した生徒を、発行時のクラスに戻さないため
  if v_login_id is null
     or not exists (select 1 from public.profiles where id = new.id and login_id is null) then
    return new;
  end if;
  begin
    v_class_id := nullif(new.raw_app_meta_data ->> 'issued_class_id', '')::uuid;
  exception when invalid_text_representation then
    v_class_id := null;
  end;

  update public.profiles
     set login_id = v_login_id,
         -- 内部アドレスから作られた仮の表示名は、ランキングに出ても ID が分からない名前にする
         display_name = 'プレイヤー' || lpad((floor(random() * 10000))::int::text, 4, '0')
   where id = new.id;

  if v_class_id is not null and exists (select 1 from public.classes where id = v_class_id) then
    insert into public.class_members (class_id, user_id) values (v_class_id, new.id)
    on conflict do nothing;
  end if;
  return new;
end;
$$;

-- profiles を作る on_auth_user_created（初期スキーマ）の後に動くよう、名前を z_ で始める
create trigger z_on_auth_user_issued
  after insert or update of raw_app_meta_data on auth.users
  for each row execute function public.apply_issued_account();

-- -----------------------------------------------------------------------------
-- 4. 操作記録（作成・削除・パスワード再発行・ロール変更）
--    書き込みはサーバー（サービスロール）だけ。閲覧は管理者だけ。
-- -----------------------------------------------------------------------------
create table public.audit_logs (
  id           bigint generated always as identity primary key,
  actor_id     uuid,                      -- 操作した人（削除されても記録は残すので FK にしない）
  actor_label  text not null,
  action       text not null check (action ~ '^[a-z_]{3,40}$'),
  target_count integer not null default 1 check (target_count >= 0),
  detail       jsonb not null default '{}'::jsonb,
  created_at   timestamptz not null default now()
);
create index audit_logs_created_at_idx on public.audit_logs (created_at desc);
alter table public.audit_logs enable row level security;
create policy audit_logs_select on public.audit_logs for select to authenticated
  using (public.is_admin());
revoke all on public.audit_logs from anon, authenticated;
grant select on public.audit_logs to authenticated;

-- -----------------------------------------------------------------------------
-- 5. RLS: 管理者
-- -----------------------------------------------------------------------------
drop policy profiles_select on public.profiles;
create policy profiles_select on public.profiles for select to authenticated
  using (id = (select auth.uid()) or public.is_teacher_of(id) or public.is_admin());

drop policy classes_select on public.classes;
create policy classes_select on public.classes for select to authenticated
  using (teacher_id = (select auth.uid()) or public.is_class_member(id) or public.is_admin());
drop policy class_members_select on public.class_members;
create policy class_members_select on public.class_members for select to authenticated
  using (user_id = (select auth.uid()) or public.is_class_teacher(class_id) or public.is_admin());

-- 公式問題集（created_by is null）は管理者が編集できる
drop policy question_sets_select on public.question_sets;
create policy question_sets_select on public.question_sets for select to authenticated
  using (
    is_public
    or created_by = (select auth.uid())
    or (is_official_test_pool and public.is_teacher())
    or public.is_admin()
  );
drop policy question_sets_insert on public.question_sets;
create policy question_sets_insert on public.question_sets for insert to authenticated
  with check (
    (created_by = (select auth.uid()) or (created_by is null and public.is_admin()))
    and (not is_official_test_pool or public.is_teacher())
  );
drop policy question_sets_update on public.question_sets;
create policy question_sets_update on public.question_sets for update to authenticated
  using (created_by = (select auth.uid()) or (created_by is null and public.is_admin()))
  with check (
    (created_by = (select auth.uid()) or (created_by is null and public.is_admin()))
    and (not is_official_test_pool or public.is_teacher())
  );
drop policy question_sets_delete on public.question_sets;
create policy question_sets_delete on public.question_sets for delete to authenticated
  using (created_by = (select auth.uid()) or (created_by is null and public.is_admin()));

create or replace function public.can_edit_set(p_set uuid)
returns boolean
language sql stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.question_sets s
    where s.id = p_set
      and (s.created_by = (select auth.uid()) or (s.created_by is null and public.is_admin()))
  );
$$;

drop policy questions_insert on public.questions;
drop policy questions_update on public.questions;
drop policy questions_delete on public.questions;
create policy questions_insert on public.questions for insert to authenticated
  with check (public.can_edit_set(set_id));
create policy questions_update on public.questions for update to authenticated
  using (public.can_edit_set(set_id)) with check (public.can_edit_set(set_id));
create policy questions_delete on public.questions for delete to authenticated
  using (public.can_edit_set(set_id));

-- 教員はクラスのログインIDの頭（login_prefix）を設定できる
grant update (name, login_prefix) on public.classes to authenticated;

create or replace function public.save_question_set(p_set_id uuid, p_questions jsonb)
returns integer
language plpgsql
volatile
security invoker
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_count integer;
begin
  if v_uid is null then
    raise exception 'not authenticated' using errcode = '42501';
  end if;
  if not exists (select 1 from public.question_sets s
                  where s.id = p_set_id
                    and (s.created_by = v_uid or (s.created_by is null and public.is_admin()))) then
    raise exception 'question set not found' using errcode = 'P0002';
  end if;
  if p_questions is null or jsonb_typeof(p_questions) <> 'array' then
    raise exception 'invalid questions' using errcode = '22023';
  end if;
  v_count := jsonb_array_length(p_questions);
  if v_count > 500 then
    raise exception 'too many questions' using errcode = '22023';
  end if;

  create temporary table if not exists pg_temp.incoming (
    ord          integer,
    id           uuid,
    display_text text,
    reading_kana text,
    prompt_hint  text,
    explanation  text,
    input_type   public.input_type,
    difficulty   smallint
  ) on commit drop;
  truncate pg_temp.incoming;

  insert into pg_temp.incoming
  select x.n::integer - 1,
         -- 他の問題集の ID は使わない（この問題集の問題だけを更新対象にする）
         (select q.id from public.questions q
           where q.set_id = p_set_id
             and q.id::text = lower(x.e ->> 'id')),
         nullif(btrim(x.e ->> 'display_text'), ''),
         nullif(btrim(x.e ->> 'reading_kana'), ''),
         nullif(btrim(x.e ->> 'prompt_hint'), ''),
         nullif(btrim(x.e ->> 'explanation'), ''),
         (x.e ->> 'input_type')::public.input_type,
         coalesce((x.e ->> 'difficulty')::smallint, 2)
  from jsonb_array_elements(p_questions) with ordinality as x(e, n);

  if exists (select 1 from pg_temp.incoming where display_text is null or input_type is null) then
    raise exception 'display_text and input_type are required' using errcode = '22023';
  end if;
  -- 同じ ID を 2 回使ったら 2 回目以降は新しい問題として扱う
  update pg_temp.incoming i set id = null
   where i.id is not null
     and exists (select 1 from pg_temp.incoming j where j.id = i.id and j.ord < i.ord);

  delete from public.questions q
   where q.set_id = p_set_id
     and not exists (select 1 from pg_temp.incoming i where i.id = q.id);

  update public.questions q
     set display_text = i.display_text,
         reading_kana = case when i.input_type = 'romaji' then i.reading_kana end,
         prompt_hint  = i.prompt_hint,
         explanation  = i.explanation,
         input_type   = i.input_type,
         difficulty   = i.difficulty,
         sort_order   = i.ord
    from pg_temp.incoming i
   where q.id = i.id and q.set_id = p_set_id;

  insert into public.questions (set_id, display_text, reading_kana, prompt_hint, explanation, input_type, difficulty, sort_order)
  select p_set_id, i.display_text, case when i.input_type = 'romaji' then i.reading_kana end,
         i.prompt_hint, i.explanation, i.input_type, i.difficulty, i.ord
  from pg_temp.incoming i
  where i.id is null
  order by i.ord;

  -- updated_at はトリガーが更新する（利用者は updated_at 列を直接更新できない）
  update public.question_sets set title = title where id = p_set_id;
  return v_count;
end;
$$;

-- -----------------------------------------------------------------------------
-- 6. 管理用 RPC
-- -----------------------------------------------------------------------------

-- 管理者: ユーザー一覧（生徒の内部アドレスは返さない）
create or replace function public.admin_list_users(
  p_query  text    default null,
  p_role   public.user_role default null,
  p_limit  integer default 50,
  p_offset integer default 0
)
returns table (
  user_id         uuid,
  display_name    text,
  role            public.user_role,
  login_id        text,
  email           text,
  created_at      timestamptz,
  last_sign_in_at timestamptz,
  class_names     text[],
  total_count     bigint
)
language plpgsql stable
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  return query
  with filtered as (
    select p.id, p.display_name, p.role, p.login_id,
           case when p.login_id is null then u.email::text end as email,
           p.created_at, u.last_sign_in_at
    from public.profiles p
    join auth.users u on u.id = p.id
    where (p_role is null or p.role = p_role)
      and (p_query is null or btrim(p_query) = ''
           or p.display_name ilike '%' || btrim(p_query) || '%'
           or p.login_id ilike '%' || btrim(p_query) || '%'
           or (p.login_id is null and u.email ilike '%' || btrim(p_query) || '%'))
  )
  select f.id, f.display_name, f.role, f.login_id, f.email, f.created_at, f.last_sign_in_at,
         coalesce((select array_agg(c.name order by c.name)
                     from public.class_members m join public.classes c on c.id = m.class_id
                    where m.user_id = f.id), '{}'::text[])
         || coalesce((select array_agg(c.name || '（担任）' order by c.name)
                        from public.classes c where c.teacher_id = f.id), '{}'::text[]),
         count(*) over ()
  from filtered f
  order by f.role desc, f.login_id nulls first, f.created_at desc
  limit least(greatest(coalesce(p_limit, 50), 1), 200)
  offset greatest(coalesce(p_offset, 0), 0);
end;
$$;

-- 管理者: ロールの変更（自分自身・ログインIDで発行した生徒アカウントは変えられない）
create or replace function public.admin_set_role(p_user uuid, p_role public.user_role)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  if p_user = (select auth.uid()) then
    raise exception 'cannot change own role' using errcode = '22023';
  end if;
  if p_role <> 'student' and exists (select 1 from public.profiles where id = p_user and login_id is not null) then
    raise exception 'issued student accounts cannot be promoted' using errcode = '22023';
  end if;
  update public.profiles set role = p_role where id = p_user;
  if not found then
    raise exception 'user not found' using errcode = 'P0002';
  end if;
end;
$$;

-- 教員・管理者: 不適切なニックネームを初期化する
create or replace function public.reset_display_name(p_user uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_name text := 'プレイヤー' || lpad((floor(random() * 10000))::int::text, 4, '0');
begin
  if not public.can_manage_user(p_user) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  update public.profiles set display_name = v_name where id = p_user;
  return v_name;
end;
$$;

-- 教員: クラスの一括削除の計画。
--   このクラスにしか所属していない生徒 → アカウントごと削除
--   ほかの先生のクラスにも所属している生徒 → このクラスから外すだけ
create or replace function public.class_deletion_plan(p_class_id uuid)
returns table (user_id uuid, display_name text, login_id text, delete_account boolean)
language plpgsql stable
security definer
set search_path = ''
as $$
begin
  if not (public.is_class_teacher(p_class_id) or public.is_admin()) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  return query
  select p.id, p.display_name, p.login_id,
         p.role = 'student'
         and not exists (select 1 from public.class_members o
                          where o.user_id = p.id and o.class_id <> p_class_id)
  from public.class_members m
  join public.profiles p on p.id = m.user_id
  where m.class_id = p_class_id
  order by p.login_id nulls last, p.display_name;
end;
$$;

-- クラスの概況にログインIDを加える（戻り値の列が変わるので作り直す）
drop function public.get_class_overview(uuid);
create or replace function public.get_class_overview(p_class_id uuid)
returns table (
  user_id            uuid,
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
  select m.user_id, p.display_name, p.login_id, p.level, p.xp, p.streak_days, m.joined_at,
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
  order by p.login_id nulls last, p.display_name;
$$;

-- -----------------------------------------------------------------------------
-- 7. 権限
-- -----------------------------------------------------------------------------
revoke all on function public.is_admin()                         from public, anon;
revoke all on function public.can_manage_user(uuid)              from public, anon;
revoke all on function public.can_edit_set(uuid)                 from public, anon;
revoke all on function public.admin_list_users(text, public.user_role, integer, integer) from public, anon;
revoke all on function public.admin_set_role(uuid, public.user_role) from public, anon;
revoke all on function public.reset_display_name(uuid)           from public, anon;
revoke all on function public.class_deletion_plan(uuid)          from public, anon;
revoke all on function public.get_class_overview(uuid)           from public, anon;
grant execute on function public.get_class_overview(uuid)        to authenticated;
grant execute on function public.is_admin()                      to authenticated;
grant execute on function public.can_manage_user(uuid)           to authenticated;
grant execute on function public.can_edit_set(uuid)              to authenticated;
grant execute on function public.admin_list_users(text, public.user_role, integer, integer) to authenticated;
grant execute on function public.admin_set_role(uuid, public.user_role) to authenticated;
grant execute on function public.reset_display_name(uuid)        to authenticated;
grant execute on function public.class_deletion_plan(uuid)       to authenticated;
