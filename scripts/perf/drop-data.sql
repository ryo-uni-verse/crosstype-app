-- load-data.sql で作った性能試験用のデータを消す（プロフィール・プレイ記録などは外部キーでまとめて消える）
delete from auth.users where email like 'perf-%@perf.invalid';
