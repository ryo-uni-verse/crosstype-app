-- =============================================================================
-- Phase 8-B-2: 段階的フェードアウト（学習形式）＋ 1 文字ずつめくるヒント
--
-- 学習形式（丁寧・エンドレス・苦手克服・今日の復習。計測モード・RPG バトル・評価テストは対象外）で、
-- 問題ごとの記憶の段階に合わせて答えを隠す: 段階 0 = 全部見せる／1〜2 = 頭文字＋伏せ字／3 以上 = お題・解説だけ。
-- Enter・「ヒント」ボタンで 1 文字ずつめくれる。1 文字でもめくれば「ヒントあり」（段階据え置き・翌日もう一度）。
-- 「思い出して打った」かどうかはサーバーが保存されている段階から判断し、ブラウザの申告（fade）より有利には扱わない。
--   お題だけ（2）     → クイズと同じ規則（復習日にヒントなし・ミスなし 2 回連続で卒業）
--   頭文字（1）       → ミス = 段階 1・ヒント = 据え置き翌日・めくらずミスなし = 復習日なら 1 段階上げる（卒業の連続には数えない）
--   全部見せる（0）   → これまでの学習形式（初めての問題だけ段階 1）
-- コード・ヒントのない問題・説明文（もともと見て打つ問題）は対象外。
-- =============================================================================

-- 1. 自分の記憶の段階を、問題の並びに合わせた文字列（1 問 1 文字 "0"〜"5"）で返す（最大 2,000 問）
create function public.get_my_srs_stages(p_ids uuid[])
returns text
language sql
stable
set search_path = ''
as $$
  select coalesce(string_agg(coalesce(st.srs_stage, 0)::text, '' order by x.n), '')
  from unnest(p_ids[1:2000]) with ordinality as x(id, n)
  left join public.user_question_stats st
    on st.user_id = (select auth.uid()) and st.question_id = x.id;
$$;
revoke all on function public.get_my_srs_stages(uuid[]) from public, anon;
grant execute on function public.get_my_srs_stages(uuid[]) to authenticated;

-- 2. 間隔反復の更新にモードを渡す（フェードアウトの対象のモードか判断するため）
drop function public.apply_srs(uuid, public.play_format, jsonb);

create function public.apply_srs(p_user uuid, p_mode public.play_mode, p_format public.play_format, p_stats jsonb)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_today  date := public.jst_today();
  v_out    jsonb := '[]'::jsonb;
  r        record;
  v_cur    public.user_question_stats%rowtype;
  v_stage  smallint;
  v_due    date;
  v_streak smallint;
  v_review boolean;
  v_fade   integer;
  v_fade_ok boolean := p_format = 'learning' and p_mode in ('precision', 'endless', 'weakness', 'review');
begin
  for r in
    select q.id,
           -- クイズとして出題された問題か（コードとヒントのない問題はクイズ形式でも表示打ち）
           (p_format = 'quiz' and q.input_type <> 'code' and q.prompt_hint is not null) as is_quiz,
           bool_or(coalesce((e ->> 'misses')::integer, 0) > 0
                   or not coalesce((e ->> 'completed')::boolean, true)) as missed,
           bool_or(coalesce((e ->> 'hint_level')::integer, 0) > 0) as hinted,
           -- 学習形式で隠して出したとブラウザが申告した度合い（0〜2）。同じ問題が何度も出たら低い方
           min(least(greatest(coalesce((e ->> 'fade')::integer, 0), 0), 2)) as claimed_fade,
           (q.input_type <> 'code' and q.prompt_hint is not null) as fadeable
    from jsonb_array_elements(coalesce(p_stats, '[]'::jsonb)) as e
    join public.questions q
      on q.id = case when (e ->> 'question_id') ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
                     then (e ->> 'question_id')::uuid end
    -- 説明文は模範解答を写して打つ形式なので、記憶の段階・復習日には数えない（7-D と同じ）
    where q.kind <> 'explain'
    group by q.id, q.input_type, q.prompt_hint
  loop
    select * into v_cur from public.user_question_stats
     where user_id = p_user and question_id = r.id
     for update;
    if not found then
      continue;
    end if;

    v_stage  := v_cur.srs_stage;
    v_due    := v_cur.srs_due_on;
    v_streak := v_cur.clean_streak;
    -- 復習日が来ている（覚えはじめ以降で、復習日が今日以前）
    v_review := v_cur.srs_stage between 1 and 4 and (v_cur.srs_due_on is null or v_cur.srs_due_on <= v_today);
    -- 学習形式のフェードアウト: 保存されている段階から計算した表示（段階 0 = 全部・1〜2 = 頭文字・3 以上 = お題だけ）を上限にする。
    -- ブラウザが「全部隠れていた」と送っても、段階から計算した表示より有利には扱わない
    v_fade := case when v_fade_ok and r.fadeable
                   then least(r.claimed_fade, case when v_cur.srs_stage >= 3 then 2 when v_cur.srs_stage >= 1 then 1 else 0 end)
                   else 0 end;

    if v_cur.srs_stage = 5 then
      null;  -- 卒業済み: 変えない
    elsif (r.is_quiz or v_fade > 0) and r.missed then
      v_stage := 1; v_due := v_today + 1; v_streak := 0;
    elsif (r.is_quiz or v_fade > 0) and r.hinted then
      v_stage := greatest(v_cur.srs_stage, 1); v_due := v_today + 1; v_streak := 0;
    elsif v_fade = 1 then
      -- 頭文字を見て、めくらず・ミスなし: 復習日なら 1 段階上げる。お題だけではないので卒業の連続には数えない
      if v_review then
        v_stage := least(4, v_cur.srs_stage + 1);
        v_due   := v_today + public.srs_interval_days(v_stage);
      end if;
    elsif r.is_quiz or v_fade = 2 then
      if v_cur.srs_stage = 0 or v_review then
        v_streak := case when v_review then least(v_cur.clean_streak + 1, 2) else 0 end;
        if v_streak >= 2 then
          v_stage := 5; v_due := null;
        else
          v_stage := least(4, v_cur.srs_stage + 1);
          v_due   := v_today + public.srs_interval_days(v_stage);
        end if;
      end if;
    elsif v_cur.srs_stage = 0 then
      v_stage := 1; v_due := v_today + 1;
    end if;

    if v_stage <> v_cur.srs_stage or v_due is distinct from v_cur.srs_due_on or v_streak <> v_cur.clean_streak then
      update public.user_question_stats
         set srs_stage = v_stage, srs_due_on = v_due, clean_streak = v_streak, srs_reviewed_on = v_today
       where user_id = p_user and question_id = r.id;
    end if;

    v_out := v_out || jsonb_build_object(
      'question_id', r.id, 'stage', v_stage, 'previous_stage', v_cur.srs_stage,
      'due_on', v_due, 'due_in', v_due - v_today, 'graduated', v_stage = 5 and v_cur.srs_stage <> 5,
      'fade', v_fade);
  end loop;
  return v_out;
end;
$$;
revoke all on function public.apply_srs(uuid, public.play_mode, public.play_format, jsonb) from public, anon, authenticated;

-- 3. 練習の保存（apply_srs にモードを渡す以外は 8-B-1 と同じ）
create or replace function public.submit_practice_session(p jsonb)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_uid      uuid := (select auth.uid());
  v_token    uuid;
  v_start    public.play_starts%rowtype;
  v_duration numeric;
  v_result   jsonb;
  v_status   text := 'ok';
  v_srs      jsonb;
begin
  if v_uid is null then
    raise exception 'not authenticated' using errcode = '42501';
  end if;
  if p is null or jsonb_typeof(p) <> 'object' or p ->> 'mode' = 'evaluation' then
    raise exception 'invalid payload' using errcode = '22023';
  end if;

  v_token := case when (p ->> 'play_token') ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
                  then (p ->> 'play_token')::uuid end;
  select * into v_start from public.play_starts
   where id = v_token and user_id = v_uid
   for update;
  if not found or v_start.used_at is not null then
    raise exception 'invalid or already used play token' using errcode = '22023';
  end if;

  -- 申告時間はサーバーで測った経過時間 + 5 秒（通信の猶予）を超えられない
  v_duration := (p ->> 'duration_sec')::numeric;
  if v_duration is null or v_duration > extract(epoch from now() - v_start.started_at) + 5 then
    raise exception 'duration exceeds server-side elapsed time' using errcode = '22023';
  end if;

  update public.play_starts set used_at = now() where id = v_token;
  v_result := public.submit_play_session(p - 'play_token');

  -- 人の上限を大きく超える記録は保存するが、確認が済むまでランキングに載せない
  if (v_result ->> 'effective_wpm')::numeric > 150 then
    v_status := 'flagged';
    update public.play_sessions
       set ranking_status = 'flagged', ranking_note = '実効WPM が 150 を超えています（自動判定）'
     where id = (v_result ->> 'session_id')::uuid;
  end if;

  v_srs := public.apply_srs(v_uid, (p ->> 'mode')::public.play_mode, (p ->> 'format')::public.play_format, p -> 'question_stats');

  v_result := v_result || jsonb_build_object('ranking_status', v_status, 'srs', v_srs);
  if p ->> 'mode' = 'review' then
    v_result := v_result || jsonb_build_object(
      'review', public.review_day_status(case when p ->> 'subject' is null then null
                                              else (p ->> 'subject')::public.subject_code end));
  end if;
  return v_result;
end;
$$;
