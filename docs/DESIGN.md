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
- エンジンは React の外に置く（`GameSession`〔`src/lib/game/session.ts`〕が `TypingMatcher` と `MetricsRecorder` を保持）。
  打鍵ごとに Zustand の vanilla ストアへ表示用の小さなスナップショット（打った部分・残り・次のキー・コンボなど）を流し、各コンポーネントはセレクタで必要な値だけ購読する。
  WPM・正確率などの集計と、時間で進む規則（制限時間・モンスターの攻撃）は 100ms 間隔の時計（`useGameClock`）でだけ進める。ミス時の揺れは Web Animations API で ref の要素に直接かける（再マウントしない）。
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

---

## 5. プレイモードとゲーミフィケーション（Phase 3）

マイグレーション: `supabase/migrations/20261209000000_phase3_gamification.sql`（Phase 0 のファイルは変更しない）。

### 5-1. モードの規則（`src/lib/game/`）

| モード | 終了条件 | 得点 | クリア（`play_sessions.cleared`） |
|---|---|---|---|
| 計測 | 制限時間 60 / 120 秒（問題は巡回） | 1 打鍵 10 点 × コンボ倍率（10 コンボごとに +0.1、最大 2.0）＋ 1 問 50 点（ノーミス +50） | なし |
| 丁寧 | 出題数を打ち切る／ライフ（1・3・5）がなくなる | 1 打鍵 10 点、1 ミス −100 点（0 未満にしない）、ノーミス +100 | ライフを残して完走 |
| RPG バトル | モンスターの HP が 0（勝利）／自分の HP が 0（敗北） | 与ダメージ × 10 | 討伐 |
| エンドレス | Esc（時間無制限・問題は 1 周ごとに並べ替えて巡回。DB の上限 2 時間で自動終了） | 1 打鍵 10 点 | なし |
| 苦手克服 | 出題数（15 問）を打ち切る | 1 打鍵 10 点 | なし |

RPG バトル（`rpg.ts`）:

- 攻撃力 = 直近 3 秒の KPM ÷ 100（1.0〜3.0）。10 コンボごとの打鍵はクリティカル（3 倍）。1 問打ち終えると攻撃力 × 5 の追加ダメージ。
- モンスターは教科ごと（墨染めスライム・証明ゴーレム・スペルドラゴン・フラスコキメラ・埴輪ナイト・バグワーム。教科混合はカオスキューブ）。
- 強さ: やさしい HP 120・9 秒ごとに 10、ふつう HP 220・8 秒ごとに 10、つよい HP 350・7 秒ごとに 12。ミス 1 回ごとに 3 の反撃。

### 5-2. 出題形式（学習 / クイズ）

- **学習（表示打ち）**: 用語・読み・ローマ字・解説を表示。
- **クイズ（想起打ち）**: 定義（`prompt_hint`）だけを表示し、答えを思い出して打つ。ヒントは 4 段階（なし → 文字数と 1 文字目 → 前半 → 全部）。Enter キーかミス 3 回ごとに 1 段階進む。答えを全部見せるまではキーのガイドを出さない。
- クイズで答えを見せる前のミスは「思い出せなかった」ものなので、キー別統計（ヒートマップ用）には数えない。
- **初回正答** = ヒントなし・ミスなしで答えた問題。打ち終えた後に答えと解説を表示する。
- コードの問題とヒントのない問題は、クイズ形式でも表示打ちで出題する（クイズにできる問題が 1 つもない問題集ではクイズ形式を選べない）。

### 5-3. 保存（`submit_play_session` の拡張）

- 入力検証を追加: `max_combo`・`questions_answered` ≦ 正打鍵、`first_try_correct`・`no_miss_questions` ≦ 解答数、区間 WPM の要素数 ≦ 時間 / 10 + 1、配列の大きさの上限。クライアント側でも同じ範囲を zod で検証する（`src/lib/game/payload.ts`）。
- `cleared` は RPG と丁寧モードだけ記録する。RPG の討伐は「10 打鍵以上・正確率 70% 以上」でなければ認めない。
- **討伐ボーナス XP = 正打鍵 ÷ 4（上限 30）**。固定値だと「やさしい」を数秒で倒す周回で XP を稼げるため、打った量に比例させた。
- 問題ごとの成績 `user_question_stats`（出題数・ミス・定着していない回数・クイズの初回正答数）をマージする。同じ問題の複数回の出題は 1 行にまとめてから加算する。
- 1 打鍵もしていない・1 秒未満のプレイは保存しない。

### 5-4. 実績・称号

`achievements` に 24 件（うち称号 15 件）。判定は `submit_play_session` の中で行い、新しく獲得したものを返す（クライアントからは付与できない）。

| 分類 | 実績（★ = 称号） |
|---|---|
| 継続 | はじめの一歩、三日坊主卒業（3 日連続）、★継続は力なり（7 日連続）、★習慣の達人（30 日連続） |
| レベル | 見習いタイピスト（Lv5）、★一人前のタイピスト（Lv10）、★タイピングマスター（Lv20） |
| 技能 | ★正確無比（100 打鍵以上で正確率 100%）、★精密機械（丁寧モード 200 打鍵以上・98% 以上）、百連撃（100 コンボ）、指先の風（実効 WPM 40）、★疾風の指（実効 WPM 60） |
| 成長 | ★成長の証（最初の 3 回の平均実効 WPM から +20%） |
| モード | モンスターハンター（RPG 初勝利）、★歴戦の勇者（RPG 10 勝）、★不屈の探究者（エンドレス 1 回 100 問）、★完全想起（クイズ 10 問以上を全問初回正答）、弱点ハンター（苦手克服 10 回） |
| 教科 | ★国語・数学・英語・理科・地歴公民・情報の達人（その教科を累計 150 問以上・正確率 90% 以上） |

称号はプロフィール画面で装備し、ヘッダーとランキングに表示される（装備できるのは獲得済みの称号だけ。DB のトリガーでも検証）。

### 5-5. 苦手克服モードの出題（`weakness.ts`）

1. **ミス率が高いキー**: ミス ÷（打鍵 + ミス + 10）の上位 6 キー（ミス 2 回以上）。分母の +10 で、打鍵数が少ないキーが偶然の 1 ミスで上位に来ないようにする。
2. **反応が遅いキー**: サンプル 10 以上で、平均レイテンシが自分の中央値の 1.15 倍以上の上位 6 キー。
3. **間違えた用語**: `user_question_stats` の「定着していない回数 ÷ 出題数」が高い順。
4. 15 問のうち最大で半分を 3 から、残りを「苦手キーの重み ÷ √打鍵数」が高い問題（上位 3 倍の候補からランダム）から選ぶ。データがなければランダム。

## 6. 評価テスト（Phase 4）

マイグレーション: `supabase/migrations/20261210000000_phase4_evaluation.sql`。画面は `/test`（受験）と `/test/result/[attemptId]`（評価レポートシート）。

### 6-1. 出題（公平なランダム抽出）

- 出題プール: `supabase/seed/questions/test-pool-*.json`（6 教科・122 問、`is_official_test_pool = true`・非公開）。各教科に難易度 1〜5 がそろい、全体の かな : 英字 ≒ 1 : 1。生徒は RLS によりプールを直接読めない。
- `start_evaluation_test`（Phase 0）が受験ごとに「難易度 × 入力種別」の組ごとにランダム順位を付け、順位 → 難易度 → 種別 の順に並べて固定する。どの受験でも先頭から 10 問ごとに 難易度 1〜5 × かな/英字 が 1 問ずつ並ぶので、どこまで打てたかに関係なく難易度・文字数・かな/英字比率が揃う。
- 出題は受験記録（`evaluation_attempts.question_ids`）に固定され、クライアントは並べ替えない。受け直すと前の受験は `abandoned`（中断）として残り、担任も確認できる。

### 6-2. 厳格モード

| 項目 | 挙動 |
|---|---|
| キーボードガイド・設定変更 | 出さない（設定にかかわらず） |
| 一時停止 | なし。Esc は「終了して提出」の確認（その間も時間は進む） |
| 終了 | 時間切れ・全問終了・提出の確認で自動提出 |
| 画面離脱 | `visibilitychange`（タブ切り替え・最小化）と `window.blur`（別ウィンドウ）を 1 回の離脱として数え、離れた瞬間に `log_evaluation_event` でサーバー時刻つきで記録。復帰時に離れていた時間も記録 |
| ページを閉じる | `beforeunload` で確認。閉じた受験は未提出のまま残り、次の受験開始時に「中断」になる |

離脱回数は「クライアント申告」と「サーバー記録（`leave_count`）」の大きい方を `play_sessions.tab_blur_count` に保存する。離脱ログ（`events`）は提出後・制限時間 + 30 秒以降は追記できない。

### 6-3. 提出（`submit_evaluation_test`）

- 速度・正確率・ランクの計算と妥当性検証は `submit_play_session` に任せる（申告時間 ≦ サーバー計測の経過時間 + 5 秒 かつ ≦ 制限時間 + 5 秒）。教科は受験時のものに固定。
- 評価テストの `play_sessions` はこの関数経由でしか作れない（`play_sessions` の BEFORE INSERT トリガーが、トランザクション内だけ有効な設定値で経由を判定）。
- 問題別結果（正打鍵・ミス・所要時間・完了）は、出題した問題のものだけを出題順に `evaluation_attempts.question_results` に保存する。

### 6-4. ランクとレポート

- ランク: 実効WPM（= WPM × (正確率 ÷ 100)²）と正確率の**両方**を満たした最上位（S 55/97・A 42/95・B 30/92・C 18/85・D それ以外）。レポートには基準表・各基準の達否・計算式・1 つ上のランクまでの差を載せる（`src/lib/evaluation/rank.ts`、DB の `compute_eval_rank` と同値をテストで確認）。
- レーダー（各 0〜100、保存済みの記録だけから計算するので担任が後から見ても同じ値。`radar.ts`）:

| 軸 | 計算 |
|---|---|
| 速度 | 実効WPM ÷ 60 × 100 |
| 正確性 | (正確率 − 80) × 5 |
| 持久力 | 後半 1/3 の平均 WPM ÷ 前半 1/3 の平均 WPM × 100（10 秒区間が 3 つ以上） |
| 安定性 | (1 − 10 秒ごとの WPM の標準偏差 ÷ 平均) × 100 |
| 難問対応 | 難易度 4 以上の問題での正確率を正確性と同じ式で |

- `get_evaluation_report`（本人・担任のみ。それ以外は null → 404）が氏名・クラス・結果・問題文つきの問題別結果・離脱ログをまとめて返す。問題文は提出済みの受験だけ返す。

### 6-5. エクスポート

- **CSV**: UTF-8（BOM 付き）・CRLF。概要・ランクの根拠・レーダー・問題別結果・時系列・離脱ログ。`= + - @` で始まる文字列は先頭に `'` を付けて数式として実行されないようにする（`csv.ts`）。
- **印刷 / PDF**: `@media print` で A4・ナビゲーションとボタンを非表示（`.no-print`）。ブラウザの印刷ダイアログから PDF 保存。
- **PNG**: `html-to-image` でレポートシートを 2 倍解像度で画像化。
- ファイル名は `crosstype-report-YYYYMMDD-HHmm-<受験IDの先頭8桁>`（日本語のファイル名を無視するブラウザがあるため ASCII のみ）。

## 7. 分析・ランキング・問題集管理（Phase 5）

マイグレーション: `supabase/migrations/20261211000000_phase5_analytics.sql`。
新しい集計関数はすべて **SECURITY INVOKER**（RLS がそのまま効く）。本人・担任以外の行は返らないので、関数ごとの権限チェックを重ねる必要がない。

### 7-1. DB 関数

| 関数 | 内容 |
|---|---|
| `get_leaderboard(mode, subject, period, limit, class_id)` | 50 正打鍵以上・評価テスト以外のプレイの自己ベスト。`period = 'weekly'` は今週（日本時間の月曜 0 時から）。`class_id` は参加者か担任のときだけ有効 |
| `get_daily_progress(user_id, days)` | 日本時間の日付ごとの合計（20 打鍵以上のプレイ）と、その日の自己ベスト |
| `get_subject_mastery(user_id)` | 教科ごとの公式練習問題の総数・取り組んだ問題数・取り組み回数・ミスのあった回数 |
| `get_class_overview(class_id)` | 担任のみ。生徒ごとのレベル・最終プレイ・7 日間の量・自己ベスト・直近の正確率・最新の評価テスト |
| `save_question_set(set_id, questions)` | 自分の問題集の問題を一括保存（既存の ID は更新・新規は追加・消えたものは削除、配列順に `sort_order`）。500 問まで |

制約 `question_sets_pool_not_public`: 評価テスト用プールは公開できない。

### 7-2. ダッシュボードの指標（`src/lib/analytics/`）

| 指標 | 計算 |
|---|---|
| 日次・週次の WPM・正確率 | 期間内の合計正打鍵 ÷ 合計時間（プレイごとの平均ではない）。週は月曜始まり |
| 移動平均 | 直近 7 期間（日次）/ 4 期間（週次）の単純移動平均。比較系列としてスレートの破線で描く |
| 前回比・初回比 | (最新 − 基準) ÷ 基準 × 100 |
| 立ち上がり | 序盤 1/3 の平均 WPM ÷ 全体平均 × 100 |
| 中盤の安定性 | (1 − 中盤 1/3 の標準偏差 ÷ 平均) × 100 |
| 終盤の疲労度 | (中盤 1/3 の平均 − 終盤 1/3 の平均) ÷ 中盤 1/3 の平均 × 100 |
| 総合レーダー | 速度・正確性は評価テストと同じ式（直近 20 回を打鍵数で加重平均）、持久力は「後半 1/3 ÷ 前半 1/3」の平均、教科別習熟度は取り組んだ教科の習熟度の平均 |
| 教科別習熟度 | カバー率（取り組んだ公式問題 ÷ 公式問題）× 50 + 定着率（ミス・ヒントなしで打てた回数 ÷ 取り組み回数）× 50 |
| ヒートマップ | Shift の有無は同じ物理キーにまとめる。10 打鍵未満のキーは「データ不足」。色は単色（青）の 13 段階、上限は 95 パーセンタイル。色だけに頼らないよう苦手キーの上位を文字でも表示 |

### 7-3. CSV（生データ）

いずれも UTF-8（BOM 付き）・CRLF・1 行 1 件の縦持ち。日時は `+09:00` 付きの ISO 8601。`/dashboard/export?kind=sessions|series|keys[&student=]`、クラスの概況は `/classes/<id>/export`（担任のみ、それ以外は 404）。

### 7-4. 問題集の管理

- 作成は `/sets`、編集は `/sets/<id>`（作成者のみ）。保存はメタ情報の更新 → `save_question_set` の順。
- 入力の検証はクライアントとサーバーで同じ `validateDraft`（`src/lib/sets/question.ts`）。読みはカタカナをひらがなにし、実際にタイピングエンジンでグラフを作れるかまで確かめる。
- 難易度は空欄なら打鍵数から自動（シード生成と同じ `autoDifficulty`、テストで一致を確認）。
- CSV の見出しは英語（`display_text,reading_kana,input_type,prompt_hint,explanation,difficulty`）・日本語のどちらでもよい。書き出し時に数式よけで付けた先頭の `'` は読み込み時に外す。JSON はシードと同じ形なので、書き出した問題集をそのまま `supabase/seed/questions/` に置ける。

## 8. アカウント・管理・CI（Phase 6-A）

方針: 生徒を個人として特定できる情報をできるだけ持たない。メールアドレスを集めず、学校が配るログインIDとニックネームだけで使えるようにする。

### 8-1. ロール

| ロール | できること |
|---|---|
| student | プレイ・評価テスト・自分の分析・退会 |
| teacher | 上記 ＋ クラス作成・生徒アカウントの発行/再発行/削除・担任クラスの生徒の閲覧 |
| admin | 上記 ＋ 全利用者の一覧・ロール変更・教員アカウントの作成・公式問題集の編集・監査ログ |

- `is_teacher()` は admin も真。生徒データの RLS（`is_teacher_of`）は管理者にも広げない（管理者も自分のクラスの生徒だけ）。
- `can_manage_user(p_user)`: 自分以外で、管理者なら誰でも／教員なら自分のクラスの生徒。秘密鍵を使う操作の前に、必ず利用者自身のセッションでこれを確かめる。

### 8-2. ログインID

- 形式 `年度-クラス-番号`（例 `26-1a-07`）。クラスに「ログインIDの頭」（`classes.login_prefix`、一意）を設定し、出席番号の範囲（`1-40, 45`、最大 60 人）を入力して発行する。
- Supabase Auth には `<ID>@students.invalid` で作る（RFC 2606 の `.invalid`。メールは決して送られない）。入力は NFKC・小文字化・ダッシュの正規化をするので、全角でもログインできる。
- `app_metadata`（秘密鍵でしか書けない・JWT に載る）に `login_id`・`issued_class_id`・`must_change_password` を持つ。トリガー `apply_issued_account` が `profiles.login_id`・仮ニックネーム `プレイヤーNNNN`・クラス所属を作る（GoTrue は app_metadata を後の UPDATE で書くので insert or update で動かし、2 回目以降は何もしない）。
- 仮パスワード: 10 文字（紛らわしい文字を除いた英小文字＋数字、両方を必ず含む）。発行直後だけ画面に表示し、配布票の印刷・CSV を手元で作る（サーバーには平文を残さない）。
- `must_change_password` の間は、プロキシ・`requireUser()`・ログイン処理が `/account/setup` に送る。設定が済むとサーバーが印を外してセッションを更新する。

### 8-3. ニックネーム

- 1〜30 文字。数字だけ・ログインIDを含む名前は不可。教員は「ニックネームを初期化」で `プレイヤーNNNN` に戻せる。

### 8-4. パスワードの再設定

- 生徒: 教員が再発行（新しい仮パスワード → 次回ログインで再設定）。「パスワードを忘れた」にログインIDを入れると先生への依頼を案内する。
- 教員・管理者: メールの再設定リンク → `/account/password`。応答はアカウントの有無にかかわらず同じ文言。

### 8-5. 削除

- 退会（本人）: パスワード確認＋同意チェック。最後の管理者は退会できない。`auth.users` を消すと学習記録も cascade で消える。
- 教員による削除・年度末の一括削除: `class_deletion_plan` で「このクラスにしか所属しない生徒」だけアカウントを削除し、ほかは外すだけ。全件成功したらクラスも削除。

### 8-6. 監査ログ（`audit_logs`）

- 発行・再発行・削除・一括削除・退会・ロール変更・教員作成・ニックネーム初期化を、実行者・件数・詳細（パスワードは含めない）とともに記録。閲覧は管理者のみ、書き込みは秘密鍵のみ。

### 8-7. 教員アカウントの作成

- 管理者が管理画面で作成。招待メールではなく仮パスワード（12 文字）を画面に表示し、初回ログインで変更させる（メールテンプレートや SMTP の設定に依存しない）。

### 8-8. CI とテスト

- GitHub Actions: 型チェック・lint・Vitest・ビルド／Supabase CLI で DB を立てて型の差分確認・Playwright e2e（`tests/e2e/`）。
- e2e はテスト用アカウントを秘密鍵で作り、終わったら削除する。DB を共有するので直列実行。

## 9. 評価の公正さ（Phase 6-B）

### 9-1. 練習スコアの検証
- `start_play_session()` がプレイ開始（`play_starts`）を記録して ID を返す。クライアントはゲーム開始と同時に取得し、保存時に `play_token` として送る。
- `submit_practice_session(p)` が唯一の保存口。ID が本人のもので未使用か、`duration_sec ≦ now() - started_at + 5 秒` かを確かめてから `submit_play_session` を呼ぶ（`submit_play_session` は authenticated から直接実行できなくした）。
- 3 時間より古い開始記録は次の開始時に片付ける。

### 9-2. ランキングの確認
- `play_sessions.ranking_status`: `ok` / `flagged`（実効WPM 150 超で自動）/ `excluded`（教員・管理者が除外）。ランキング（`get_leaderboard`）は `ok` だけを対象にする。
- `set_ranking_status(session, 'ok'|'excluded', note)`: `can_manage_user(記録の持ち主)` が真のときだけ。操作は `audit_logs`（review_record）に残す。
- `list_ranking_reviews('flagged'|'excluded')`: 自分が管理できる利用者の記録だけ。

### 9-3. 評価テストの実施回
- `evaluation_exams`: class_id・title・subject・time_limit_sec（60/180/300）・opens_at・closes_at（60 日以内）・max_attempts（1〜3）・score_policy（best/last）。RLS: 担任が作成・変更・削除、クラスの生徒は閲覧。
- `start_exam_attempt(exam)`: クラスの生徒か・受験期間内か・始めた回数 < max_attempts か（advisory lock で同時開始も防ぐ）を確かめ、`start_evaluation_test` で出題して `exam_id` を付ける。
- `get_exam_results(exam)`: 担任のみ。生徒ごとに評定に使う 1 件（best = 実効WPM 最高、last = 最後の提出）と、受験回数・印を返す。
- 受験期間の入力は日本時間（datetime-local を +09:00 として解釈）。

### 9-4. 不審な受験の印（`evaluation_attempts.flags`）
| 印 | 条件 |
|---|---|
| leave | 画面離脱 3 回以上 |
| paste | 貼り付けの試み（paste イベント・Ctrl/⌘+V を `log_evaluation_event('paste')` でサーバー時刻とともに記録。入力には使えない） |
| mechanical | 1〜5000ms の打鍵間隔が 50 以上あり、変動係数（標準偏差 ÷ 平均）が 0.15 未満 |
| synthetic | `isTrusted = false` のキー入力（入力には使わず数だけ送る） |
| speed | 実効WPM 150 超 |

- 印は提出時（`submit_evaluation_test`）に計算して保存する。減点はせず、成績一覧・レポート（担任が見るときだけ）に表示する。

## 10. 記憶の定着（Phase 6-C）

### 10-1. データ
- `user_question_stats` に `srs_stage`（0〜5、0 = 未学習）・`srs_due_on`（次の復習日、日本時間の日付）・`srs_reviewed_on` を追加。
  既存の行は段階 1・復習日 = 最後に打った日（JST）+ 1 で埋めた。
- `questions.unit`（「科目 > 単元」、60 文字まで）。`save_question_set` と CSV / JSON の読み書きが対応。
- `play_mode` に `review` を追加（enum の追加は同一トランザクションで使えないため別の migration）。

### 10-2. 段階の更新（`apply_srs`、`submit_practice_session` の中だけで実行）
- 対象: その回に打った問題。問題ごとに「失敗 = ミスあり・ヒントあり・途中終了のいずれか」を判定。
- クイズの対象は `input_type <> 'code'` かつヒント（定義）がある問題。それ以外は学習形式と同じ扱い。

| 条件 | 結果 |
|---|---|
| クイズで失敗 | 段階 1・復習日 = 今日 + 1 |
| クイズで成功（未学習・復習日なし・復習日 ≦ 今日） | 段階 + 1（最大 5）・復習日 = 今日 + 間隔（1/3/7/14/30 日） |
| クイズで成功（復習日前） | 変更なし（詰め込みで段階を上げない） |
| 学習形式で未学習の問題 | 段階 1・復習日 = 今日 + 1 |
| 学習形式でそれ以外 | 変更なし |

- 結果（問題・新旧の段階・復習日・あと何日か）を保存結果の `srs` で返し、結果画面に表示する（日数は SQL で計算し、描画中に現在時刻を使わない）。
- authenticated からは直接実行できない（`submit_practice_session` が検証後に呼ぶ）。

### 10-3. 今日の復習（`get_review_queue(subject, limit = 20)`）
- 復習日 ≦ 今日の問題を復習日・段階・最後に打った日時の順に並べ、残りを未学習の問題（公式・公開・評価テスト用プール以外・クイズ対象）からランダムに補う。
- 1 回 1〜50 問（既定 20）。モードは常にクイズ・時間無制限。

### 10-4. 集計
- `get_retention_summary(user)`（invoker）: 教科ごとに母数（公式の公開問題 ∪ 段階 1 以上の問題）・段階 0〜5 の数・今日の復習数。教員は RLS で担任の生徒のものだけ読める。
- `get_class_retention(class)`（definer）: 担任または管理者だけ。教科ごとに公式問題数・生徒数・定着（段階 5）の延べ数・途中（1〜4）・今日の復習数。

### 10-5. 問題データ
- 単元の付与と追加（372 問、計 706 問）: 情報I（85）・英語（単語 50・熟語 30・例文 20）・歴史総合（79）・数学（31）・理科（47）・地理（30）。
- seed.sql は削除→再挿入をやめ、`on conflict (id) do update` と「JSON にない問題だけ削除」に変えた（再実行で学習記録が消えない）。

## 11. 公開と品質（Phase 6-D）

### 11-1. セキュリティヘッダー（`src/lib/security/headers.ts`）
- `next.config.ts` の `headers()` で全ページに付ける: CSP・X-Frame-Options・X-Content-Type-Options・Referrer-Policy・Permissions-Policy・HSTS・COOP。`X-Powered-By` は出さない。
- CSP は nonce なし（nonce は全ページの動的描画が必要で、Cache Components / Partial Prerendering と両立しない）。
  `script-src 'self' 'unsafe-inline'`、`connect-src` は自サイトと `NEXT_PUBLIC_SUPABASE_URL`（https / wss）だけ、`frame-ancestors 'none'`、`object-src 'none'`、`form-action 'self'`。
- 公開手順は `docs/DEPLOY.md`。関数のリージョンは `vercel.json` で東京（hnd1）。

### 11-2. アクセシビリティ
- 表示の設定（`src/lib/a11y/display.ts`・`src/stores/display-store.ts`）: localStorage `crosstype:display` に保存し、`<html data-font data-motion>` に反映。
  最初の描画の前にインラインスクリプトで反映して、文字サイズが一瞬変わるのを防ぐ（Next.js の Preventing Flash の方式）。文字サイズは html の font-size（112.5% / 125%）で、rem で組んだ画面全体が拡大される。
- 動きを減らす: CSS（`prefers-reduced-motion` と `data-motion="reduce"`）に加えて、Web Animations API の揺れ（ミス・RPG の被弾）も `prefersReducedMotion()` で止める。
- 読み上げ（`src/lib/a11y/announce.ts`・`TypingAnnouncer`）: 2 つの要素を交互に使うライブリージョン（同じ文でも読ませる）。
  出題・答え合わせ・ヒントは polite、ミスは assertive（設定で ON のとき）。1 打鍵ごとには読み上げない。クイズの出題文には答えを含めない。
- axe-core（`@axe-core/playwright`）で WCAG 2.1 A / AA を検査。見つかった違反（薄い文字色 text-slate-300/400、白文字の amber-600 ボタン、dl の構造、薄くした実績カード）は修正済み。

### 11-3. タブレット
- `useTouchOnly()`: `(pointer: coarse)` かつ `(any-pointer: fine)` でない端末で、まだキー入力がないとき true（外付けキーボードがあるかはブラウザから分からないため、キーを押したら消す）。
- 項目数が多い HUD は `repeat(auto-fit, minmax(6.25rem, 1fr))` で並べ、縦向き・文字サイズ大でも 1 つだけはみ出さないようにした。
- e2e の tablet プロジェクト（iPad 第 7 世代・横向き 1080×810、縦 810×1080 も確認）。

### 11-4. 性能（`docs/PERFORMANCE.md`）
- RLS を `is_teacher_of(user_id)`（行ごとの関数）から `user_id in (select my_student_ids())`（1 回だけ求める集合）に変更。閲覧範囲は同じ。
- `get_daily_progress` / `get_subject_mastery` を plpgsql にして、利用者 ID を変数に入れてから検索（RLS より先に索引で絞れる）。
- `get_leaderboard` は利用者ごとに部分索引 `play_sessions_best_idx` から自己ベストを 1 件取る形にした（結果は旧版と同一）。
- 生徒 1,000 人・プレイ 10 万件で、最も遅い処理が 2.9 秒 → 0.12 秒。


## 12. 問題データの土台（Phase 7-A）

目的: 学習指導要領の全科目の問題を「教科 › 科目 › 単元」に沿って登録し、先生（教科担当）の確認を経て公開できるようにする。
7-A は DB とデータ形式だけを変え、画面の大きな変更は 7-B（管理画面）・7-C（生徒画面）で行う。データ形式の詳細は `docs/QUESTION_DATA.md`。

### 12-1. 公式問題集の判定（不具合の修正）
- これまで「公式」は `question_sets.created_by is null` で判定していた。`created_by` は先生のアカウント削除で null になる（on delete set null）ため、
  削除した先生の問題集が公式扱いになり、管理画面の公式一覧・定着率／習熟度の母数・今日の復習の新しい問題に混ざっていた。
- `question_sets.is_official`（既存の created_by is null の問題集を true にして移行）で判定するよう、RLS・`can_edit_set`・`save_question_set`・
  `get_review_queue`・`get_retention_summary`・`get_class_retention`・`get_subject_mastery` と画面の読み込みを直した。
- 作成者が消えた問題集（created_by is null・is_official = false）は「作成者なし」として管理者が引き継いで編集・削除できる。公式にはならない。

### 12-2. 科目・単元マスタ（`courses` / `units`、`supabase/seed/curriculum.json`）
- 科目 37: 国語 6・数学 6・英語 4 分野（語彙・熟語と会話表現・文法・構文と例文）・理科 9・地歴公民 8・情報 2・教科横断 2（語彙・説明テンプレート）。
- 単元は学習指導要領の大項目（≒教科書の章）、小単元（parent_id）は節。2 段まで（トリガーで検査）。ID は `科目ID.名前`（例 `phys-basic.motion`）で、変えない。
- 教科 `subject_code` に `cross`（教科横断）を追加。評価テスト・実施回の教科には出さない（`EVALUATION_SUBJECTS`）。
- 誰でも（ログイン済みなら）読める。書き込みは seed（7-B で管理画面）だけ。

### 12-3. 問題の追加情報
| 列 | 意味 |
|---|---|
| `key` | 変わらない識別子（seed・CSV 取り込みで同じ問題を見分ける）。7-A より前の問題は `問題集key#並び順` で UUID も同じまま |
| `course_id` / `unit_id` | 科目・単元。`unit_id` を入れるとトリガーが `course_id` と表示用の `unit`（「科目 > 単元」）を決める。`unit` の文字だけを変えると同じ表示の単元を探して付け直す |
| `kind` | 形式: term 用語 / year 年代 / formula 化学式 / sentence 例文 / reorder 並べ替え / cloze 穴埋め / explain 説明文 / code |
| `status` | draft 下書き / review 確認待ち / published 公開 / suspended 停止。**公開だけ**を出題・集計し、それ以外は編集できる人にしか見えない（RLS） |
| `origin` | teacher / ai_draft / legacy（7-A より前からある問題。教科担当の確認はまだ） |
| `source` | 出典（教科書・資料集名とページ。本文は入れない。200 字） |
| `extra` | 形式ごとの追加情報（jsonb）。説明文の型・キーワード・模範解答、並べ替えの語群など。入力と採点は 7-D で設計 |
| `reviewed_by` / `reviewed_at` | 確認した教科担当（7-B で使う） |

- 化学式は外付けキーボードでそのまま打てるよう**半角英数字**で統一（`H2O`・`CO2`・`SO4^2-`）。DB の CHECK（`questions_formula_ascii`）と seed の検査の両方で下付き文字を拒否。
- seed から消えた問題は削除せず `suspended` にする（生徒の成績・復習の段階を残す）。

### 12-4. 未確定の点（7-B 以降）
- 「お題を見て簡潔な説明文をタイピングする形式」（explain）の採点: 模範解答どおりに打つ「写し打ち」と、キーワードを含めて自分で書く「自由記述」のどちらにするか（`docs/QUESTION_DATA.md` 3 章）。
- 教科担当の割り当て・確認待ちの画面・CSV 取り込みは 7-B。
