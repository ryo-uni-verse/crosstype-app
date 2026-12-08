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
| 5 | 分析ダッシュボード・ランキング・問題集管理 | 未着手 |

## セットアップ

### 1. Supabase プロジェクト

1. [Supabase](https://supabase.com) でプロジェクトを作成する。
2. **SQL Editor** で `supabase/migrations/` の SQL をファイル名の順に実行する
   （`20261208000000_init_schema.sql` → `20261209000000_phase3_gamification.sql` → `20261210000000_phase4_evaluation.sql`）。
   Supabase CLI を使う場合は `npx supabase link --project-ref <ref>` → `npx supabase db push`。
3. **Authentication → URL Configuration**
   - Site URL: `http://localhost:3000`（本番では公開 URL）
   - Redirect URLs: `http://localhost:3000/auth/callback`（本番 URL 分も追加）
4. （推奨）**Authentication → Email Templates → Confirm signup** のリンクを token_hash 形式にすると、
   登録したのと別の端末でメールを開いても確認できる:
   ```
   {{ .SiteURL }}/auth/callback?token_hash={{ .TokenHash }}&type=email&next=/home
   ```
   既定テンプレート（PKCE の `?code=`）のままでも動作する（その場合は登録したブラウザで開く必要がある）。

5. 初期問題データ（6 教科・練習用 10 問題集 212 問＋評価テスト用プール 6 教科 122 問）を **SQL Editor** で `supabase/seed.sql` を実行して投入する。
   何度実行しても同じ内容になる（問題集は upsert、問題は入れ直し）。

### 2. 環境変数

```bash
cp .env.example .env.local
```

`.env.local` に、Supabase の **Project Settings → API** にある Project URL と Publishable key（旧 anon key でも可）を設定する。

### 3. 起動

```bash
npm install
```

```bash
npm run dev
```

http://localhost:3000 を開く。

## 教員アカウントの付与

新規登録したユーザーは必ず `student` になる。教員にするには、管理者が SQL Editor で次を実行する:

```sql
update public.profiles
set role = 'teacher'
where id = (select id from auth.users where email = 'teacher@example.com');
```

教員は「クラス」画面で複数のクラスを作成でき、生徒は参加コードでクラスに参加する。
教員が閲覧できるのは、自分のクラスに参加している生徒のデータだけ（RLS で強制）。

## スクリプト

| コマンド | 内容 |
|---|---|
| `npm run dev` | 開発サーバー |
| `npm run build` / `npm start` | 本番ビルド / 起動 |
| `npm run typecheck` | ルート型の生成と TypeScript の型検査 |
| `npm run lint` | ESLint |
| `npm test` | 単体テスト（Vitest） |
| `npm run seed:build` | `supabase/seed/questions/*.json` から `supabase/seed.sql` を再生成 |

## 問題データの追加・修正

公式問題集は `supabase/seed/questions/<key>.json` で管理する。

```json
{
  "key": "info-terms",
  "subject": "info",
  "inputType": "romaji",
  "title": "情報I 用語",
  "description": "…",
  "questions": [
    { "display": "ビット", "reading": "びっと", "hint": "情報量の最小単位", "explanation": "…" }
  ]
}
```

- `inputType` は `romaji`（`reading` に読みをひらがな・カタカナで書く）/ `english` / `code`。
- 古文は歴史的仮名遣いのまま `reading` に書く（けふ → kefu と入力）。現代仮名遣いの読みは `explanation` に書く。
- 編集後に `npm run seed:build` を実行し、`npm test` で全問題が入力可能か検証してから `supabase/seed.sql` を実行する。

## プレイモード

| モード | 内容 |
|---|---|
| 計測 | 60 / 120 秒のスコアアタック。コンボが続くほど 1 打鍵の得点が上がる |
| 丁寧 | ミスで得点が大きく減り、ライフ（1・3・5）が減る。正確率 98% 以上が目標 |
| RPG バトル | 速く打つほど攻撃力アップ、10 コンボごとにクリティカル。討伐で打った量に応じたボーナス XP |
| エンドレス | 時間無制限。初回正答率・ノーミス率をじっくり評価 |
| 苦手克服 | 苦手なキー・間違えた用語を集計して 15 問を出題（`/play/weakness`） |

どのモードも「学習（表示打ち）」と「クイズ（想起打ち: 定義から答えを思い出す。Enter でヒント）」を選べる。
結果は自動で保存され、XP・レベル・連続日数・実績が更新される（WPM・XP・実績の計算はすべて DB 側）。
獲得した称号はプロフィールで装備できる。規則の詳細は [docs/DESIGN.md](docs/DESIGN.md) の 5 章。

## タイピング画面の操作

- スペースキーまたは「スタート」で開始、Esc で途中終了して結果を表示。
- ローマ字は複数の打ち方を受け付ける（shi / si、chi / ti、ん の n / nn、っ の子音重ね / ltu など）。
  最後に使った打ち方を学習し、以降のガイド表示に反映する（設定の「ローマ字表示の学習をリセット」で初期化）。
- コードのインデントは Tab でもスペース 4 回でも入力できる。「自動インデント」を ON にすると改行時にインデントを自動入力する。
- IME がオンのとき・Caps Lock がオンのときは警告を表示する。
- キーボードガイド・指の色分け・効果音・配列（JIS / US）は画面上部で切り替えられ、ブラウザに保存される。

## 構成メモ

- Next.js 16 の **Cache Components** と **Partial Prefetching** を有効化している。
  セッション（Cookie）を読む部分は必ず `<Suspense>` の内側に置く（外に置くとビルドエラーになる）。
- `src/proxy.ts`（旧 middleware）がトークンの更新と未ログイン時のリダイレクトを行う。
  最終的な認可は `src/lib/auth/dal.ts` と DB の RLS が担う。
- `src/types/database.ts` はスキーマに合わせた手書きの型。プロジェクトに接続できる環境では
  `npx supabase gen types typescript --project-id <ref> --schema public > src/types/database.ts` で再生成できる。
