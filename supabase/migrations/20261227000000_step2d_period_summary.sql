-- =============================================================================
-- Step 2-D: 期間を指定した集計＋CSV
--   1. user_question_stats.graduated_at（卒業 = 段階 5 になった日時）
--      既存の卒業済みは最後に段階を更新した日（srs_reviewed_on）の 0 時（日本時間）で埋め戻す
--   2. get_class_period_summary: 1 クラス分の生徒ごとの集計を 1 回の呼び出しで返す（担任だけ）
--      期間は日本時間の開始日〜終了日（両端を含む）
--        ① 合計打鍵数        … 20 打鍵以上のプレイの正しい打鍵数の合計（ホームの「日々の積み重ね」と同じ数え方）
--        ② 学習日数          … 20 打鍵以上のプレイがあった日の数（同上）
--        ③ 新しく卒業した問題 … graduated_at が期間内の問題数
--        ④ 評価テスト        … 実施回（評定用）で提出した受験のうち、実効 WPM が最高のもの（WPM・正確率・回の名前・提出日時も）
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. 卒業日時
-- -----------------------------------------------------------------------------
alter table public.user_question_stats add column graduated_at timestamptz;

-- 段階 5 になったときに記録する（復習で段階が下がっても、最後に卒業した日時は残す。もう一度卒業したら更新）
create or replace function public.user_question_stats_graduated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.srs_stage = 5 and (tg_op = 'INSERT' or old.srs_stage is distinct from 5) then
    new.graduated_at := now();
  end if;
  return new;
end;
$$;

create trigger user_question_stats_graduated_at
  before insert or update of srs_stage on public.user_question_stats
  for each row execute function public.user_question_stats_graduated_at();

-- 既存の卒業済みの埋め戻し（最後に段階を更新した日 = 卒業した日）
update public.user_question_stats
   set graduated_at = (srs_reviewed_on::timestamp at time zone 'Asia/Tokyo')
 where srs_stage = 5 and graduated_at is null and srs_reviewed_on is not null;

create index user_question_stats_graduated_idx
  on public.user_question_stats (user_id, graduated_at) where graduated_at is not null;

-- 受験記録を生徒ごとに引く索引（実施回の受験だけ）
create index if not exists evaluation_attempts_user_exam_idx
  on public.evaluation_attempts (user_id, submitted_at) where exam_id is not null;

-- -----------------------------------------------------------------------------
-- 2. 期間の集計（担任だけ。出席番号順、未設定は最後）
-- -----------------------------------------------------------------------------
create or replace function public.get_class_period_summary(p_class_id uuid, p_from date, p_to date)
returns table (
  user_id             uuid,
  attendance_no       smallint,
  display_name        text,
  login_id            text,
  total_keys          bigint,
  study_days          integer,
  graduated_count     integer,
  exam_effective_wpm  numeric,
  exam_wpm            numeric,
  exam_accuracy       numeric,
  exam_title          text,
  exam_submitted_at   timestamptz
)
language plpgsql
stable
security definer
set search_path = ''
as $$
#variable_conflict use_column
declare
  v_from timestamptz;
  v_to   timestamptz;
begin
  if not public.is_class_teacher(p_class_id) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  if p_from is null or p_to is null or p_to < p_from or p_to - p_from > 366 then
    raise exception 'invalid period' using errcode = '22023', hint = 'period';
  end if;
  v_from := p_from::timestamp at time zone 'Asia/Tokyo';
  v_to   := (p_to + 1)::timestamp at time zone 'Asia/Tokyo';

  return query
  select m.user_id, m.attendance_no, p.display_name, p.login_id,
         coalesce(pl.keys, 0)::bigint,
         coalesce(pl.days, 0)::integer,
         coalesce(gr.n, 0)::integer,
         ex.effective_wpm, ex.wpm, ex.accuracy, ex.title, ex.submitted_at
  from public.class_members m
  join public.profiles p on p.id = m.user_id
  left join lateral (
    select sum(s.correct_keys) as keys,
           count(distinct (s.created_at at time zone 'Asia/Tokyo')::date) as days
    from public.play_sessions s
    where s.user_id = m.user_id
      and s.created_at >= v_from and s.created_at < v_to
      and s.correct_keys >= 20
  ) pl on true
  left join lateral (
    select count(*) as n
    from public.user_question_stats q
    where q.user_id = m.user_id
      and q.graduated_at >= v_from and q.graduated_at < v_to
  ) gr on true
  left join lateral (
    select s.effective_wpm, s.wpm, s.accuracy, e.title, a.submitted_at
    from public.evaluation_attempts a
    join public.evaluation_exams e on e.id = a.exam_id
    join public.play_sessions s on s.id = a.play_session_id
    where a.user_id = m.user_id
      and a.exam_id is not null
      and a.status = 'submitted'
      and a.submitted_at >= v_from and a.submitted_at < v_to
    order by s.effective_wpm desc nulls last, a.submitted_at
    limit 1
  ) ex on true
  where m.class_id = p_class_id
  order by m.attendance_no nulls last, p.login_id nulls last, p.display_name;
end;
$$;

revoke all on function public.user_question_stats_graduated_at()            from public, anon, authenticated;
revoke all on function public.get_class_period_summary(uuid, date, date)    from public, anon;
grant execute on function public.get_class_period_summary(uuid, date, date) to authenticated;
