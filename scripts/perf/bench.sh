#!/usr/bin/env bash
# 主な画面の DB 処理時間を測る（load-data.sql で試験データを入れた DB に対して実行）。
#   DB_URL=postgresql://postgres:postgres@127.0.0.1:54329/supa scripts/perf/bench.sh [回数]
# 各クエリを、画面と同じロール（authenticated + JWT の sub）で 1 回空打ちしてから N 回実行し、
# EXPLAIN ANALYZE の Execution Time の中央値と最大値をミリ秒で出す（目標: 300ms 以内）。
set -euo pipefail
DB_URL=${DB_URL:-postgresql://postgres:postgres@127.0.0.1:54329/supa}
RUNS=${1:-7}
PSQL=(psql "$DB_URL" -X -At -v ON_ERROR_STOP=1)

q() { "${PSQL[@]}" -c "$1"; }
STUDENT=$(q "select p.id from profiles p join play_sessions s on s.user_id = p.id where p.login_id like 'perf-%' group by p.id order by count(*) desc limit 1")
TEACHER=$(q "select c.teacher_id from classes c join class_members m on m.class_id = c.id where c.name like '性能 %' and m.user_id = '$STUDENT' limit 1")
CLASS=$(q "select c.id from classes c join class_members m on m.class_id = c.id where m.user_id = '$STUDENT' and c.teacher_id = '$TEACHER' limit 1")
ADMIN=$(q "select id from profiles where display_name like '性能教員%' and id <> '$TEACHER' limit 1")

run_case() { # 画面 ロール(user id) 説明 SQL
  local screen=$1 uid=$2 label=$3 sql=$4 times=()
  for i in $(seq 0 "$RUNS"); do
    local ms
    ms=$("${PSQL[@]}" <<SQL | grep -o 'Execution Time": [0-9.]*' | grep -o '[0-9.]*$'
begin;
update profiles set role = 'admin' where id = '$ADMIN' and role <> 'admin';
set local role authenticated;
select set_config('request.jwt.claims', json_build_object('sub', '$uid', 'role', 'authenticated')::text, true) \g /dev/null
explain (analyze, format json) $sql;
rollback;
SQL
)
    [ "$i" -gt 0 ] && times+=("$ms")
  done
  local sorted median max
  sorted=$(printf '%s\n' "${times[@]}" | sort -n)
  median=$(echo "$sorted" | awk '{a[NR]=$1} END {print (NR%2 ? a[(NR+1)/2] : (a[NR/2]+a[NR/2+1])/2)}')
  max=$(echo "$sorted" | tail -1)
  local ok; ok=$(awk -v m="$max" 'BEGIN {print (m <= 300 ? "✅" : "❌")}')
  printf '| %s | %s | %.1f | %.1f | %s |\n' "$screen" "$label" "$median" "$max" "$ok"
}

echo "生徒: $STUDENT（プレイ $(q "select count(*) from play_sessions where user_id = '$STUDENT'") 件） / 教員: $TEACHER / クラス: $CLASS（$(q "select count(*) from class_members where class_id = '$CLASS'") 人）"
echo "データ: プロフィール $(q 'select count(*) from profiles') / プレイ $(q 'select count(*) from play_sessions') / 用語の記録 $(q 'select count(*) from user_question_stats') / キー統計 $(q 'select count(*) from user_key_stats')"
echo
echo "| 画面 | 処理 | 中央値 (ms) | 最大 (ms) | 0.3 秒以内 |"
echo "|---|---|---:|---:|:---:|"
S=$STUDENT
run_case "ホーム" "$S" "最近のプレイ 5 件" "select id, mode, format, subject, effective_wpm, accuracy, score, cleared, xp_gained, created_at from play_sessions where user_id = '$S' order by created_at desc limit 5"
run_case "ホーム" "$S" "今日の復習の件数" "select * from get_retention_summary(null)"
run_case "今日の復習" "$S" "出題（復習 + 新しい用語 20 問）" "select * from get_review_queue(null, 20)"
run_case "ダッシュボード" "$S" "日ごとの推移（730 日）" "select * from get_daily_progress('$S', 730)"
run_case "ダッシュボード" "$S" "プレイ履歴 60 件" "select id, created_at, mode, format, subject, duration_sec, correct_keys, miss_count, max_combo, questions_answered, wpm, accuracy, effective_wpm, xp_gained, is_evaluation_test, eval_rank, tab_blur_count, time_series_wpm from play_sessions where user_id = '$S' order by created_at desc limit 60"
run_case "ダッシュボード" "$S" "教科別習熟度" "select * from get_subject_mastery('$S')"
run_case "ダッシュボード" "$S" "キー別統計" "select key_char, hit_count, miss_count, latency_samples, total_latency_ms from user_key_stats where user_id = '$S' order by key_char"
run_case "ダッシュボード" "$S" "記憶の定着" "select * from get_retention_summary('$S')"
run_case "苦手克服" "$S" "間違えた用語 50 件" "select question_id, wrong_attempts, miss_count from user_question_stats where user_id = '$S' and wrong_attempts > 0 order by wrong_attempts desc, last_played_at desc limit 50"
run_case "ランキング" "$S" "総合・全モード" "select * from get_leaderboard(null, null, 'all', 50, null)"
run_case "ランキング" "$S" "今週・計測モード" "select * from get_leaderboard('score_attack', null, 'weekly', 50, null)"
run_case "ランキング" "$S" "総合・計測・情報" "select * from get_leaderboard('score_attack', 'info', 'all', 50, null)"
run_case "ランキング" "$S" "クラス内" "select * from get_leaderboard(null, null, 'all', 50, '$CLASS')"
run_case "クラス（教員）" "$TEACHER" "生徒の概況" "select * from get_class_overview('$CLASS')"
run_case "クラス（教員）" "$TEACHER" "クラスの定着率" "select * from get_class_retention('$CLASS')"
run_case "クラス（教員）" "$TEACHER" "生徒のダッシュボード（日ごとの推移）" "select * from get_daily_progress('$S', 730)"
run_case "クラス（教員）" "$TEACHER" "生徒のプレイ履歴 60 件" "select id, created_at, effective_wpm from play_sessions where user_id = '$S' order by created_at desc limit 60"
run_case "ランキングの確認" "$TEACHER" "要確認の記録" "select * from list_ranking_reviews('flagged', 100)"
run_case "管理" "$ADMIN" "利用者一覧" "select * from admin_list_users(null, null, 50, 0)"
run_case "管理" "$ADMIN" "利用者の検索" "select * from admin_list_users('性能生徒 5', null, 50, 0)"
