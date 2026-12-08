# CrossType

高校の教科横断 × データ活用型タイピング学習アプリ（Next.js 16 / Supabase）。
設計は [docs/DESIGN.md](docs/DESIGN.md) を参照。

## 開発状況

| Phase | 内容 | 状態 |
|---|---|---|
| 1 | 基盤・DB スキーマ・認証・共通レイアウト・クラス管理 | ✅ |
| 2 | タイピングエンジン・ローマ字判定・初期問題データ | 未着手 |
| 3 | 5 つのプレイモード・ゲーミフィケーション | 未着手 |
| 4 | 評価テスト・エクスポート | 未着手 |
| 5 | 分析ダッシュボード・ランキング・問題集管理 | 未着手 |

## セットアップ

### 1. Supabase プロジェクト

1. [Supabase](https://supabase.com) でプロジェクトを作成する。
2. **SQL Editor** で `supabase/migrations/20261208000000_init_schema.sql` の内容を実行する。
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

## 構成メモ

- Next.js 16 の **Cache Components** と **Partial Prefetching** を有効化している。
  セッション（Cookie）を読む部分は必ず `<Suspense>` の内側に置く（外に置くとビルドエラーになる）。
- `src/proxy.ts`（旧 middleware）がトークンの更新と未ログイン時のリダイレクトを行う。
  最終的な認可は `src/lib/auth/dal.ts` と DB の RLS が担う。
- `src/types/database.ts` はスキーマに合わせた手書きの型。プロジェクトに接続できる環境では
  `npx supabase gen types typescript --project-id <ref> --schema public > src/types/database.ts` で再生成できる。
