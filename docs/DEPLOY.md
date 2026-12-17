# 本番公開の手順（Vercel + Supabase Tokyo）

学校で使う本番環境を作る手順。上から順に行う。所要時間の目安は 1〜2 時間。

## 0. 用意するもの

| もの | 用途 |
|---|---|
| GitHub のこのリポジトリ | Vercel が main ブランチからビルドする |
| Supabase のアカウント | DB・認証（本番用に**開発とは別のプロジェクト**を作る） |
| Vercel のアカウント | Web アプリの公開 |
| （任意）独自ドメイン | 例 `typing.example-hs.ed.jp`。学校の DNS を変更できる人に依頼する |
| （任意）SMTP | 教員のパスワード再設定メール用。生徒にはメールを送らない |

## 1. Supabase（本番プロジェクト）

1. **New project**: リージョン **Northeast Asia (Tokyo)**。DB パスワードは学校の管理表に保管する。
2. **SQL Editor** で `supabase/migrations/` のファイルを**名前の順に 1 ファイルずつ**実行する。
   - `20261212000000_phase6a_admin_role.sql` と `20261214000000_phase6c_review_mode.sql` は enum に値を足すだけのファイル。
     これらは単独で実行してから次へ進む（同じ実行の中では新しい enum 値を使えない）。
   - CLI を使う場合: `npx supabase link --project-ref <ref>` → `npx supabase db push`。
3. **SQL Editor** で `supabase/seed.sql` を実行する（公式問題集）。何度実行しても学習記録は消えない。
   - 大きくて SQL Editor で流しにくいときは、同じ内容を教科ごとに分けた `supabase/seed-parts/*.sql` を 1 ファイルずつ流してよい（Step 3-0。どれも単独で流せ、順番も自由）。
   - Phase 6-C で追加した問題は、投入前に各教科の先生に内容を確認してもらう（README「問題データの追加・修正」）。
   - AI 下書き（7-D・7-E）は「確認待ち」で入り、教科担当が「問題管理 › 確認」で公開するまで生徒には出ない。
   - 2 回目以降の実行では、教科担当が確認した問題は上書きしない。内容が同じ問題は、先生が決めた状態（公開・差し戻し・停止）を残す。
   - **アプリを公開したあとに seed や SQL で問題・科目・単元を変えたら**、管理者で **管理 › 公式問題集 › 「公開データのキャッシュを更新」** を押す（Phase 8-A-2）。
     押さなくても最大 1 時間で反映される。「問題管理」での公開・停止・CSV 取り込みはすぐ反映されるので押さなくてよい。
   - アプリを更新するときは、基本は **migration を先に流してから**新しいコードを公開する（8-A-3 は逆の順でも画面は開けるようにしてあるが、速くなるのは migration の後）。
     8-B-1 も逆の順で画面は開けるが、卒業・1 日 10 問・「今日の復習クリア」は migration の後に有効になる。
     8-B-2 も同じで、学習形式で答えを隠すのは migration（`20261222000000_phase8b_fade_out.sql`）の後から。
     8-B-3（ホームの「日々の積み重ね」。旧称「努力の草」）は migration がない。コードを公開するだけでよい。
     Step 2-A（クラスのタブ・アーカイブ）は migration（`20261224000000_step2a_class_archive.sql`）とコードのどちらが先でも画面は開ける。アーカイブの操作は migration の後から。
     Step 2-B（出席番号＋ニックネームの名簿）も migration（`20261225000000_step2b_attendance_roster.sql`）とコードのどちらが先でも画面は開ける。出席番号の表示・並び順・担任による変更は migration の後から（前は番号なし・ログインID順、参加は参加コードだけで受け付ける）。
     Step 2-C（生徒の移動・参加コードの停止と再発行）も migration（`20261226000000_step2c_roster_maintenance.sql`）とコードのどちらが先でも画面は開ける。移動と参加コードの操作は migration の後から。
     Step 2-D（期間を指定した集計）も migration（`20261227000000_step2d_period_summary.sql`）とコードのどちらが先でも画面は開ける。集計ページは migration の後から使える。
     Step 3-0（大量追加への備え）も migration（`20261228000000_step3_0_scale.sql`）とコードのどちらが先でも動く。今日の復習・苦手練習の速さが問題数に左右されなくなるのは migration の後（前は以前の選び方のまま）。
     8-C（評価テストの出題の固定）は migration（`20261223000000_phase8c_fixed_exam.sql`）とコードのどちらが先でも動く。出題が固定されるのは migration の後に作った実施回と、migration の時点で受験期間が終わっていない実施回。
4. **Authentication → Sign In / Providers**: **Allow new users to sign up を OFF**。
   - **Project Settings → JWT Keys** が「JWT Signing Keys」（ES256 など）になっていることを確かめる。旧方式（Legacy JWT Secret）のままだと、ページを開くたびにサーバーが認証サーバーへ何度も問い合わせて遅くなる（Phase 8-A）。
5. **Authentication → URL Configuration**（公開 URL が決まってから。手順 3 の後に戻ってきてよい）
   - Site URL: `https://<公開ドメイン>`
   - Redirect URLs: `https://<公開ドメイン>/auth/callback`
   - Vercel のプレビュー環境も使う場合は `https://*-<チーム名>.vercel.app/auth/callback` も追加する。
6. （推奨）**Authentication → Email Templates → Reset Password** を token_hash 形式にする（README「セットアップ」参照）。
7. （任意）**Authentication → SMTP Settings** で学校の SMTP を設定する。
8. **Project Settings → API / API Keys** で次の 3 つを控える: Project URL、Publishable key、Secret key。

## 2. Vercel

1. **Add New → Project** でこの GitHub リポジトリをインポートする（Framework は Next.js が自動で選ばれる）。
2. **Environment Variables**（Production と Preview の両方）

   | 名前 | 値 | 公開してよいか |
   |---|---|---|
   | `NEXT_PUBLIC_SUPABASE_URL` | Supabase の Project URL | ブラウザに渡る |
   | `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Publishable key | ブラウザに渡る（RLS で守られる） |
   | `NEXT_PUBLIC_SITE_URL` | `https://<公開ドメイン>`（末尾の `/` なし） | ブラウザに渡る |
   | `SUPABASE_SECRET_KEY` | Secret key | **秘密**。`NEXT_PUBLIC_` を付けない。Sensitive にチェック |

3. **Deploy**。関数のリージョンは `vercel.json` で東京（`hnd1`）に固定している（DB と同じ地域にして遅延を減らす）。
4. 環境変数を変えたら **Redeploy** が必要（`NEXT_PUBLIC_` の値とセキュリティヘッダーはビルド時に埋め込まれる）。

## 3. 独自ドメイン（任意）

1. Vercel の **Settings → Domains** にドメインを追加する。
2. 表示された DNS レコードを学校の DNS に登録する。
   - サブドメイン（例 `typing.example-hs.ed.jp`）: `CNAME` → `cname.vercel-dns.com`
   - 証明書（HTTPS）は Vercel が自動で発行・更新する。
3. `NEXT_PUBLIC_SITE_URL` と Supabase の Site URL / Redirect URLs を新しいドメインに変えて **Redeploy** する。

## 4. 最初の管理者と動作確認

1. 管理者を 1 人作る（README「最初の管理者」）。
2. 管理画面で教員アカウントを作り、教員でログイン → クラス作成 → 生徒アカウントを数件発行する。
3. 生徒でログインして、練習・今日の復習・評価テスト（実施回）を 1 回ずつ行い、ダッシュボードに反映されるか確かめる。
4. ブラウザの開発者ツールのコンソールに `Content Security Policy` の違反が出ていないか確かめる。

## 5. セキュリティヘッダー（自動で付く）

`next.config.ts` → `src/lib/security/headers.ts` で全ページに付ける。

| ヘッダー | 内容 |
|---|---|
| Content-Security-Policy | 読み込み元は自サイトのみ。接続先は自サイトと Supabase（`NEXT_PUBLIC_SUPABASE_URL`）だけ。他サイトへの埋め込み禁止（`frame-ancestors 'none'`）、フォーム送信先は自サイトのみ、プラグイン禁止 |
| X-Frame-Options | `DENY`（古いブラウザ向けの埋め込み禁止） |
| X-Content-Type-Options | `nosniff` |
| Referrer-Policy | `strict-origin-when-cross-origin` |
| Permissions-Policy | カメラ・マイク・位置情報などを使わない |
| Strict-Transport-Security | 2 年間 HTTPS を強制 |
| Cross-Origin-Opener-Policy | `same-origin` |

- CSP は nonce を使わない方式。nonce は全ページの動的描画が必要で、このアプリの Cache Components（Partial Prerendering）と両立しないため。
  Next.js が埋め込むインラインスクリプトのために `script-src 'unsafe-inline'` を許可しているが、外部のスクリプト・接続先は読み込めない。
- 外部サービス（アクセス解析など）を足すときは `src/lib/security/headers.ts` に接続先を追加する。
- 確認方法: `curl -sI https://<公開ドメイン>/login | grep -i -E "content-security|x-frame|strict-transport"`

## 6. 運用

- **バックアップ**: Supabase の有料プランは毎日自動バックアップ。無料プランは自動バックアップがないので、学期ごとに
  **Database → Backups** または `pg_dump` で保存する。
- **年度替わり**: 卒業生は管理画面から一括削除できる（Phase 6-A）。
- **無料プランの注意**: Supabase の無料プロジェクトは 1 週間アクセスがないと一時停止する（長期休暇明けはダッシュボードから再開する）。
- **負荷**: 生徒 1,000 人・プレイ 10 万件で主な画面の DB 処理は 0.3 秒以内（[PERFORMANCE.md](PERFORMANCE.md)）。
