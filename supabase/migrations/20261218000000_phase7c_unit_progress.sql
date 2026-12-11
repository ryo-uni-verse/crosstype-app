-- =============================================================================
-- CrossType Phase 7-C: 単元ごとの学習の進み具合（生徒の「教科 › 科目 › 単元」画面）
--   公開中の公式問題（評価テスト用プールを除く）を単元ごとに数え、本人の間隔反復の段階を集計する。
--   learning = 段階 1〜4、mastered = 段階 5（定着）、未学習 = total − learning − mastered
-- =============================================================================

create or replace function public.get_unit_progress(p_course_ids text[] default null)
returns table (course_id text, unit_id text, total bigint, learning bigint, mastered bigint, due_today bigint)
language plpgsql
stable
set search_path = ''
as $$
declare
  v_user uuid := (select auth.uid());
  v_today date := public.jst_today();
begin
  return query
  select q.course_id, q.unit_id,
         count(*),
         count(*) filter (where st.srs_stage between 1 and 4),
         count(*) filter (where st.srs_stage = 5),
         count(*) filter (where st.srs_stage > 0 and st.srs_due_on <= v_today)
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

-- 単元を選んで練習するときの読み込み（公開中の公式問題を単元で引く）
create index if not exists questions_unit_published_idx on public.questions (unit_id) where status = 'published';

-- -----------------------------------------------------------------------------
-- 練習する範囲（単元の組み合わせ）。学校の端末と家の端末で同じ範囲を続けられるよう DB に保存する。
--   name が null の行 = 前回の範囲（1 人 1 行）。name がある行 = 名前を付けて保存した範囲（1 人 10 件まで）
-- -----------------------------------------------------------------------------
create table public.practice_ranges (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references public.profiles (id) on delete cascade,
  name       text check (name is null or char_length(btrim(name)) between 1 and 30),
  unit_ids   text[] not null check (cardinality(unit_ids) between 1 and 60),
  used_at    timestamptz not null default now(),
  created_at timestamptz not null default now()
);
create unique index practice_ranges_last_idx on public.practice_ranges (user_id) where name is null;
create unique index practice_ranges_name_idx on public.practice_ranges (user_id, name) where name is not null;

alter table public.practice_ranges enable row level security;
create policy practice_ranges_select on public.practice_ranges for select to authenticated
  using (user_id = (select auth.uid()));
create policy practice_ranges_delete on public.practice_ranges for delete to authenticated
  using (user_id = (select auth.uid()));
grant select, delete on public.practice_ranges to authenticated;
-- 追加・更新は record_practice_range からだけ（単元 ID の検証と件数の上限をそこで行う）

-- 範囲を記録する。p_name が null なら「前回の範囲」を置き換え、名前があればその名前で保存（同名は上書き）。
create or replace function public.record_practice_range(p_unit_ids text[], p_name text default null)
returns uuid
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_user  uuid := (select auth.uid());
  v_ids   text[];
  v_name  text := nullif(btrim(coalesce(p_name, '')), '');
  v_id    uuid;
begin
  if v_user is null then
    raise exception 'ログインが必要です' using errcode = '42501';
  end if;
  -- 実在する有効な単元だけを、重複なく残す
  select array_agg(u.id order by u.id) into v_ids
    from public.units u
   where u.is_active and u.id = any (coalesce(p_unit_ids, '{}'));
  if v_ids is null or cardinality(v_ids) > 60 then
    raise exception '単元の指定が正しくありません' using errcode = '22023';
  end if;
  if v_name is not null and char_length(v_name) > 30 then
    raise exception '範囲の名前は 30 文字までです' using errcode = '22023';
  end if;

  if v_name is null then
    insert into public.practice_ranges (user_id, name, unit_ids) values (v_user, null, v_ids)
      on conflict (user_id) where name is null
      do update set unit_ids = excluded.unit_ids, used_at = now()
      returning id into v_id;
  else
    if not exists (select 1 from public.practice_ranges where user_id = v_user and name = v_name)
       and (select count(*) from public.practice_ranges where user_id = v_user and name is not null) >= 10 then
      raise exception '保存できる範囲は 10 件までです。使わない範囲を削除してください' using errcode = '22023';
    end if;
    insert into public.practice_ranges (user_id, name, unit_ids) values (v_user, v_name, v_ids)
      on conflict (user_id, name) where name is not null
      do update set unit_ids = excluded.unit_ids, used_at = now()
      returning id into v_id;
  end if;
  return v_id;
end;
$$;

revoke all on function public.record_practice_range(text[], text) from public, anon;
grant execute on function public.record_practice_range(text[], text) to authenticated;
