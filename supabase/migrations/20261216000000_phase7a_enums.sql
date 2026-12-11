-- =============================================================================
-- CrossType Phase 7-A（1/2）: 列挙型
--   enum に値を足す変更は、同じトランザクションの中でその値を使えないため別ファイルにする。
--   - subject_code に「教科横断」（cross）を足す
--   - question_kind   : 問題の形式（用語・年代・化学式・例文・並べ替え・穴埋め・説明文・コード）
--   - question_status : 公開状態（下書き・確認待ち・公開・停止）
--   - question_origin : 作り手（先生・AI 下書き・既存データの移行）
-- =============================================================================

alter type public.subject_code add value if not exists 'cross';

create type public.question_kind as enum (
  'term',      -- 用語（お題 → 用語を打つ）
  'year',      -- 年代（出来事 → 年を打つ）
  'formula',   -- 化学式（半角英数字で打つ。例: H2O）
  'sentence',  -- 例文・構文（英文などを打つ）
  'reorder',   -- 並べ替え（語句を正しい順に打つ）
  'cloze',     -- 穴埋め（空欄に入る語を打つ）
  'explain',   -- 説明文（お題を見て簡潔な説明文を打つ）
  'code'       -- プログラム（コードを打つ）
);

create type public.question_status as enum (
  'draft',     -- 下書き（作成中）
  'review',    -- 確認待ち（教科担当の先生の確認を待っている）
  'published', -- 公開（生徒に出題される）
  'suspended'  -- 停止（出題しない。成績は残す）
);

create type public.question_origin as enum (
  'teacher',   -- 先生が作成
  'ai_draft',  -- AI の下書きを先生が確認
  'legacy'     -- 7-A より前からある問題（教科担当の確認がまだ）
);
