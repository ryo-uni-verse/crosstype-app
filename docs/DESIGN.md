# CrossType 設計書（Phase 0：着手前レビュー用）

対象：①ディレクトリ構成　②Supabase 初期スキーマ（RLS 含む）　③ローマ字複数入力判定エンジン

---

## 1. ディレクトリ構成案

Next.js（App Router）のバージョンは Phase 1 のセットアップ時点の最新安定版に固定する。Next.js 16 以降はリクエスト前処理ファイルが `middleware.ts` から `proxy.ts` に改名されているため、その命名に合わせる。Tailwind は v4（CSS ファーストの設定）、テストは Vitest と Playwright。

```
design-app/
├─ src/
│  ├─ app/                              # ルーティングのみ（薄く保つ）
│  │  ├─ layout.tsx                     # <html>、フォント、Providers（Audio/Toast）
│  │  ├─ globals.css                    # Tailwind v4 の @theme（教科カラー・slate 基調）と @media print
│  │  ├─ page.tsx                       # 公開トップページ
│  │  ├─ (auth)/
│  │  │  ├─ login/page.tsx
│  │  │  └─ signup/page.tsx
│  │  ├─ auth/callback/route.ts         # メール確認・OAuth のコールバック
│  │  ├─ auth/signout/route.ts          # 異常時の復旧用サインアウト
│  │  └─ (app)/                         # ログイン必須の領域（共通ナビ付き）
│  │     ├─ layout.tsx                  # ヘッダー／サイドナビ／レベル・XP バー
│  │     ├─ home/page.tsx               # ホーム（レベル・連続日数・教科）
│  │     ├─ play/
│  │     │  ├─ page.tsx                 # 教科・形式（学習/クイズ）・モード選択
│  │     │  └─ [mode]/page.tsx          # score-attack | precision | rpg | endless | weakness
│  │     ├─ test/
│  │     │  ├─ page.tsx                 # 評価テストの説明・同意・開始
│  │     │  ├─ run/page.tsx             # 厳格モードの受験画面
│  │     │  └─ result/[sessionId]/page.tsx   # 評価レポート（印刷・PNG・CSV）
│  │     ├─ dashboard/page.tsx          # データ分析（推移・レーダー・ヒートマップ）
│  │     ├─ ranking/page.tsx
│  │     ├─ sets/                       # オリジナル問題集
│  │     │  ├─ page.tsx
│  │     │  ├─ new/page.tsx
│  │     │  ├─ [setId]/edit/page.tsx
│  │     │  └─ import/page.tsx          # CSV/JSON の一括インポート
│  │     ├─ classes/                    # 教員：クラス管理・生徒の結果閲覧
│  │     └─ profile/page.tsx            # 表示名・称号・ミュート等の設定
│  ├─ components/
│  │  ├─ ui/                            # Button、Card、Dialog などの汎用部品
│  │  ├─ layout/                        # AppHeader、SideNav、SubjectBadge
│  │  ├─ typing/                        # TypingPanel、PromptCard、ComboMeter、LiveStats
│  │  ├─ keyboard/                      # VirtualKeyboard（指ガイド）、KeyHeatmap（SVG）
│  │  ├─ game/                          # MonsterStage、LevelUpToast、AchievementToast
│  │  ├─ charts/                        # Recharts ラッパー（WpmTimeline、GrowthChart、SkillRadar）
│  │  └─ report/                        # EvaluationSheet（印刷・画像化対象）
│  ├─ lib/                              # React に依存しない純粋なロジック（単体テストの主対象）
│  │  ├─ typing/
│  │  │  ├─ romaji/
│  │  │  │  ├─ table.ts                 # かな→ローマ字の候補表
│  │  │  │  ├─ normalize.ts             # カタカナ→ひらがな、全角→半角、記号
│  │  │  │  └─ graph.ts                 # かな列→ユニットグラフ（っ・ん の合成）
│  │  │  ├─ literal.ts                  # 英語・コード用（1文字ずつ。インデント・改行）
│  │  │  ├─ matcher.ts                  # 仮説集合（NFA）による判定エンジン
│  │  │  ├─ guide.ts                    # 表示用ローマ字・次キー・推奨指
│  │  │  └─ metrics.ts                  # WPM/KPM/正確率/コンボ/10 秒区間/レイテンシ
│  │  ├─ keyboard/layout.ts             # JIS/US 配列、キー座標、指割り当て
│  │  ├─ audio/sfx.ts                   # Web Audio のシンセ効果音（打鍵・ミス・コンボ・LvUP）
│  │  ├─ game/                          # xp.ts、achievements.ts、rpg.ts、modes.ts
│  │  ├─ evaluation/rank.ts             # ランク判定（SQL と同じ式。表示用）
│  │  ├─ export/                        # csv.ts（UTF-8 BOM）、image.ts（html-to-image）
│  │  ├─ import/                        # 問題 CSV/JSON のパースと検証（zod）
│  │  └─ supabase/
│  │     ├─ client.ts                   # ブラウザ用（@supabase/ssr）
│  │     ├─ server.ts                   # Server Component／Route Handler 用
│  │     └─ proxy.ts                    # セッション更新ヘルパー
│  ├─ stores/                           # Zustand（typingStore、settingsStore、sessionStore）
│  ├─ hooks/                            # useKeyCapture、useVisibilityGuard、useSfx
│  ├─ types/
│  │  ├─ database.ts                    # `supabase gen types` で生成
│  │  └─ domain.ts
│  └─ proxy.ts                          # 未ログイン時のリダイレクトとセッション更新
├─ supabase/
│  ├─ config.toml
│  ├─ migrations/                       # 20261208000000_init_schema.sql ほか
│  └─ seed/                             # 教科別の問題 JSON → seed.sql を生成
├─ tests/
│  ├─ unit/                             # Vitest（ローマ字エンジンは網羅テスト）
│  └─ e2e/                              # Playwright（ログイン → プレイ → 結果）
└─ docs/DESIGN.md
```

設計上のポイント：

- `lib/typing` は React にも DOM にも依存しない。打鍵ごとの判定はこの純粋関数のクラスで完結させ、React は「描画のスナップショット」を受け取るだけにする（後述 3-7）。
- `app/` は薄く保ち、画面ロジックは `components/` と `hooks/` に置く。こうしておくと、プレイ画面とテスト画面で同じ `TypingPanel` を、設定だけ変えて（厳格モード）使い回せる。

---

## 2. Supabase 初期スキーマ

実体は `supabase/migrations/20261208000000_init_schema.sql`。ローカルの PostgreSQL 16 に Supabase の `auth` スキーマとロールのスタブを用意して適用し、下記「検証済みの挙動」をすべて確認した。

### 2-1. テーブル

| テーブル | 役割 | 指定からの追加点 |
|---|---|---|
| `profiles` | ユーザー情報 | `last_played_on`（連続日数の計算用）、`show_in_ranking`（ランキング掲載を断る設定） |
| `classes` / `class_members` | **追加**。教員が参照できる生徒の範囲を決める | 参加コードで参加する |
| `achievements` | **追加**。実績・称号のマスタ | `is_title` が true のものだけ称号として装備できる |
| `user_achievements` | 獲得ログ | 獲得のきっかけになった `play_session_id` |
| `question_sets` | 問題集 | `created_by IS NULL` を公式シードとして扱う |
| `questions` | 個別問題 | `target_length`（打鍵文字数。生成列）、`sort_order`、romaji のときは `reading_kana` を必須にしてひらがなだけを許す CHECK 制約 |
| `evaluation_attempts` | **追加**。評価テストの受験記録 | サーバーが抽出した出題 ID、開始時刻（サーバー時刻）、状態 |
| `play_sessions` | プレイ履歴 | `correct_keys`、`questions_answered`、`first_try_correct`、`no_miss_questions`、`score`、`xp_gained` |
| `user_key_stats` | キー別の累積統計 | 平均は「合計 ÷ サンプル数」の生成列にし、加算だけで正確な平均を保つ |

### 2-2. セキュリティモデル

1. **全テーブルで RLS を有効化**し、さらに Supabase が既定で付ける `GRANT ALL` を取り消して、必要な権限だけを列単位で付け直す（二重の防御）。
2. **成績に効く値はクライアントから書かせない。** `play_sessions`、`user_key_stats`、`profiles.xp/level` には INSERT/UPDATE 権限を与えない。書き込み経路は `submit_play_session()`（SECURITY DEFINER）だけにする。
   - WPM、正確率、実効 WPM、ランク、XP は**サーバー側で計算**する。
   - 毎秒 25 打鍵を超える、時間が 0 以下、といったありえない値は拒否する。
3. **評価テストの出題はサーバー側で抽出する。** `start_evaluation_test()` が出題を `evaluation_attempts` に固定する。
   - 提出時の申告時間は「サーバーで測った経過時間 + 5 秒」と「制限時間 + 5 秒」を超えられない。
   - 同じ受験の再提出は拒否する。
   - 受け直す（気に入った問題が出るまでやり直す）と、前の受験が `abandoned` として残り、教員から見える。
   - 評価プールの問題は、生徒が直接 SELECT しても見えない。
4. **他人のデータ**
   - 生徒は自分のデータだけを見られる。
   - 教員は自分のクラスに所属する生徒のデータだけを見られる。
   - ランキングは `get_leaderboard()` が公開してよい列（表示名・レベル・称号・記録・`is_me`）だけを返す。他人の UUID は返さない。
5. **権限昇格の防止**
   - `role`、`xp`、`level` は本人でも更新できない。
   - 称号は「獲得済み、かつ称号として装備できるもの」しか設定できない（トリガーで検証）。
   - `classes.teacher_id` と `question_sets.created_by` は付け替えられない。
6. **教員への昇格**はサインアップ時には行わない（必ず `student` で作成される）。管理者が SQL か service role で変更する運用を想定。教員招待コード方式にしたい場合は Phase 1 で追加する。

### 2-3. 計算式（SQL とフロントで共通）

| 指標 | 式 |
|---|---|
| WPM | （正打鍵数 ÷ 5）÷ 分 |
| 正確率 | 正打鍵 ÷（正打鍵 + ミス）× 100（ローマ字の別解入力はミスに数えない） |
| **実効 WPM** | **WPM × (正確率/100)²** |
| XP | ⌊正打鍵/10 × (正確率)² × モード係数⌋（丁寧 1.3、RPG 1.2、苦手克服 1.2、エンドレス 1.1） |
| レベル | ⌊√(XP/50)⌋ + 1（Lv2 = 50、Lv5 = 800、Lv10 = 4050 XP） |

ランク判定は、実効 WPM と正確率の**両方**を満たした最上位のランクになる。

| ランク | 実効 WPM | 最低正確率 |
|---|---|---|
| S | 55 以上 | 97% |
| A | 42 以上 | 95% |
| B | 30 以上 | 92% |
| C | 18 以上 | 85% |
| D | それ以外 | ― |

閾値は高校生の一般的な分布（ローマ字で 150〜250 打鍵/分 ≒ 30〜50 WPM）を想定した初期値。

### 2-4. 検証済みの挙動（ローカル PostgreSQL 16）

- 生徒 → `role` や `xp` の UPDATE は拒否、`play_sessions` への直接 INSERT は拒否、評価プールの作成は拒否、公式問題集への問題追加は拒否、未獲得の称号の装備は拒否。
- 生徒 B から生徒 A の履歴と非公開の問題集は見えない。
- 教員：クラス作成前は生徒のデータを見られない。生徒が参加コードで参加した後は、その生徒のデータだけを見られる。
- 評価テスト：受け直すと前の受験が `abandoned` になる。`abandoned` の提出、経過時間を超える申告、再提出はいずれも拒否。
- キー統計の加算と平均レイテンシ、XP、連続日数、週間・総合ランキングの計算が正しい。

---

## 3. ローマ字複数入力判定エンジンの設計

### 3-1. 方式：「ユニットグラフ + 仮説集合（NFA）」

「かな 1 文字ごとに候補を列挙する」方式では、`しゃ` を `si`+`xya` と分けて打つ入力や、`っ` と `ん` のように次の文字に依存する規則で組合せが爆発し、取りこぼしが出やすい。そこで次の構造にする。

```
reading_kana ──normalize──▶ かな列 ──graph──▶ 位置 i ごとのユニット集合 units(i)
                                              ユニット = { かなの長さ len, ローマ字候補[] }

判定状態 = 仮説の集合 { (pos, unit, offset) }
キー k が来たら：各仮説を 1 文字進める。
  ・候補[offset] == k の仮説だけ残す
  ・ユニットを打ち終えた仮説は units(pos + len) の先頭に展開する
  ・残った仮説が 1 つ以上なら「正打鍵」、0 なら「ミス」（状態は変えない）
完了：pos == かな列の長さ に達した仮説が存在する
```

- `units(i)` には 1 文字のユニット（`し`）と 2〜3 文字のユニット（`しゃ`、`てぃ` など）の両方を入れる。こうすると `sha`、`sya`、`si+lya`、`shi+xya` などの分割入力がすべて自然に受理される。
- 仮説は `(pos, unitId, offset)` で重複を除くので、数個から十数個に収まる。1 打鍵あたりの計算量は O(仮説数) で、10 µs 程度を見込む。
- 英語・コードも同じ判定器を使う（1 文字ごとのユニット）。ゲームやモードの層は入力の種類を意識しなくてよい。

### 3-2. 文脈に依存する規則は「合成ユニット」で表す

| 対象 | 規則 | 実装 |
|---|---|---|
| **ん** | `nn`、`xn`、`n'` はいつでも可。**単独の `n`** は、次の入力が母音・`y`・`n`・`'` で始まらない場合だけ可（IME と同じ） | `units(i)` に「ん + 次のユニット X」の合成ユニットを入れる。ローマ字は `"n" + c`（c は X の候補のうち先頭が母音・y・n でないもの）。**文末の `ん` は `nn`/`xn`/`n'` だけ**になる |
| **っ** | `ltu`、`xtu`、`ltsu`、`xtsu` はいつでも可。**子音の重ね打ち**は、次のユニットの候補が子音（n 以外）で始まる場合だけ可 | 「っ + 次のユニット X」の合成ユニット。ローマ字は `c[0] + c`。`ch` 始まりには `t + c` も加える（`tchi`）。`っっか` は再帰的に `kkka` になる |
| ん + っ | `んっか` = `nkka` | 合成ユニットを再帰的に組み立てて対応（`units(i)` はメモ化） |

合成ユニットにすることで、「`n` を受理したのに次の文字が打てない」「`っ` を `s` で受理したのに次が `か`」といった**仮受理が起きない**。重ね打ちの子音は、次のユニットの候補と一体の 1 本の文字列として判定される。`nn` か `n` かの曖昧さも仮説集合の中で自然に解消されるので、先読みやタイマーは要らない。

### 3-3. 候補表の要点（`table.ts`）

- 揺れのある文字：し `si/shi/ci`、ち `ti/chi`、つ `tu/tsu`、ふ `hu/fu`、じ `zi/ji`、か・く・こ `ka/ca`・`ku/cu/qu`・`ko/co`、せ `se/ce`、ぢ `di`、づ `du`、を `wo`。
- 拗音：`しゃ` `sya/sha`、`ちゃ` `tya/cha/cya`、`じゃ` `ja/jya/zya`、`ちぇ` `che/tye/cye` など。
- 外来音：`てぃ` `thi`、`でぃ` `dhi`、`ふぁ` `fa/fwa`、`うぃ` `wi/whi`、`うぇ` `we/whe`、`くぁ` `qa/kwa`、`ゔ` `vu`。
- 小書き文字：`ぁぃぅぇぉ` `la/xa…`、`ゃゅょ` `lya/xya…`、`ゎ` `lwa/xwa`、`ゕゖ` `lka/xka`。
- 古文：`ゐ` `wyi`、`ゑ` `wye`（MS-IME 準拠）。
- 記号：`ー` → `-`、`、` → `,`、`。` → `.`、`・` → `/`、`！？` → `!?`。数字（年号など）はそのまま入力する。
- 受理しない入力：IME で別の文字になるもの（例：`んな` を `nna` と打つと `んあ` になるため、`んな` には `nnna` が必要）。

### 3-4. 表示用ローマ字と次キーのガイド

- 表示するローマ字は「現在生きている仮説のうち最優先のもの」の残り + 以降の位置の最優先経路（DP でキャッシュ）。
- 優先度の決め方：
  1. ユーザーの打ち方の癖（例：一度 `shi` と打ったら以後は `sh` 系を表示。かなごとに localStorage に学習）
  2. 候補表での順序
- 打ち方が変わったときは、その単語の残りの表示だけを再計算する。
- ん の表示は、初期設定では常に通用する `nn` にする（設定で「`n` で足りるときは `n`」に切り替え可能）。
- 次キー = 表示ローマ字の次の 1 文字 → `keyboard/layout.ts` でキー座標・担当指・Shift の要否に変換し、仮想キーボードに渡す。

### 3-5. 英語・コードモードのエッジケース

- 大文字小文字は厳密に区別する。判定は `KeyboardEvent.key`（実際に入力された文字）で行い、JIS/US の配列差を吸収する。ヒートマップの位置は `code` と配列設定で決める。
- 改行は `Enter` で入力する。Python のインデントは「スペース 4 個」と「Tab 1 回」のどちらでも受理する合成ユニットにする。改行後のインデントを自動で入力するオプションも用意する（エディタ風）。
- インポート時に正規化する文字：`’‘“”` → `'"`、`–—` → `-`、改行しないスペース（NBSP）→ 通常のスペース、全角英数字 → 半角。
- 英文は連続スペースを 1 つにまとめる。コードはまとめない。

### 3-6. 入力イベントの扱い

- `keydown` を window で受け取る。`isComposing` が true、または `key === 'Process'`（IME が有効）のときは、判定せずに「半角英数に切り替えてください」と警告する。
- 修飾キーだけの押下と、キーの押しっぱなしによる自動リピート（`repeat`）は無視する。CapsLock は `getModifierState` で検出し、ローマ字モードでは小文字に直したうえで警告する。
- Backspace は使わない（タイピングゲームの慣例）。プレイ中は Space、`'`、`/` などの既定動作を抑止する。

### 3-7. 計測とレンダリング負荷

- 時刻は `event.timeStamp`（高精度な単調時計）を使う。
- キーごとのレイテンシ = 直前の正打鍵からの経過時間。各問題の最初のキーは「初動反応時間」として別に集計する。3 秒を超えるものは中断とみなし、平均から除外する。
- ミスは「期待されていたキー」に記録する（ヒートマップ用）。実際に押されたキー（誤打の傾向分析用）は Phase 5 の分析で必要になった時点で追加する（現状のスキーマには保存先がない）。
- 10 秒ごとの区間に正打鍵数を集計し、区間 WPM を出す（`time_series_wpm`）。
- エンジンは React の外に置く（`PracticeSession` が `TypingMatcher` と `MetricsRecorder` を保持）。
  打鍵ごとに Zustand の vanilla ストアへ表示用の小さなスナップショット（打った部分・残り・次のキー・コンボなど）を流し、各コンポーネントはセレクタで必要な値だけ購読する。
  WPM・正確率などの重い集計は 250ms 間隔でだけ再計算する。ミス時の揺れは Web Animations API で ref の要素に直接かける（再マウントしない）。
  実測では、この構成で 1 打鍵あたりの再描画は入力表示と仮想キーボードのみに収まったため、当初案の「ref で DOM を直接書き換える」方式は採らなかった。

### 3-8. テスト戦略（Vitest）

- **網羅テスト**：候補表のすべてのユニットについて、すべての候補をミス 0 で打ち切れること。
- **プロパティテスト**：ランダムなかな列について、各位置でランダムに選んだ候補をつなげた文字列を打つと、ミス 0 で完了すること。
- **既知の境界ケース**：`きっぷ`、`ほんや`（`nn` が必須）、`かんい`、`ほんき`（`n` で可）、`まっちゃ`（`mattya`/`maccha`/`matcha`）、`いっっか`、`ゐる`、`あっ`（文末の っ）、`1192ねん`、`コード`（カタカナを正規化）。
- **否定ケース**：`んな` に対する `nna`、`っか` に対する `ska`、文末の `ん` に対する `n`。

---

## 4. 決定事項（Phase 1 着手時に確定）

| # | 項目 | 決定 |
|---|---|---|
| 1 | 教員の閲覧範囲 | 自分のクラスに参加している生徒のデータだけを閲覧できる。1人の教員が複数のクラスを作成できる |
| 2 | 教員権限の付与 | 管理者が SQL で `profiles.role` を変更する（README に手順を記載） |
| 3 | ランク閾値 | 2-3 の初期値で確定 |
| 4 | 古文単語 | 問題文に歴史的仮名遣い（例: けふ）を表示し、そのまま入力させる（kefu）。現代仮名遣いの読みは `explanation`（解説欄）に記載する。`reading_kana` の CHECK 制約は ゐ・ゑ を含むひらがな全域を許可済み |
| 5 | ログイン方法 | Phase 1 はメール＋パスワードのみ。`/auth/callback` は PKCE の `?code=`（OAuth と共通）と `?token_hash=` の両方を処理するので、Google ログインは `signInWithOAuth` を追加するだけで同じ受け口を使える |

### Phase 1 で確定したルーティング

- `/` は公開のトップページ（静的）。ログイン後のホームは `/home`。
- `/login` と `/signup` はログイン済みなら `/home` へ、保護ページは未ログインなら `/login?next=…` へ（`src/proxy.ts`）。
- `?next=` は同一オリジンの相対パスだけを許可する（オープンリダイレクト対策。`safeNextPath`）。
- `/auth/callback` と `/auth/signout` は `src/app/auth/` に置く（ルートグループ外）。
