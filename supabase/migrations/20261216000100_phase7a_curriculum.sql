-- =============================================================================
-- CrossType Phase 7-A（2/2）: 問題データの土台
--   1. 公式問題集の判定を question_sets.is_official にする
--      （これまでは created_by is null を公式としていたため、先生のアカウントを消すと
--        その先生の問題集が公式扱いになっていた）
--   2. 科目・単元のマスタ（courses / units）。学習指導要領の科目と、教科書の章（単元）・節（小単元）
--      英語は科目ではなく分野（語彙・熟語・文法・構文）で分ける。教科横断（語彙・説明テンプレート）も持つ
--   3. 問題に、変わらない key・科目・単元・形式・公開状態・作り手・出典・形式ごとの追加情報・確認者を持たせる
--      公開（published）の問題だけを生徒に出題・集計する
--   4. 出題・集計の関数を 1・3 に合わせて直す
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. 公式問題集
-- -----------------------------------------------------------------------------
alter table public.question_sets add column is_official boolean not null default false;
update public.question_sets set is_official = true where created_by is null;
create index question_sets_official_idx on public.question_sets (subject) where is_official;

-- 管理者が触れる問題集: 公式と、作成者のアカウントが消えた問題集
create or replace function public.can_edit_set(p_set uuid)
returns boolean
language sql stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.question_sets s
    where s.id = p_set
      and (s.created_by = (select auth.uid())
           or ((s.is_official or s.created_by is null) and public.is_admin()))
  );
$$;

drop policy question_sets_insert on public.question_sets;
create policy question_sets_insert on public.question_sets for insert to authenticated
  with check (
    ((created_by = (select auth.uid()) and not is_official)
      or (created_by is null and is_official and public.is_admin()))
    and (not is_official_test_pool or public.is_teacher())
  );
drop policy question_sets_update on public.question_sets;
create policy question_sets_update on public.question_sets for update to authenticated
  using (created_by = (select auth.uid()) or ((is_official or created_by is null) and public.is_admin()))
  with check (
    (created_by = (select auth.uid()) or ((is_official or created_by is null) and public.is_admin()))
    and (not is_official_test_pool or public.is_teacher())
  );
drop policy question_sets_delete on public.question_sets;
create policy question_sets_delete on public.question_sets for delete to authenticated
  using (created_by = (select auth.uid()) or ((is_official or created_by is null) and public.is_admin()));

-- -----------------------------------------------------------------------------
-- 2. 科目・単元のマスタ（データは supabase/seed/curriculum.json → seed.sql で入れる）
-- -----------------------------------------------------------------------------
create table public.courses (
  id         text primary key check (id ~ '^[a-z0-9][a-z0-9-]{0,39}$'),
  subject    public.subject_code not null,
  name       text not null unique check (char_length(name) between 1 and 30),
  sort_order integer not null default 0,
  is_active  boolean not null default true,
  created_at timestamptz not null default now()
);
create index courses_subject_idx on public.courses (subject, sort_order);

create table public.units (
  id         text primary key check (id ~ '^[a-z0-9][a-z0-9.-]{0,79}$'),
  course_id  text not null references public.courses (id) on delete cascade,
  parent_id  text references public.units (id) on delete cascade, -- 小単元のとき、属する単元
  name       text not null check (char_length(name) between 1 and 40),
  sort_order integer not null default 0,
  is_active  boolean not null default true,
  created_at timestamptz not null default now(),
  check (parent_id is null or parent_id <> id),
  unique (course_id, name) -- 「科目 > 単元」の表示から単元を一つに決められるように
);
create index units_course_idx on public.units (course_id, sort_order);
create index units_parent_idx on public.units (parent_id);

-- 小単元は同じ科目の単元の下にだけ置ける（2 段まで）
create or replace function public.units_check_parent()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.parent_id is not null and not exists (
    select 1 from public.units p
    where p.id = new.parent_id and p.course_id = new.course_id and p.parent_id is null
  ) then
    raise exception 'parent unit must be a top-level unit of the same course' using errcode = '23514';
  end if;
  return new;
end;
$$;
create trigger units_check_parent before insert or update on public.units
  for each row execute function public.units_check_parent();

alter table public.courses enable row level security;
alter table public.units   enable row level security;
create policy courses_select on public.courses for select to authenticated using (true);
create policy units_select   on public.units   for select to authenticated using (true);
revoke all on public.courses, public.units from anon, authenticated;
grant select on public.courses, public.units to authenticated;

-- -----------------------------------------------------------------------------
-- 3. 問題の追加情報
-- -----------------------------------------------------------------------------
alter table public.questions
  -- 公式問題の変わらない識別子（seed・CSV 取り込みで同じ問題を見分ける）
  add column key         text unique check (key ~ '^[a-z0-9][a-z0-9._#/-]{0,119}$'),
  add column course_id   text references public.courses (id) on delete set null,
  add column unit_id     text references public.units (id) on delete set null,
  add column kind        public.question_kind   not null default 'term',
  add column status      public.question_status not null default 'published',
  add column origin      public.question_origin not null default 'teacher',
  -- 出典（教科書・資料集など。著作物の本文は入れない）
  add column source      text check (char_length(source) between 1 and 200),
  -- 形式ごとの追加情報（説明文の型・キーワード・模範解答、並べ替えの語群など）
  add column extra       jsonb not null default '{}'::jsonb check (jsonb_typeof(extra) = 'object'),
  add column reviewed_by uuid references public.profiles (id) on delete set null,
  add column reviewed_at timestamptz;

create index questions_course_idx on public.questions (course_id) where course_id is not null;
create index questions_unit_idx   on public.questions (unit_id)   where unit_id is not null;
create index questions_status_idx on public.questions (set_id, status) where status <> 'published';

-- 化学式は外付けキーボードでそのまま打てるよう半角英数字と記号だけ（例: H2O, CO2, NH4+, SO4^2-）
alter table public.questions add constraint questions_formula_ascii check (
  kind <> 'formula' or display_text ~ '^[A-Za-z0-9()+\-^. ]{1,60}$'
);

-- 単元を指定したら、科目と単元の表示（「科目 > 単元」）を単元マスタから決める。
-- 単元の表示だけを書き換えた（問題集の編集画面など）ときは、同じ表示の単元を探して付け直し、
-- 見つからなければ単元マスタとのつながりを外す（科目はそのまま）
create or replace function public.questions_sync_unit()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'UPDATE' and new.unit_id is not distinct from old.unit_id
     and new.unit is distinct from old.unit then
    new.unit_id := null;
  end if;
  if new.unit_id is null and new.unit is not null then
    select u.id into new.unit_id
    from public.units u join public.courses c on c.id = u.course_id
    where c.name || ' > ' || u.name = new.unit;
  end if;
  if new.unit_id is not null then
    select u.course_id, left(c.name || ' > ' || u.name, 60)
      into new.course_id, new.unit
    from public.units u join public.courses c on c.id = u.course_id
    where u.id = new.unit_id;
  end if;
  return new;
end;
$$;
create trigger questions_sync_unit before insert or update of unit_id, unit on public.questions
  for each row execute function public.questions_sync_unit();

-- 公開されていない問題（下書き・確認待ち・停止）は、編集できる人にしか見えない
drop policy questions_select on public.questions;
create policy questions_select on public.questions for select to authenticated
  using (
    exists (select 1 from public.question_sets s where s.id = set_id)
    and (status = 'published' or public.can_edit_set(set_id))
  );

-- -----------------------------------------------------------------------------
-- 4. 出題・集計の関数
-- -----------------------------------------------------------------------------
create or replace function public.save_question_set(p_set_id uuid, p_questions jsonb)
 RETURNS integer
 LANGUAGE plpgsql
 SET search_path TO ''
AS $$
declare
  v_uid uuid := (select auth.uid());
  v_count integer;
begin
  if v_uid is null then
    raise exception 'not authenticated' using errcode = '42501';
  end if;
  if not exists (select 1 from public.question_sets s
                  where s.id = p_set_id
                    and (s.created_by = v_uid or ((s.is_official or s.created_by is null) and public.is_admin()))) then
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
    difficulty   smallint,
    unit         text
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
         coalesce((x.e ->> 'difficulty')::smallint, 2),
         left(nullif(btrim(x.e ->> 'unit'), ''), 60)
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
         unit         = i.unit,
         sort_order   = i.ord
    from pg_temp.incoming i
   where q.id = i.id and q.set_id = p_set_id;

  insert into public.questions (set_id, display_text, reading_kana, prompt_hint, explanation, input_type, difficulty, unit, sort_order)
  select p_set_id, i.display_text, case when i.input_type = 'romaji' then i.reading_kana end,
         i.prompt_hint, i.explanation, i.input_type, i.difficulty, i.unit, i.ord
  from pg_temp.incoming i
  where i.id is null
  order by i.ord;

  -- updated_at はトリガーが更新する（利用者は updated_at 列を直接更新できない）
  update public.question_sets set title = title where id = p_set_id;
  return v_count;
end;
$$;

create or replace function public.start_evaluation_test(p_subject public.subject_code DEFAULT NULL::public.subject_code, p_time_limit_sec integer DEFAULT 300, p_target_chars integer DEFAULT 2000)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $$
declare
  v_uid uuid := (select auth.uid());
  v_ids uuid[];
  v_attempt_id uuid;
begin
  if v_uid is null then
    raise exception 'not authenticated' using errcode = '42501';
  end if;
  if p_time_limit_sec not between 30 and 1800 or p_target_chars not between 50 and 20000 then
    raise exception 'invalid parameters' using errcode = '22023';
  end if;

  -- 受験し直し (リセマラ) は abandoned として残し、教員が確認できるようにする
  update public.evaluation_attempts
     set status = 'abandoned'
   where user_id = v_uid and status = 'in_progress';

  with pool as (
    select q.id, q.input_type, q.difficulty, q.target_length,
           row_number() over (partition by q.difficulty, q.input_type order by random()) as rn
    from public.questions q
    join public.question_sets s on s.id = q.set_id
    where s.is_official_test_pool
      and q.status = 'published'
      and (p_subject is null or s.subject = p_subject)
  ), ordered as (
    select id, target_length,
           row_number() over w as seq,
           sum(target_length) over (w rows between unbounded preceding and current row) as cum
    from pool
    window w as (order by rn, difficulty, input_type, id)
  )
  select array_agg(id order by seq) into v_ids
  from ordered
  where cum - target_length < p_target_chars;

  if v_ids is null or cardinality(v_ids) = 0 then
    raise exception 'no evaluation questions available' using errcode = 'P0002';
  end if;

  insert into public.evaluation_attempts (user_id, subject, question_ids, time_limit_sec)
  values (v_uid, p_subject, v_ids, p_time_limit_sec)
  returning id into v_attempt_id;

  return jsonb_build_object(
    'attempt_id', v_attempt_id,
    'time_limit_sec', p_time_limit_sec,
    'questions', (
      select jsonb_agg(jsonb_build_object(
               'id', q.id,
               'display_text', q.display_text,
               'reading_kana', q.reading_kana,
               'input_type', q.input_type,
               'difficulty', q.difficulty) order by t.ord)
      from unnest(v_ids) with ordinality as t(id, ord)
      join public.questions q on q.id = t.id
    )
  );
end;
$$;

create or replace function public.get_review_queue(p_subject public.subject_code DEFAULT NULL::public.subject_code, p_limit integer DEFAULT 20)
 RETURNS TABLE(id uuid, display_text text, reading_kana text, prompt_hint text, explanation text, input_type public.input_type, difficulty smallint, unit text, subject public.subject_code, srs_stage smallint, srs_due_on date, is_new boolean)
 LANGUAGE sql
 SET search_path TO ''
AS $$
  with params as (
    select least(greatest(coalesce(p_limit, 20), 1), 50) as lim, public.jst_today() as today
  ),
  due as (
    select q.id, q.display_text, q.reading_kana, q.prompt_hint, q.explanation, q.input_type, q.difficulty,
           q.unit, qs.subject, st.srs_stage, st.srs_due_on, false as is_new
    from public.user_question_stats st
    join public.questions q on q.id = st.question_id
    join public.question_sets qs on qs.id = q.set_id
    cross join params
    where st.user_id = (select auth.uid())
      and st.srs_stage > 0
      and st.srs_due_on <= params.today
      and not qs.is_official_test_pool
      and q.status = 'published'
      and (p_subject is null or qs.subject = p_subject)
    order by st.srs_due_on, st.srs_stage, st.last_played_at
    limit (select lim from params)
  ),
  fresh as (
    select q.id, q.display_text, q.reading_kana, q.prompt_hint, q.explanation, q.input_type, q.difficulty,
           q.unit, qs.subject, 0::smallint, null::date, true
    from public.questions q
    join public.question_sets qs on qs.id = q.set_id
    where qs.is_official and qs.is_public and not qs.is_official_test_pool
      and q.status = 'published'
      and q.input_type <> 'code' and q.prompt_hint is not null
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

create or replace function public.get_retention_summary(p_user_id uuid DEFAULT NULL::uuid)
 RETURNS TABLE(subject public.subject_code, total_questions bigint, stage_0 bigint, stage_1 bigint, stage_2 bigint, stage_3 bigint, stage_4 bigint, stage_5 bigint, due_today bigint)
 LANGUAGE sql
 STABLE
 SET search_path TO ''
AS $$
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
$$;

create or replace function public.get_class_retention(p_class_id uuid)
 RETURNS TABLE(subject public.subject_code, total_questions bigint, member_count bigint, mastered bigint, learning bigint, due_today bigint)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $$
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
  where qs.is_official and not qs.is_official_test_pool and q.status = 'published'
  group by qs.subject
  order by qs.subject;
end;
$$;
