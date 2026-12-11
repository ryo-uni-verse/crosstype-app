# CrossType

高校の教科横断 × データ活用型タイピング学習アプリ（Next.js 16 / Supabase）。
設計は [docs/DESIGN.md](docs/DESIGN.md) を参照。

## 開発状況

| Phase | 内容 | 状態 |
|---|---|---|
| 1 | 基盤・DB スキーマ・認証・共通レイアウト・クラス管理 | ✅ |
| 2 | タイピングエンジン・ローマ字判定・初期問題データ | ✅ |
| 3 | 5 つのプレイモード・ゲーミフィケーション | ✅ |
| 4 | 評価テスト・評価レポート・エクスポート（CSV / 印刷・PDF / PNG） | ✅ |
| 5 | 分析ダッシュボード・ランキング・問題集管理 | ✅ |
| 6-A | ログインID アカウント・一括発行・退会/削除・管理画面・監査ログ・CI / e2e | ✅ |
| 6-B | 練習スコアの検証・ランキングの確認/除外・評定用の評価テスト（実施回）・不審な受験の印 | ✅ |
| 6-C | 間隔反復（今日の復習）・記憶の定着の可視化・単元別の出題・用語の振り返り・問題の拡充（情報I・英語・歴史総合ほか） | ✅ |
| 6-D | 公開手順・セキュリティヘッダー・アクセシビリティ（axe 点検・読み上げ・文字サイズ・動きを減らす）・タブレット対応・性能試験 | ✅ |
| 7-A | 問題データの土台: 科目・単元マスタ（学習指導要領の 37 科目・教科横断）・問題の key / 形式 / 公開状態 / 作り手 / 出典・公式問題集の判定の修正 | ✅ |
| 7-B | 問題管理: 教科担当の設定・CSV 取り込み（全件検証→差分確認→反映）・確認（公開/差し戻し/停止。キーボード操作）・網羅状況・CSV 書き出し | ✅ |
| 7-C〜7-E | 生徒画面の整理・新しい問題形式・問題データの作成 | 予定 |

## セットアップ

### 1. Supabase プロジェクト

1. [Supabase](https://supabase.com) でプロジェクトを作成する（リージョンは **Tokyo (ap-northeast-1)** を推奨）。
2. **SQL Editor** で `supabase/migrations/` の SQL をファイル名の順に実行する
   （`20261208000000_init_schema.sql` → `20261209000000_phase3_gamification.sql` → `20261210000000_phase4_evaluation.sql` → `20261211000000_phase5_analytics.sql`
   → `20261212000000_phase6a_admin_role.sql` → `20261212000100_phase6a_accounts.sql` → `20261213000000_phase6b_integrity.sql`
   → `20261214000000_phase6c_review_mode.sql` → `20261214000100_phase6c_retention.sql` → `20261215000000_phase6d_performance.sql`
   → `20261216000000_phase7a_enums.sql` → `20261216000100_phase7a_curriculum.sql` → `20261217000000_phase7b_question_admin.sql`）。
   `phase6a_admin_role.sql`（enum に `admin` を足すだけ）・`phase6c_review_mode.sql`（enum に `review` を足すだけ）・`phase7a_enums.sql`（列挙型を足すだけ）は、それぞれ**単独で実行**してから次のファイルを実行すること（同じ実行の中では新しい enum 値を使えないため）。
   Supabase CLI を使う場合は `npx supabase link --project-ref <ref>` → `npx supabase db push`（ファイルごとに実行されるので順番どおりで問題ない）。
3. **Authentication → Sign In / Providers** で **Allow new users to sign up を OFF** にする。
   生徒のアカウントは教員が「クラス」画面で発行し、教員アカウントは管理者が「管理」画面で作成する（自己登録はない）。
4. **Authentication → URL Configuration**
   - Site URL: `http://localhost:3000`（本番では公開 URL）
   - Redirect URLs: `http://localhost:3000/auth/callback`（本番 URL 分も追加）
5. （推奨）**Authentication → Email Templates → Reset Password** のリンクを token_hash 形式にすると、
   申請したのと別の端末でメールを開いても再設定できる（メールを使うのは教員・管理者のパスワード再設定だけ）:
   ```
   {{ .SiteURL }}/auth/callback?token_hash={{ .TokenHash }}&type=recovery&next=/account/password
   ```
   既定テンプレート（PKCE の `?code=`）のままでも動作する（その場合は申請したブラウザで開く必要がある）。
   Supabase の標準メールは送信数が少なく制限されている。教員が多い場合は **Authentication → SMTP Settings** で
   学校や SendGrid などの SMTP を設定する（任意。生徒にはメールを一切送らないので、生徒数には関係しない）。

6. 科目・単元マスタ（37 科目・163 単元）と初期問題データ（6 教科・24 問題集 706 問。うち評価テスト用プール 122 問）を **SQL Editor** で `supabase/seed.sql` を実行して投入する。
   何度実行しても同じ内容になり、生徒の学習記録は消えない（問題集・問題とも upsert）。

### 2. 環境変数

```bash
cp .env.example .env.local
```

`.env.local` に、Supabase の **Project Settings → API** にある Project URL と Publishable key（旧 anon key でも可）を設定する。
さらに **Project Settings → API Keys** の Secret key（旧 service_role key でも可）を `SUPABASE_SECRET_KEY` に設定する。
これはサーバーだけで使う鍵で、生徒アカウントの発行・パスワード再発行・削除・退会に必要。
**`NEXT_PUBLIC_` を付けない**こと、Git に入れないこと（Vercel では Environment Variables に登録する）。

### 3. 起動

```bash
npm install
```

```bash
npm run dev
```

http://localhost:3000 を開く。

## アカウントと個人情報の扱い（Phase 6-A）

- **生徒**: 教員が発行する**ログインID**（例 `26-1a-07` ＝ 年度-クラス-出席番号）と仮パスワードでログインする。
  メールアドレスは登録しない。内部では `26-1a-07@students.invalid`（`.invalid` は実在しないドメイン）として
  Supabase Auth に保存し、画面には出さない。初回ログインでパスワードとニックネームを決める。
  ランキングなどに出るのはニックネームだけで、ログインIDを含む名前・数字だけの名前は使えない。
- **パスワードを忘れたとき**: 生徒は先生に再発行を依頼する（クラス画面の「操作 ▾ → 仮パスワードを再発行」）。
  教員・管理者はログイン画面の「パスワードを忘れた」からメールで再設定する。
- **削除**: 生徒・教員は「プロフィール → アカウントの削除」で退会できる。教員は自分のクラスの生徒を削除でき、
  年度末には「年度末の一括削除」でクラスと生徒のアカウントをまとめて削除できる（ほかのクラスにもいる生徒は外すだけ）。
- **監査ログ**: 発行・再発行・削除・退会・ロール変更は `audit_logs` に記録され、管理画面で確認できる。

### 最初の管理者

最初の 1 人だけは、Supabase の **Authentication → Users → Add user** でメールアドレスとパスワードを指定して作成し、
SQL Editor で管理者にする:

```sql
update public.profiles
set role = 'admin'
where id = (select id from auth.users where email = 'admin@example.com');
```

以降は管理者が「管理」画面から教員・管理者のアカウントを作成できる（仮パスワードを画面に表示する。
メールは送らない。本人は初回ログインでパスワードを変更する）。管理者は教員の機能に加えて、
全利用者の一覧・ロール変更・削除・公式問題集の編集・操作記録の閲覧ができる。
生徒の学習データを見られるのは、管理者でも自分が担任するクラスの生徒だけ。

## スクリプト

| コマンド | 内容 |
|---|---|
| `npm run dev` | 開発サーバー |
| `npm run build` / `npm start` | 本番ビルド / 起動 |
| `npm run typecheck` | ルート型の生成と TypeScript の型検査 |
| `npm run lint` | ESLint |
| `npm test` | 単体テスト（Vitest） |
| `npm run test:e2e` | e2e テスト（Playwright）。下の「テストと CI」を参照 |
| `npm run db:types` | ローカルの Supabase（`npx supabase start`）から `src/types/database.ts` を生成 |
| `npm run seed:build` | `supabase/seed/questions/*.json` から `supabase/seed.sql` を再生成 |
| `scripts/perf/bench.sh` | 主な画面の DB 処理時間を測る（試験データは `scripts/perf/load-data.sql`。[docs/PERFORMANCE.md](docs/PERFORMANCE.md)） |

## 問題データの追加・修正

詳しい形式・方針は [docs/QUESTION_DATA.md](docs/QUESTION_DATA.md)。

- 科目・単元のマスタは `supabase/seed/curriculum.json`（学習指導要領の科目と、教科書の章＝単元・節＝小単元。英語は分野別。教科横断を含む）。
- 公式問題集は `supabase/seed/questions/<key>.json` で管理する。

```json
{
  "key": "chem-basic-formulas",
  "subject": "science",
  "inputType": "english",
  "kind": "formula",
  "origin": "teacher",
  "title": "化学基礎 化学式",
  "description": "…",
  "unit": "chem-basic.structure",
  "questions": [
    { "key": "chem-basic.formula.water", "display": "H2O", "hint": "水", "explanation": "…", "source": "教科書 p.32" }
  ]
}
```

- `inputType` は `romaji`（`reading` に読みをひらがな・カタカナで書く）/ `english` / `code`。
- 古文は歴史的仮名遣いのまま `reading` に書く（けふ → kefu と入力）。現代仮名遣いの読みは `explanation` に書く。
- `unit` は単元 ID（例: `"info-1.model"`）か「科目 > 単元」（例: `"情報I > モデル化とシミュレーション"`）。マスタに無い単元はエラーになる。問題集全体に書くと全問の既定になる。
- `kind`（形式）: `term` 用語 / `year` 年代 / `formula` 化学式（**半角英数字**。例: `H2O`、`CO2`、`SO4^2-`。下付き文字はエラー）/ `sentence` 例文 / `reorder` 並べ替え / `cloze` 穴埋め / `explain` 説明文 / `code` プログラム。
- `origin`（作り手）: `teacher` / `ai_draft`（AI の下書き。**確認待ちで入り、seed では公開にできない**）。省略すると `legacy`（7-A より前からある問題）。
- 新しい問題には `key`（変わらない識別子。英小文字・数字・`.-_#/`）を付ける。key が同じなら同じ問題として上書きされるので、並び順を変えても学習記録はずれない。
  key の無い問題は `問題集の key#並び順` が key になる（7-A より前の問題。途中に挿入・削除しないこと）。
- 編集後に `npm run seed:build` を実行し、`npm test` で全問題が入力可能か検証してから `supabase/seed.sql` を実行する。
  seed.sql は同じ ID の問題を上書きし、JSON から消えた問題は**削除せず「停止」にする**ので、本番で何度実行しても生徒の学習記録は消えない。
- Phase 6-C で追加した問題（`info-terms-2` / `english-words-2` / `english-phrases` / `english-sentences-2` / `history-sogo` /
  `math-terms-2` / `science-terms-2` / `geography`）は、**本番に入れる前に各教科の先生に内容を確認してもらう**。

## 問題管理（Phase 7-B）

公式問題は **教科担当の先生が確認してから** 生徒に出題する。画面はヘッダーの「問題管理」（教員・管理者）。

1. 管理者が「管理」画面の利用者一覧で、教員ごとに **担当教科** を設定する（管理者はすべての教科を担当できる）。
2. 教科担当は「CSV 取り込み」で科目を選び、CSV を読み込んで **検証して差分を見る**。エラー（打てない文字・下付きの化学式・単元の誤り・ヒントに答えが入っている・重複など）が 1 件でもあれば反映できない。
3. **反映する** と、追加・変更した問題は「確認待ち」になる（生徒にはまだ出ない）。CSV に無い問題を停止にすることもできる。
4. 「確認」で 1 問ずつ **公開（P）・差し戻し（R）・停止（S）** する。J / K で前後に移動。まとめて公開もできる。
   7-A より前からある問題は「公開中・未確認」に並ぶので、確認して確認済みにする。
5. 「網羅状況」で科目・単元ごとの 公開・未確認・確認待ち・下書き・停止 の数が分かる。各科目の問題は CSV で書き出し、そのまま直して取り込める。

CSV の列と書き方は [docs/QUESTION_DATA.md](docs/QUESTION_DATA.md) の 6 章。

## プレイモード

| モード | 内容 |
|---|---|
| 計測 | 60 / 120 秒のスコアアタック。コンボが続くほど 1 打鍵の得点が上がる |
| 丁寧 | ミスで得点が大きく減り、ライフ（1・3・5）が減る。正確率 98% 以上が目標 |
| RPG バトル | 速く打つほど攻撃力アップ、10 コンボごとにクリティカル。討伐で打った量に応じたボーナス XP |
| エンドレス | 時間無制限。初回正答率・ノーミス率をじっくり評価 |
| 苦手克服 | 苦手なキー・間違えた用語を集計して 15 問を出題（`/play/weakness`） |
| 今日の復習 | 復習日が来た用語を優先し、残りを新しい用語で埋めて 1 回 20 問までクイズで出題（`/play/review`） |

どのモードも「学習（表示打ち）」と「クイズ（想起打ち: 定義から答えを思い出す。Enter でヒント）」を選べる。
結果は自動で保存され、XP・レベル・連続日数・実績が更新される（WPM・XP・実績の計算はすべて DB 側）。
獲得した称号はプロフィールで装備できる。規則の詳細は [docs/DESIGN.md](docs/DESIGN.md) の 5 章。

## 記憶の定着（Phase 6-C）

- **間隔反復**: クイズ形式で用語を答えるたびに、用語ごとの段階（1〜5）と次の復習日が決まる。
  ヒントなし・ミスなしで答えると段階が上がり、次の復習まで 1 → 3 → 7 → 14 → 30 日と延びる（段階 5 =「定着」）。
  ミス・ヒント・途中終了は段階 1（翌日に復習）に戻る。復習日より前に正答しても段階は上がらない。
  学習形式（表示打ち）は「覚えはじめ」（段階 1）にするだけで段階は上げない。コード問題とヒントのない問題は対象外。
- **今日の復習**: ホームに「今日の復習 ○問」を表示。`/play/review` で教科を選んで復習できる。
- **振り返り**: プレイ終了後の結果画面に、その回に出題された用語の意味・解説・単元・段階の変化を一覧表示する（つまずいた用語だけに絞れる）。
  クイズで間違えた・ヒントを見た直後は、その用語の意味と解説をその場で表示する。
- **可視化**: ダッシュボードに教科ごとの段階の分布と定着数。教員はクラス画面で、クラス全体の教科別定着率
  （定着した用語の延べ数 ÷（生徒数 × 教科の公式問題数））を見られる。
- **単元**: 問題に「科目 > 単元」を付けられ、練習画面で単元を絞って出題できる。自作の問題集でも単元を書ける（CSV の `unit` 列）。

## アクセシビリティ・タブレット（Phase 6-D）

- **表示とアクセシビリティ**（プロフィール画面。端末ごとに保存）: 文字の大きさ（標準 / 大 / 特大）、アニメーション（端末の設定に合わせる / 減らす）。
  端末で「視差効果を減らす」などを ON にしている場合も、ミスの揺れ・ダメージ表示などの動きを止める。
- **読み上げ**: タイピング画面は、出題・答え合わせ（クイズは答えと意味）・ヒントをスクリーンリーダーに読み上げさせる（画面には出さない）。
  設定で「ミスと次に打つキー」も読み上げられる（評価テストでは次のキーは伝えない）。
- **キーボード操作**: すべての画面を Tab キーで操作できる。各画面の先頭に「本文へスキップ」がある。
- **自動点検**: e2e テスト（`tests/e2e/a11y.spec.ts`）で、axe-core により全画面を WCAG 2.1 A / AA の規則で検査している（コントラスト・ラベル・見出しなど）。
- **タブレット**: iPad ＋外付けキーボード（Bluetooth / Smart Connector）で使える。縦・横どちらでも表示が崩れない。
  外付けキーボードがない（タッチだけの）端末では、プレイ・評価テストの画面で「外付けキーボードをつないでください」と案内する（画面上のキーボードでは入力できない）。

## タイピング画面の操作

- スペースキーまたは「スタート」で開始、Esc で途中終了して結果を表示。
- ローマ字は複数の打ち方を受け付ける（shi / si、chi / ti、ん の n / nn、っ の子音重ね / ltu など）。
  最後に使った打ち方を学習し、以降のガイド表示に反映する（設定の「ローマ字表示の学習をリセット」で初期化）。
- コードのインデントは Tab でもスペース 4 回でも入力できる。「自動インデント」を ON にすると改行時にインデントを自動入力する。
- IME がオンのとき・Caps Lock がオンのときは警告を表示する。
- キーボードガイド・指の色分け・効果音・配列（JIS / US）は画面上部で切り替えられ、ブラウザに保存される。

## 分析・ランキング・問題集（Phase 5）

- **分析ダッシュボード**（`/dashboard`）: 日次・週次の成長（移動平均・前回比・初回比）、1 プレイ内の 10 秒ごとの推移
  （立ち上がり・中盤の安定性・終盤の疲労度）、総合レーダー、教科別習熟度、キーボード・ヒートマップ（ミス率 / 平均反応時間）。
  生データ（プレイ履歴・10 秒ごとの WPM・キー別統計）を CSV でダウンロードできる。
- 教員は **クラス**（`/classes`）の生徒の概況から、生徒ごとのダッシュボード（`/dashboard?student=<ID>`）と評価レポートを開ける。
  クラスの概況も CSV で書き出せる。担任していない生徒のデータは表示されない（DB の RLS で制御）。
- **ランキング**（`/ranking`）: 期間（総合 / 今週）・モード・教科・範囲（全体 / 参加・担任しているクラス）で絞り込み。
  50 正打鍵以上のプレイの自己ベスト（実効WPM）で並べる。評価テストは含めない。
  表示名がそのまま載るので、匿名にしたい場合はプロフィールで表示名を変える。
- **問題集**（`/sets`）: 自作の問題集を作成・編集・公開できる（1 問題集 500 問まで）。
  CSV / JSON の一括読み込み・書き出しに対応（JSON は `supabase/seed/questions/*.json` と同じ形）。
  教員は「評価テスト用プール」の問題集を作れる（プールは常に非公開）。

> Supabase の既定で `authenticated` ロールに `auth` スキーマの USAGE 権限がある前提（Phase 5 の集計関数は
> SECURITY INVOKER で `auth.uid()` を使う）。独自に権限を絞っている場合は
> `grant usage on schema auth to authenticated;` を実行する。

## 構成メモ

- Next.js 16 の **Cache Components** と **Partial Prefetching** を有効化している。
  セッション（Cookie）を読む部分は必ず `<Suspense>` の内側に置く（外に置くとビルドエラーになる）。
- `src/proxy.ts`（旧 middleware）がトークンの更新と未ログイン時のリダイレクトを行う。
  最終的な認可は `src/lib/auth/dal.ts` と DB の RLS が担う。
- `src/types/database.ts` は Supabase CLI で生成した型。migrations を変えたら `npx supabase start` → `npm run db:types` で作り直す
  （CI で生成結果との差分を確認している）。

## 評価の公正さ（Phase 6-B）

- **練習スコアの検証**: プレイを始めるとサーバーが開始時刻を記録し、保存時に「申告されたプレイ時間 ≦ サーバーで測った経過時間 + 5 秒」かを確かめる。
  同じプレイを 2 回保存することはできない。毎秒 25 打鍵を超える記録は保存しない。
- **ランキングの確認**: 実効WPM が 150 を超える記録は保存するが「要確認」となり、確認が済むまでランキングに載らない。
  教員（自分のクラスの生徒）・管理者（全員）は「ランキング → 記録の確認」で載せる／除外する。ランキングの各行の「除外」からも除外できる（理由を残せる・操作記録に残る）。
- **評定用の評価テスト（実施回）**: 教員がクラス画面で「実施回」（名前・教科・制限時間・受験期間・受験できる回数・評定に使う記録＝最高／最後）を作る。
  生徒は「評価テスト」画面で実施回を選んで受験する（期間外・回数超過はサーバーが拒否。中断しても回数は戻らない）。
  教員は「成績一覧」で生徒ごとの記録を確認し、CSV に書き出せる（本名は含めない）。自由に受ける評価テストは「練習」として残り、評定には使わない。
- **不審な受験の印**（自動では減点しない・教員だけが見られる）: 画面離脱 3 回以上／貼り付けの試み／打鍵間隔が一定すぎる（変動係数 0.15 未満）／
  スクリプトが作ったキー入力／実効WPM 150 超。

## テストと CI

- `.github/workflows/ci.yml`: push / PR ごとに
  1. 型チェック・lint・単体テスト・ビルド
  2. Supabase CLI でテスト用の DB を起動（migrations と seed.sql を適用）→ DB の型の差分確認 → Playwright の e2e テスト
- e2e はパソコン（Chrome）・スマホ（Pixel 7）・タブレット（iPad 横向き、Chromium で模擬）の 3 種類の画面で実行する。
- ローカルで e2e を実行する（Docker が必要）:
  ```bash
  npx supabase start
  ```
  `npx supabase status -o env` の `API_URL` / `ANON_KEY` を `.env.local` に、`SERVICE_ROLE_KEY` を `SUPABASE_SECRET_KEY` に設定してから
  ```bash
  npm run build && npm run test:e2e
  ```
  e2e はテスト用のアカウントを作って最後に削除する。本番のプロジェクトには向けないこと。

## 本番公開（Vercel + Supabase）

手順の詳細は [docs/DEPLOY.md](docs/DEPLOY.md)（環境変数・Supabase の URL 設定・独自ドメイン・セキュリティヘッダー・運用）。

1. Vercel でこのリポジトリをインポートし、環境変数 `NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` /
   `NEXT_PUBLIC_SITE_URL`（公開 URL）/ `SUPABASE_SECRET_KEY` を登録する（関数のリージョンは `vercel.json` で東京 `hnd1`）。
2. Supabase の Site URL と Redirect URLs に公開 URL（`https://<domain>/auth/callback`）を追加する。
