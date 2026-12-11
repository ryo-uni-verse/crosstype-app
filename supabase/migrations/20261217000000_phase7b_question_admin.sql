-- =============================================================================
-- CrossType Phase 7-B: 公式問題の管理
--   1. 教科担当（subject_editors）: 管理者が教員ごとに担当教科を決める
--   2. 教科担当が見られる範囲: 担当教科の公式問題は、下書き・確認待ち・停止も見られる
--      （書き換えは下の関数だけ。公開中の問題を確認なしに直接書き換えることはできない）
--   3. 確認（review_questions）: 公開・差し戻し・停止
--   4. CSV 取り込み（import_official_questions）: 科目ごとの公式問題集に追加・変更。変更した問題は確認待ちに戻す
--   5. 網羅状況（get_question_coverage）: 科目・単元ごとの状態別の問題数
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. 教科担当
-- -----------------------------------------------------------------------------
create table public.subject_editors (
  user_id     uuid not null references public.profiles (id) on delete cascade,
  subject     public.subject_code not null,
  assigned_by uuid references public.profiles (id) on delete set null,
  assigned_at timestamptz not null default now(),
  primary key (user_id, subject)
);
alter table public.subject_editors enable row level security;
-- 教員は誰がどの教科の担当かを見られる（確認の依頼先が分かるように）
create policy subject_editors_select on public.subject_editors for select to authenticated
  using (user_id = (select auth.uid()) or public.is_teacher());
revoke all on public.subject_editors from anon, authenticated;
grant select on public.subject_editors to authenticated;

-- 担当教科の公式問題を管理できるか（管理者はすべての教科）。教員でなくなった人の担当は無効
create or replace function public.is_subject_editor(p_subject public.subject_code)
returns boolean
language sql stable
security definer
set search_path = ''
as $$
  select public.is_admin() or exists (
    select 1 from public.subject_editors e
    join public.profiles p on p.id = e.user_id
    where e.user_id = (select auth.uid()) and e.subject = p_subject and p.role in ('teacher', 'admin')
  );
$$;

create or replace function public.can_review_set(p_set uuid)
returns boolean
language sql stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.question_sets s
    where s.id = p_set and s.is_official and public.is_subject_editor(s.subject)
  );
$$;

create or replace function public.admin_set_subject_editors(p_user uuid, p_subjects public.subject_code[])
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_label text;
begin
  if not public.is_admin() then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  if not exists (select 1 from public.profiles where id = p_user and role in ('teacher', 'admin')) then
    raise exception 'only teachers can be subject editors' using errcode = '22023';
  end if;
  delete from public.subject_editors
   where user_id = p_user and not (subject = any (coalesce(p_subjects, '{}')));
  insert into public.subject_editors (user_id, subject, assigned_by)
  select p_user, s, v_uid from unnest(coalesce(p_subjects, '{}')) as s
  on conflict do nothing;

  select display_name into v_label from public.profiles where id = v_uid;
  insert into public.audit_logs (actor_id, actor_label, action, target_count, detail)
  values (v_uid, coalesce(v_label, '管理者'), 'subject_editor_set', 1,
          jsonb_build_object('user_id', p_user, 'subjects', to_jsonb(coalesce(p_subjects, '{}'))));
end;
$$;

-- -----------------------------------------------------------------------------
-- 2. 科目ごとの公式問題集・確認の記録・見える範囲
-- -----------------------------------------------------------------------------
-- CSV で取り込んだ問題は、科目ごとの公式問題集（course_id を持つ）に入る
alter table public.question_sets add column course_id text references public.courses (id) on delete set null;
create unique index question_sets_course_official_idx on public.question_sets (course_id)
  where is_official and not is_official_test_pool and course_id is not null;

-- 差し戻しの理由（作った人へのメモ）
alter table public.questions add column review_note text check (char_length(review_note) between 1 and 500);

create index questions_review_idx on public.questions (status, reviewed_by) where status = 'review' or reviewed_by is null;

drop policy questions_select on public.questions;
create policy questions_select on public.questions for select to authenticated
  using (
    exists (select 1 from public.question_sets s where s.id = set_id)
    and (status = 'published' or public.can_edit_set(set_id) or public.can_review_set(set_id))
  );

-- -----------------------------------------------------------------------------
-- 3. 確認: publish 公開（確認済みにする）/ reject 差し戻し（下書きに戻す。理由が必要）/ suspend 停止
-- -----------------------------------------------------------------------------
create or replace function public.review_questions(p_ids uuid[], p_action text, p_note text default null)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_note text := nullif(btrim(coalesce(p_note, '')), '');
  v_count integer;
  v_label text;
begin
  if v_uid is null then
    raise exception 'not authenticated' using errcode = '42501';
  end if;
  if p_action not in ('publish', 'reject', 'suspend') then
    raise exception 'invalid action' using errcode = '22023';
  end if;
  if p_action = 'reject' and v_note is null then
    raise exception 'a note is required to send back' using errcode = '22023';
  end if;
  if p_ids is null or cardinality(p_ids) = 0 or cardinality(p_ids) > 500 then
    raise exception 'invalid ids' using errcode = '22023';
  end if;
  -- すべて担当教科の公式問題であること（1 問でも違えば何もしない）
  if exists (
    select 1 from unnest(p_ids) as t(id)
    left join public.questions q on q.id = t.id
    left join public.question_sets s on s.id = q.set_id
    where q.id is null or not s.is_official or not public.is_subject_editor(s.subject)
  ) then
    raise exception 'forbidden' using errcode = '42501';
  end if;

  update public.questions q
     set status      = case p_action when 'publish' then 'published'::public.question_status
                                     when 'reject'  then 'draft'::public.question_status
                                     else 'suspended'::public.question_status end,
         reviewed_by = case when p_action = 'publish' then v_uid else q.reviewed_by end,
         reviewed_at = case when p_action = 'publish' then now() else q.reviewed_at end,
         review_note = case when p_action = 'reject' then left(v_note, 500) when p_action = 'publish' then null else q.review_note end,
         updated_at  = now()
   where q.id = any (p_ids);
  get diagnostics v_count = row_count;

  select display_name into v_label from public.profiles where id = v_uid;
  insert into public.audit_logs (actor_id, actor_label, action, target_count, detail)
  values (v_uid, coalesce(v_label, '教員'), 'question_' || p_action, v_count, jsonb_build_object('note', v_note));
  return v_count;
end;
$$;

-- -----------------------------------------------------------------------------
-- 4. CSV 取り込み
--   p_rows: [{ key, unit_id, kind, display_text, reading_kana, prompt_hint, explanation, input_type, difficulty,
--              origin, source, extra }]（アプリ側で検証・正規化済みのもの。ここでも権限と整合性は確かめる）
--   - key が無い問題は科目の公式問題集に追加（確認待ち）
--   - key がある問題は内容が違えば更新して確認待ちに戻す（同じなら何もしない）
--   - p_suspend_missing: CSV に無い、この科目の公式問題を停止にする
-- -----------------------------------------------------------------------------
create or replace function public.import_official_questions(p_course_id text, p_rows jsonb, p_suspend_missing boolean default false)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_course public.courses;
  v_set uuid;
  v_added integer := 0;
  v_updated integer := 0;
  v_suspended integer := 0;
  v_label text;
begin
  if v_uid is null then
    raise exception 'not authenticated' using errcode = '42501';
  end if;
  select * into v_course from public.courses where id = p_course_id;
  if not found then
    raise exception 'course not found' using errcode = 'P0002';
  end if;
  if not public.is_subject_editor(v_course.subject) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  if p_rows is null or jsonb_typeof(p_rows) <> 'array' or jsonb_array_length(p_rows) > 2000 then
    raise exception 'invalid rows' using errcode = '22023';
  end if;

  create temporary table if not exists pg_temp.import_rows (
    ord integer, key text, unit_id text, kind public.question_kind, display_text text, reading_kana text,
    prompt_hint text, explanation text, input_type public.input_type, difficulty smallint,
    origin public.question_origin, source text, extra jsonb
  ) on commit drop;
  truncate pg_temp.import_rows;
  insert into pg_temp.import_rows
  select x.n::integer, x.e ->> 'key', x.e ->> 'unit_id', (x.e ->> 'kind')::public.question_kind,
         x.e ->> 'display_text', nullif(x.e ->> 'reading_kana', ''), nullif(x.e ->> 'prompt_hint', ''),
         nullif(x.e ->> 'explanation', ''), (x.e ->> 'input_type')::public.input_type,
         (x.e ->> 'difficulty')::smallint, coalesce((x.e ->> 'origin')::public.question_origin, 'teacher'),
         nullif(x.e ->> 'source', ''), coalesce(x.e -> 'extra', '{}'::jsonb)
  from jsonb_array_elements(p_rows) with ordinality as x(e, n);

  if exists (select 1 from pg_temp.import_rows where key is null or display_text is null or input_type is null or kind is null) then
    raise exception 'key, display_text, input_type and kind are required' using errcode = '22023';
  end if;
  if exists (select key from pg_temp.import_rows group by key having count(*) > 1) then
    raise exception 'duplicate keys' using errcode = '22023';
  end if;
  if exists (select 1 from pg_temp.import_rows where origin = 'legacy') then
    raise exception 'origin legacy cannot be imported' using errcode = '22023';
  end if;
  -- 単元はこの科目のものだけ
  if exists (select 1 from pg_temp.import_rows r
              where r.unit_id is null
                 or not exists (select 1 from public.units u where u.id = r.unit_id and u.course_id = p_course_id)) then
    raise exception 'unit does not belong to the course' using errcode = '22023';
  end if;
  -- 既存の key は、同じ教科の公式問題のものだけ（先生個人の問題集の問題は書き換えない）
  if exists (select 1 from pg_temp.import_rows r
              join public.questions q on q.key = r.key
              join public.question_sets s on s.id = q.set_id
              where not s.is_official or s.is_official_test_pool or s.subject <> v_course.subject) then
    raise exception 'key is used by another question set' using errcode = '23505';
  end if;

  -- 科目の公式問題集（無ければ作る）
  select id into v_set from public.question_sets
   where course_id = p_course_id and is_official and not is_official_test_pool;
  if v_set is null then
    insert into public.question_sets (subject, title, description, is_public, is_official_test_pool, is_official, created_by, course_id)
    values (v_course.subject, v_course.name, v_course.name || 'の問題（教科担当の先生が確認したもの）', true, false, true, null, p_course_id)
    returning id into v_set;
  end if;

  -- 変更: 内容が違う問題だけ更新し、確認待ちに戻す
  with changed as (
    update public.questions q
       set display_text = r.display_text,
           reading_kana = case when r.input_type = 'romaji' then r.reading_kana end,
           prompt_hint  = r.prompt_hint,
           explanation  = r.explanation,
           input_type   = r.input_type,
           difficulty   = r.difficulty,
           unit_id      = r.unit_id,
           kind         = r.kind,
           source       = r.source,
           extra        = r.extra,
           status       = case when q.status = 'suspended' then q.status else 'review'::public.question_status end,
           reviewed_by  = null,
           reviewed_at  = null,
           updated_at   = now()
      from pg_temp.import_rows r
     where q.key = r.key
       and (q.display_text, coalesce(q.reading_kana, ''), coalesce(q.prompt_hint, ''), coalesce(q.explanation, ''),
            q.input_type, q.difficulty, coalesce(q.unit_id, ''), q.kind, coalesce(q.source, ''), q.extra)
           is distinct from
           (r.display_text, case when r.input_type = 'romaji' then coalesce(r.reading_kana, '') else '' end,
            coalesce(r.prompt_hint, ''), coalesce(r.explanation, ''),
            r.input_type, r.difficulty, r.unit_id, r.kind, coalesce(r.source, ''), r.extra)
    returning 1
  )
  select count(*) into v_updated from changed;

  -- 追加: 確認待ちで入る
  with added as (
    insert into public.questions (key, set_id, display_text, reading_kana, prompt_hint, explanation, input_type,
                                  difficulty, unit_id, kind, status, origin, source, extra, sort_order)
    select r.key, v_set, r.display_text, case when r.input_type = 'romaji' then r.reading_kana end,
           r.prompt_hint, r.explanation, r.input_type, r.difficulty, r.unit_id, r.kind, 'review', r.origin,
           r.source, r.extra,
           coalesce((select max(q.sort_order) from public.questions q where q.set_id = v_set), -1) + r.ord
    from pg_temp.import_rows r
    where not exists (select 1 from public.questions q where q.key = r.key)
    order by r.ord
    returning 1
  )
  select count(*) into v_added from added;

  if p_suspend_missing then
    with gone as (
      update public.questions q
         set status = 'suspended', updated_at = now()
        from public.question_sets s
       where s.id = q.set_id and s.is_official and not s.is_official_test_pool
         and q.course_id = p_course_id and q.status <> 'suspended'
         and (q.key is null or not exists (select 1 from pg_temp.import_rows r where r.key = q.key))
      returning 1
    )
    select count(*) into v_suspended from gone;
  end if;

  update public.question_sets set title = title where id = v_set;

  select display_name into v_label from public.profiles where id = v_uid;
  insert into public.audit_logs (actor_id, actor_label, action, target_count, detail)
  values (v_uid, coalesce(v_label, '教員'), 'question_import', v_added + v_updated + v_suspended,
          jsonb_build_object('course', p_course_id, 'added', v_added, 'updated', v_updated, 'suspended', v_suspended));

  return jsonb_build_object('added', v_added, 'updated', v_updated, 'suspended', v_suspended, 'set_id', v_set);
end;
$$;

-- -----------------------------------------------------------------------------
-- 5. 網羅状況（公式問題。評価テスト用プールは除く）
-- -----------------------------------------------------------------------------
create or replace function public.get_question_coverage()
returns table (course_id text, unit_id text, draft bigint, review bigint, published bigint,
               published_unreviewed bigint, suspended bigint)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.is_teacher() then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  return query
  select q.course_id, q.unit_id,
         count(*) filter (where q.status = 'draft'),
         count(*) filter (where q.status = 'review'),
         count(*) filter (where q.status = 'published'),
         count(*) filter (where q.status = 'published' and q.reviewed_by is null),
         count(*) filter (where q.status = 'suspended')
  from public.questions q
  join public.question_sets s on s.id = q.set_id
  where s.is_official and not s.is_official_test_pool
  group by q.course_id, q.unit_id;
end;
$$;

revoke all on function public.is_subject_editor(public.subject_code)                    from public, anon;
revoke all on function public.can_review_set(uuid)                                       from public, anon;
revoke all on function public.admin_set_subject_editors(uuid, public.subject_code[])     from public, anon;
revoke all on function public.review_questions(uuid[], text, text)                       from public, anon;
revoke all on function public.import_official_questions(text, jsonb, boolean)            from public, anon;
revoke all on function public.get_question_coverage()                                    from public, anon;
grant execute on function public.is_subject_editor(public.subject_code)                  to authenticated;
grant execute on function public.can_review_set(uuid)                                    to authenticated;
grant execute on function public.admin_set_subject_editors(uuid, public.subject_code[])  to authenticated;
grant execute on function public.review_questions(uuid[], text, text)                    to authenticated;
grant execute on function public.import_official_questions(text, jsonb, boolean)         to authenticated;
grant execute on function public.get_question_coverage()                                 to authenticated;
