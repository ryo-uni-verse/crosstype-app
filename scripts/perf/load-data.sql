-- 性能試験用のデータ（生徒 1,000 人・教員 10 人・クラス 30・プレイ 10 万件など）を作る。
-- ローカル / 検証用の DB 専用。本番では絶対に実行しないこと。
-- 実行: psql "$DB_URL" -v ON_ERROR_STOP=1 -f scripts/perf/load-data.sql
-- 同じ DB に 2 回実行すると、もう 1 セット増える（消すときは scripts/perf/drop-data.sql）。
\set students 1000
\set teachers 10
\set plays 100000

begin;
-- トリガー（プロフィール作成・評価テストの保護）と外部キーの確認を止めて一括で入れる
set local session_replication_role = replica;
set local synchronous_commit = off;
select setseed(0.42);

create temp table perf_users on commit drop as
select gen_random_uuid() as id, g as n, case when g <= :teachers then 'teacher' else 'student' end as role
from generate_series(1, :students + :teachers) g;

insert into auth.users (id, instance_id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at)
select id, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
       format('perf-%s-%s@perf.invalid', role, n), '', now(), '{}'::jsonb, '{}'::jsonb, now(), now()
from perf_users;

insert into public.profiles (id, display_name, role, xp, level, streak_days, login_id)
select id, format('性能%s %s', case role when 'teacher' then '教員' else '生徒' end, n), role::public.user_role,
       (random() * 20000)::int, 1 + (random() * 20)::int, (random() * 30)::int,
       case when role = 'student' then format('perf-%s-%s', to_char(now(), 'YYMMDDHH24MISS'), n) end
from perf_users;

-- 教員 1 人につき 3 クラス、1 クラス約 33 人
create temp table perf_classes on commit drop as
select gen_random_uuid() as id, t.id as teacher_id, row_number() over () as k
from perf_users t cross join generate_series(1, 3)
where t.role = 'teacher';

insert into public.classes (id, name, teacher_id)
select id, format('性能 %s 組', k), teacher_id from perf_classes;

insert into public.class_members (class_id, user_id)
select c.id, s.id
from perf_users s
join perf_classes c on c.k = 1 + (s.n % 30)
where s.role = 'student';

-- プレイ 10 万件（直近 180 日。5% は評価テスト）
insert into public.play_sessions (
  user_id, mode, format, subject, duration_sec, correct_keys, miss_count, max_combo, questions_answered,
  first_try_correct, no_miss_questions, score, time_series_wpm, wpm, accuracy, effective_wpm, xp_gained,
  is_evaluation_test, eval_rank, created_at, cleared, ranking_status)
select s.id, m.mode, case when random() < 0.4 then 'quiz' else 'learning' end::public.play_format, sub.subject,
       60, x.keys, x.miss, (x.keys / 4), 10, 6, 7, x.keys * 10,
       '[40, 45, 50, 52, 55, 53]'::jsonb, x.wpm, x.acc, round(x.wpm * x.acc / 100, 2), 20,
       m.mode = 'evaluation', case when m.mode = 'evaluation' then (array['S','A','B','C','D'])[1 + (random() * 4)::int]::public.eval_rank end,
       now() - random() * interval '180 days', random() < 0.7,
       -- 0.3% は「要確認」（ランキングの確認画面の試験用）
       case when m.mode <> 'evaluation' and random() < 0.003 then 'flagged' else 'ok' end
from generate_series(1, :plays) g
cross join lateral (select id from perf_users where role = 'student' and n = :teachers + 1 + (g % :students)) s
cross join lateral (
  select (array['score_attack','precision','rpg_battle','endless','weakness','review'])[1 + (random() * 5)::int]::public.play_mode as mode
  where random() >= 0.05 or g < 0
  union all
  select 'evaluation'::public.play_mode
  limit 1
) m
cross join lateral (select (array['japanese','math','english','science','social','info'])[1 + (random() * 5)::int]::public.subject_code as subject) sub
cross join lateral (
  select w as wpm, a as acc, (w * 5)::int as keys, greatest(0, (w * 5 * (100 - a) / 100))::int as miss
  from (select round((20 + random() * 120 + g * 0)::numeric, 2) as w, round((85 + random() * 15)::numeric, 2) as a) v
) x;

-- キー別の統計（1 人 45 キー）
insert into public.user_key_stats (user_id, key_char, hit_count, miss_count, latency_samples, total_latency_ms)
select s.id, k, (100 + random() * 3000)::int, (random() * 200)::int, 500, (500 * (120 + random() * 200))::int
from perf_users s
cross join unnest(string_to_array('a,b,c,d,e,f,g,h,i,j,k,l,m,n,o,p,q,r,s,t,u,v,w,x,y,z,0,1,2,3,4,5,6,7,8,9,-,.,comma,space,enter,tab,shift,(,)', ',')) k
where s.role = 'student';

-- 用語ごとの記録と間隔反復（1 人約 150 語）
insert into public.user_question_stats (user_id, question_id, attempts, miss_count, wrong_attempts, quiz_attempts, quiz_first_try,
                                        last_played_at, srs_stage, srs_due_on, srs_reviewed_on)
select s.id, q.id, 1 + (random() * 10)::int, (random() * 5)::int, (random() * 3)::int, (random() * 5)::int, (random() * 3)::int,
       now() - random() * interval '60 days', st.stage,
       public.jst_today() + ((random() * 40)::int - 10), public.jst_today() - (random() * 30)::int
from perf_users s
join public.questions q on abs(hashtext(s.id::text || q.id::text)) % 100 < 21
cross join lateral (select (1 + random() * 4)::smallint as stage) st
where s.role = 'student';

commit;
analyze;

select (select count(*) from public.profiles) as profiles, (select count(*) from public.play_sessions) as play_sessions,
       (select count(*) from public.user_key_stats) as key_stats, (select count(*) from public.user_question_stats) as question_stats,
       (select count(*) from public.class_members) as class_members;
