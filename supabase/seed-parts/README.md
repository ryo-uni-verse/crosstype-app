# 分けた seed（SQL Editor 用）

`npm run seed:build` が `supabase/seed.sql`（全部）と同じ内容を、教科ごと・約 600KB ずつに分けて作ります。直接編集しないでください。

- **どのファイルも単独で流せます**（先頭で科目・単元のマスタも入れ直します）。順番も自由です。
- 何度流しても学習記録は消えません（`supabase/seed.sql` と同じ）。
- 流したあと、管理者で **管理 › 公式問題集 › 「公開データのキャッシュを更新」** を押してください。

| ファイル | 問題 | 大きさ | 問題集 |
|---|--:|--:|---|
| `01-japanese.sql` | 332 | 175 KB | draft-japanese-common<br>draft-japanese-elective<br>draft-japanese-step3-2<br>official-japanese-hyoron<br>official-japanese-kobun<br>test-pool-japanese |
| `02-math.sql` | 351 | 180 KB | draft-math-common<br>draft-math-elective<br>draft-math-step3-1<br>draft-math-step3-2<br>official-math-terms-2<br>official-math-terms<br>test-pool-math |
| `03-english.sql` | 371 | 191 KB | draft-english-expression<br>draft-english-grammar-2<br>draft-english-grammar-step3-1<br>draft-english-grammar<br>draft-english-vocab<br>official-english-phrases<br>official-english-sentences-2<br>official-english-sentences<br>official-english-words-2<br>official-english-words<br>test-pool-english |
| `04-science.sql` | 556 | 278 KB | draft-chem-formulas-2<br>draft-chem-formulas-3<br>draft-chem-formulas<br>draft-science-common<br>draft-science-elective<br>draft-science-step3-2<br>official-science-terms-2<br>official-science-terms<br>test-pool-science |
| `05-social.sql` | 540 | 297 KB | draft-history-sogo<br>draft-social-common<br>draft-social-elective<br>draft-social-step3-2<br>official-geography<br>official-history-sogo<br>official-social-civics<br>official-social-history<br>test-pool-social |
| `06-info.sql` | 367 | 209 KB | draft-info-1-step3-1<br>draft-info-1<br>draft-info-2<br>official-info-python<br>official-info-terms-2<br>official-info-terms<br>test-pool-info |
| `07-cross.sql` | 61 | 55 KB | draft-cross-explain<br>draft-cross-vocab |
