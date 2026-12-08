-- このファイルは scripts/build-seed.mts が生成します。直接編集しないでください。
-- 元データ: supabase/seed/questions/*.json
begin;

-- 英語 基本例文（12問）
insert into public.question_sets (id, subject, title, description, is_public, is_official_test_pool, created_by)
values ('6e66d68b-8f47-5c02-8187-f31f6252f3d6', 'english', '英語 基本例文', '文法事項を含む基本例文。大文字・句読点・アポストロフィまで正確に入力します。', true, false, null)
on conflict (id) do update set subject = excluded.subject, title = excluded.title, description = excluded.description,
  is_public = excluded.is_public, is_official_test_pool = excluded.is_official_test_pool;
delete from public.questions where set_id = '6e66d68b-8f47-5c02-8187-f31f6252f3d6';
insert into public.questions (id, set_id, display_text, reading_kana, prompt_hint, explanation, input_type, difficulty, sort_order) values
  ('44b257a4-f1e5-5c22-beaf-8f845aa68b98', '6e66d68b-8f47-5c02-8187-f31f6252f3d6', 'How are you doing today?', null, '今日の調子はどうですか。', 'あいさつの定番表現。', 'english', 3, 0),
  ('b1ed0cca-bdc4-5b0d-ac14-52c1c9d66b8d', '6e66d68b-8f47-5c02-8187-f31f6252f3d6', 'I have been studying English for three years.', null, '私は3年間英語を勉強しています。', '現在完了進行形（have been + -ing）。', 'english', 5, 1),
  ('5e800570-f4aa-57f6-9577-08303e833e89', '6e66d68b-8f47-5c02-8187-f31f6252f3d6', 'Could you tell me the way to the station?', null, '駅への道を教えていただけますか。', 'Could you 〜? は丁寧な依頼。', 'english', 5, 2),
  ('7c8885b9-e773-53a5-80e2-188c6b9ea3f4', '6e66d68b-8f47-5c02-8187-f31f6252f3d6', 'It is important to get enough sleep.', null, '十分な睡眠をとることは大切だ。', '形式主語 it + to 不定詞。', 'english', 4, 3),
  ('42ce821c-550d-5d17-93f7-9a511bab5c60', '6e66d68b-8f47-5c02-8187-f31f6252f3d6', 'If it rains tomorrow, I will stay home.', null, '明日雨が降れば、家にいるつもりだ。', '時・条件の副詞節では未来のことも現在形で表す。', 'english', 4, 4),
  ('4f6782c2-af1b-5f00-b68e-1ae1295509e4', '6e66d68b-8f47-5c02-8187-f31f6252f3d6', 'The book which I bought yesterday is interesting.', null, '昨日私が買った本はおもしろい。', '関係代名詞 which（目的格）。', 'english', 5, 5),
  ('7c76492a-2ab1-5461-8a17-57f371f7d67b', '6e66d68b-8f47-5c02-8187-f31f6252f3d6', 'She is the tallest student in our class.', null, '彼女は私たちのクラスで一番背が高い生徒だ。', '最上級 the + -est + in 〜。', 'english', 4, 6),
  ('f60a18ff-b4bc-5b65-a74a-515e0ad9947f', '6e66d68b-8f47-5c02-8187-f31f6252f3d6', 'I wish I could speak French.', null, 'フランス語を話せたらいいのに。', '仮定法過去（I wish + 過去形）。', 'english', 4, 7),
  ('8e977cc3-990d-5087-8910-ebbdce536031', '6e66d68b-8f47-5c02-8187-f31f6252f3d6', 'Thank you for helping me with my homework.', null, '宿題を手伝ってくれてありがとう。', 'help 人 with 物 =「人の〜を手伝う」。', 'english', 5, 8),
  ('6cf2ca15-5c3b-55ae-94c1-1034d5f06ff0', '6e66d68b-8f47-5c02-8187-f31f6252f3d6', 'Practice makes perfect.', null, '習うより慣れよ。', 'ことわざ。', 'english', 3, 9),
  ('001955fb-fe53-508e-bef9-c0407d6d0674', '6e66d68b-8f47-5c02-8187-f31f6252f3d6', 'What do you want to be in the future?', null, '将来、何になりたいですか。', 'want to be 〜 =「〜になりたい」。', 'english', 4, 10),
  ('67fd5d2b-4cb4-5436-bcaa-f0966b491bcd', '6e66d68b-8f47-5c02-8187-f31f6252f3d6', 'We''re looking forward to seeing you.', null, 'お会いできるのを楽しみにしています。', 'look forward to + -ing。to は前置詞。', 'english', 4, 11);

-- 英単語 基本（22問）
insert into public.question_sets (id, subject, title, description, is_public, is_official_test_pool, created_by)
values ('85bda5c5-b64d-5a6e-81cd-ace60f5a97f9', 'english', '英単語 基本', '高校の教科書頻出の英単語。綴りを指で覚えます（大文字小文字は区別します）。', true, false, null)
on conflict (id) do update set subject = excluded.subject, title = excluded.title, description = excluded.description,
  is_public = excluded.is_public, is_official_test_pool = excluded.is_official_test_pool;
delete from public.questions where set_id = '85bda5c5-b64d-5a6e-81cd-ace60f5a97f9';
insert into public.questions (id, set_id, display_text, reading_kana, prompt_hint, explanation, input_type, difficulty, sort_order) values
  ('1b8b7a8f-a47f-5bb9-904c-b2b3992f8507', '85bda5c5-b64d-5a6e-81cd-ace60f5a97f9', 'environment', null, '環境', 'We must protect the environment.', 'english', 2, 0),
  ('8e5543ef-56c5-56bb-b6ab-a7f029a281c0', '85bda5c5-b64d-5a6e-81cd-ace60f5a97f9', 'important', null, '重要な', 'It is important to listen to others.', 'english', 2, 1),
  ('d0044644-83ea-5041-adbf-bcda0b4b357a', '85bda5c5-b64d-5a6e-81cd-ace60f5a97f9', 'experience', null, '経験（する）', 'I learned a lot from the experience.', 'english', 2, 2),
  ('37f57853-8b93-5753-ae22-ffa6016660c7', '85bda5c5-b64d-5a6e-81cd-ace60f5a97f9', 'knowledge', null, '知識', 'Knowledge is power.', 'english', 2, 3),
  ('1f228d3e-58c0-57c5-83ec-b4e78f498670', '85bda5c5-b64d-5a6e-81cd-ace60f5a97f9', 'necessary', null, '必要な', 'Water is necessary for life.', 'english', 2, 4),
  ('9658a0ed-7f11-5531-84da-733d9f616891', '85bda5c5-b64d-5a6e-81cd-ace60f5a97f9', 'opportunity', null, '機会', 'This is a good opportunity to study abroad.', 'english', 2, 5),
  ('fe399dc0-7ed2-5995-99f1-d436e38cc74d', '85bda5c5-b64d-5a6e-81cd-ace60f5a97f9', 'communicate', null, '意思を伝え合う', 'We communicate with each other by email.', 'english', 2, 6),
  ('8046d80f-979d-5cbe-85fc-c252748fba7b', '85bda5c5-b64d-5a6e-81cd-ace60f5a97f9', 'develop', null, '発達させる・開発する', 'The company developed a new app.', 'english', 1, 7),
  ('4dfdb318-a4d9-5651-a06d-bd8940cab5b9', '85bda5c5-b64d-5a6e-81cd-ace60f5a97f9', 'society', null, '社会', 'We live in an information society.', 'english', 1, 8),
  ('0841db0e-89ce-5acf-9f4e-e7ae1770e82a', '85bda5c5-b64d-5a6e-81cd-ace60f5a97f9', 'culture', null, '文化', 'Japanese culture is popular around the world.', 'english', 1, 9),
  ('5e0ca284-0f6e-566e-b2e8-03e03dfa6165', '85bda5c5-b64d-5a6e-81cd-ace60f5a97f9', 'technology', null, '科学技術', 'Technology changes the way we live.', 'english', 2, 10),
  ('e607565e-799b-5b40-b101-7e3dd1a4ee23', '85bda5c5-b64d-5a6e-81cd-ace60f5a97f9', 'responsibility', null, '責任', 'It is our responsibility to recycle.', 'english', 2, 11),
  ('d62c1436-21b5-50a8-8897-5b6acde87fae', '85bda5c5-b64d-5a6e-81cd-ace60f5a97f9', 'government', null, '政府', 'The government announced a new plan.', 'english', 2, 12),
  ('2a38281b-767b-50c2-97ca-6b8bc23b1e4c', '85bda5c5-b64d-5a6e-81cd-ace60f5a97f9', 'economy', null, '経済', 'Tourism supports the local economy.', 'english', 1, 13),
  ('3745043a-2a7a-5b8e-8f4a-cb12a9c71ade', '85bda5c5-b64d-5a6e-81cd-ace60f5a97f9', 'population', null, '人口', 'The population of Japan is decreasing.', 'english', 2, 14),
  ('0b43cfa6-f4f2-5eaa-b73a-452b1964248c', '85bda5c5-b64d-5a6e-81cd-ace60f5a97f9', 'ancient', null, '古代の', 'We visited an ancient temple.', 'english', 1, 15),
  ('1101e961-f91a-5278-aa98-2d83ee6e8331', '85bda5c5-b64d-5a6e-81cd-ace60f5a97f9', 'influence', null, '影響（を与える）', 'Friends have a great influence on us.', 'english', 2, 16),
  ('236ca1de-b342-5ad8-9c2a-97e4bc64423e', '85bda5c5-b64d-5a6e-81cd-ace60f5a97f9', 'variety', null, '多様性・種類', 'The shop sells a variety of goods.', 'english', 1, 17),
  ('9f1a030c-6f94-5974-a5ba-12fa7cd9af5f', '85bda5c5-b64d-5a6e-81cd-ace60f5a97f9', 'improve', null, '改善する・上達させる', 'I want to improve my English.', 'english', 1, 18),
  ('4179c079-538f-5140-b561-94b64aa37aad', '85bda5c5-b64d-5a6e-81cd-ace60f5a97f9', 'consider', null, 'よく考える・〜とみなす', 'Please consider my idea.', 'english', 1, 19),
  ('c66468a3-0096-5196-8c7c-8212e1e84779', '85bda5c5-b64d-5a6e-81cd-ace60f5a97f9', 'available', null, '利用できる・手に入る', 'Free Wi-Fi is available here.', 'english', 2, 20),
  ('cfb6f1b7-ee26-56ce-9ee4-bf1718efa5e5', '85bda5c5-b64d-5a6e-81cd-ace60f5a97f9', 'achieve', null, '達成する', 'She achieved her goal.', 'english', 1, 21);

-- Python 基本構文（20問）
insert into public.question_sets (id, subject, title, description, is_public, is_official_test_pool, created_by)
values ('d401bb2a-e983-592e-8744-63dce381f3fc', 'info', 'Python 基本構文', '情報Iで使う Python の基本構文。記号・大文字小文字・インデント（Tab またはスペース4つ）まで正確に入力します。', true, false, null)
on conflict (id) do update set subject = excluded.subject, title = excluded.title, description = excluded.description,
  is_public = excluded.is_public, is_official_test_pool = excluded.is_official_test_pool;
delete from public.questions where set_id = 'd401bb2a-e983-592e-8744-63dce381f3fc';
insert into public.questions (id, set_id, display_text, reading_kana, prompt_hint, explanation, input_type, difficulty, sort_order) values
  ('f9c61444-ea76-5d85-8977-3a6f033bc8d3', 'd401bb2a-e983-592e-8744-63dce381f3fc', 'print("Hello, World!")', null, '画面に「Hello, World!」と表示する', 'print() は引数を画面に出力する関数。', 'code', 3, 0),
  ('7072236a-f450-54ef-bad4-46c6aa45ebf8', 'd401bb2a-e983-592e-8744-63dce381f3fc', 'x = 10', null, '変数 x に 10 を代入する', '= は「等しい」ではなく「代入」。', 'code', 1, 1),
  ('86d3808e-ac5e-5c65-9c53-2173a31de6cd', 'd401bb2a-e983-592e-8744-63dce381f3fc', 'total = a + b', null, 'a と b の和を total に代入する', '算術演算子: + - * / // % **', 'code', 2, 2),
  ('8f913bf4-214a-5268-b53c-705b51fd3bc9', 'd401bb2a-e983-592e-8744-63dce381f3fc', 'name = input("Name: ")', null, 'キーボードから入力された文字列を name に代入する', 'input() の戻り値は文字列。数値にするには int() を使う。', 'code', 3, 3),
  ('c7ebda52-6f49-599f-b250-b9de2c65b69e', 'd401bb2a-e983-592e-8744-63dce381f3fc', 'scores = [80, 65, 90]', null, '3つの点数を要素にもつリストを作る', 'リストの要素は 0 番目から数える（scores[0] は 80）。', 'code', 3, 4),
  ('f0b59332-355b-591c-9f1b-e33c2b37ba7d', 'd401bb2a-e983-592e-8744-63dce381f3fc', 'len(scores)', null, 'リスト scores の要素数を求める', '文字列の長さも len() で求められる。', 'code', 2, 5),
  ('381ae95c-4dcb-560e-887d-6f7289165bac', 'd401bb2a-e983-592e-8744-63dce381f3fc', 'scores.append(75)', null, 'リスト scores の末尾に 75 を追加する', 'メソッドは「オブジェクト.メソッド名()」の形で呼び出す。', 'code', 3, 6),
  ('d49631f0-f3ab-58b5-8071-d9985a386d9e', 'd401bb2a-e983-592e-8744-63dce381f3fc', 'average = sum(scores) / len(scores)', null, '点数の平均を求める', 'sum() は合計、len() は個数。', 'code', 4, 7),
  ('22000e4f-bb78-5301-87f7-36d4271febfd', 'd401bb2a-e983-592e-8744-63dce381f3fc', 'x % 2 == 0', null, 'x が偶数かどうかを判定する式', '% は割り算の余り、== は等しいかどうかの比較。', 'code', 2, 8),
  ('aef2144e-bf55-5808-9bbc-9b6f5854aba8', 'd401bb2a-e983-592e-8744-63dce381f3fc', 'import random', null, '乱数を扱うモジュールを読み込む', 'モジュールを使う前に import する。', 'code', 2, 9),
  ('090ad4c1-fcfe-5497-b790-171940f07a57', 'd401bb2a-e983-592e-8744-63dce381f3fc', 'n = random.randint(1, 6)', null, '1 以上 6 以下の整数の乱数を n に代入する（さいころ）', 'randint(a, b) は両端の a と b も含む。', 'code', 3, 10),
  ('612063ea-1c26-52c8-8b45-14507b0f2a52', 'd401bb2a-e983-592e-8744-63dce381f3fc', 'if x > 0:
    print("positive")', null, 'x が正のときだけ表示する（分岐）', '条件の後に「:」を付け、実行する処理はインデントする。', 'code', 4, 11),
  ('f5d1bda7-c78f-5156-8864-05a23f1a70eb', 'd401bb2a-e983-592e-8744-63dce381f3fc', 'if score >= 60:
    print("pass")
else:
    print("fail")', null, '60点以上なら pass、そうでなければ fail と表示する', 'else: は if の条件が成り立たないときの処理。', 'code', 5, 12),
  ('b550e755-8b1d-53f7-b216-55745c0523bb', 'd401bb2a-e983-592e-8744-63dce381f3fc', 'for i in range(5):
    print(i)', null, '0 から 4 までを順に表示する（反復）', 'range(5) は 0, 1, 2, 3, 4 を生成する。', 'code', 4, 13),
  ('0d6233ca-48f1-5b19-84a9-cc062c1d19a1', 'd401bb2a-e983-592e-8744-63dce381f3fc', 'while n < 10:
    n = n + 1', null, 'n が 10 未満の間、n を 1 ずつ増やす', '条件がずっと成り立つと無限ループになるので注意。', 'code', 4, 14),
  ('70251ae6-3058-5429-8ae8-3af0e5c4bd8e', 'd401bb2a-e983-592e-8744-63dce381f3fc', 'def add(a, b):
    return a + b', null, '2つの数の和を返す関数 add を定義する', 'def で関数を定義し、return で値を返す。', 'code', 4, 15),
  ('447f4cb8-0dfb-5e2c-9dc5-4281f73f1135', 'd401bb2a-e983-592e-8744-63dce381f3fc', 'data = {"apple": 120, "banana": 80}', null, '果物の名前と値段を対応づける辞書を作る', '辞書は キー: 値 の組を { } で囲む。', 'code', 4, 16),
  ('b0e55cf0-b1bf-52f9-9003-a14947a5aea5', 'd401bb2a-e983-592e-8744-63dce381f3fc', 'for key, value in data.items():
    print(key, value)', null, '辞書のキーと値をすべて表示する', 'items() はキーと値の組を順に取り出す。', 'code', 5, 17),
  ('b0fadad4-260f-5406-ac8c-38723fc17828', 'd401bb2a-e983-592e-8744-63dce381f3fc', 'text = "abc".upper()', null, '文字列を大文字に変換する', '結果は "ABC"。小文字にするのは lower()。', 'code', 3, 18),
  ('22ee6102-3290-5d19-8b30-7705d94f3bc8', 'd401bb2a-e983-592e-8744-63dce381f3fc', 'print(f"{name} is {age} years old")', null, 'f文字列で変数の値を埋め込んで表示する', 'f"..." の中の {変数名} が値に置き換わる。', 'code', 4, 19);

-- 情報I 用語（情報デザイン・ネットワーク・データ活用）（29問）
insert into public.question_sets (id, subject, title, description, is_public, is_official_test_pool, created_by)
values ('f706cbea-8ec9-55c3-b7cb-0bf1a232fe7f', 'info', '情報I 用語（情報デザイン・ネットワーク・データ活用）', '情報Iの重要用語。カタカナ語は読みのとおりローマ字で入力します（ー はハイフンキー）。', true, false, null)
on conflict (id) do update set subject = excluded.subject, title = excluded.title, description = excluded.description,
  is_public = excluded.is_public, is_official_test_pool = excluded.is_official_test_pool;
delete from public.questions where set_id = 'f706cbea-8ec9-55c3-b7cb-0bf1a232fe7f';
insert into public.questions (id, set_id, display_text, reading_kana, prompt_hint, explanation, input_type, difficulty, sort_order) values
  ('39553fd3-3598-51ed-91ee-783ee509083d', 'f706cbea-8ec9-55c3-b7cb-0bf1a232fe7f', 'アルゴリズム', 'あるごりずむ', '問題を解決するための手順を明確に定めたもの', '順次・分岐・反復の3つの基本構造で表せる。', 'romaji', 2, 0),
  ('5e6d355b-446f-5b49-b175-eeecd3ab8588', 'f706cbea-8ec9-55c3-b7cb-0bf1a232fe7f', 'プログラミング', 'ぷろぐらみんぐ', 'コンピュータへの指示（プログラム）を作成すること', '情報Iでは Python などで学ぶ。', 'romaji', 2, 1),
  ('d20b4318-af3f-547d-9ef6-536b27383284', 'f706cbea-8ec9-55c3-b7cb-0bf1a232fe7f', '二進法', 'にしんほう', '0 と 1 の2種類の数字で数を表す方法', '例: 10進数の 5 は 2進数で 101。', 'romaji', 2, 2),
  ('8b228107-6c91-50d5-8bc8-a7589aeadc08', 'f706cbea-8ec9-55c3-b7cb-0bf1a232fe7f', 'ビット', 'びっと', '情報量の最小単位（0 か 1）', 'n ビットで 2ⁿ 通りの情報を表せる。', 'romaji', 1, 3),
  ('e2ac2be1-3741-5b76-87cf-64df374439f5', 'f706cbea-8ec9-55c3-b7cb-0bf1a232fe7f', 'バイト', 'ばいと', '8 ビットをまとめた単位', '1 バイトで 256 通りを表せる。', 'romaji', 1, 4),
  ('d44e5382-25f1-512a-9fa7-00e1e1edaf2b', 'f706cbea-8ec9-55c3-b7cb-0bf1a232fe7f', '文字コード', 'もじこーど', '文字に割り当てた番号の体系', 'ASCII、Shift_JIS、Unicode（UTF-8）など。', 'romaji', 2, 5),
  ('d0fe2a36-dc5a-55a9-afee-efd73f2b654a', 'f706cbea-8ec9-55c3-b7cb-0bf1a232fe7f', '圧縮', 'あっしゅく', 'データの量を小さくすること', '元に戻せる可逆圧縮（ZIP、PNG）と戻せない非可逆圧縮（JPEG、MP3）がある。', 'romaji', 2, 6),
  ('395e4ae7-d0bc-5cb2-bf64-233459d692d0', 'f706cbea-8ec9-55c3-b7cb-0bf1a232fe7f', '解像度', 'かいぞうど', '画像をどれだけ細かい画素で表すか', '解像度が高いほど精細になるが、データ量は大きくなる。', 'romaji', 2, 7),
  ('f8da48da-fa58-5170-901f-bd8fdb60131e', 'f706cbea-8ec9-55c3-b7cb-0bf1a232fe7f', '標本化', 'ひょうほんか', 'アナログ信号を一定の時間間隔で取り出すこと', 'デジタル化は 標本化 → 量子化 → 符号化 の順。', 'romaji', 2, 8),
  ('29506310-c795-595b-98e9-51c3de5e22b9', 'f706cbea-8ec9-55c3-b7cb-0bf1a232fe7f', '量子化', 'りょうしか', '標本化した値を、段階的な数値に置き換えること', '段階数（量子化ビット数）が多いほど元の信号に近づく。', 'romaji', 2, 9),
  ('f41b1022-1b39-50dd-b34d-0715831d3fd1', 'f706cbea-8ec9-55c3-b7cb-0bf1a232fe7f', 'IPアドレス', 'IPあどれす', 'ネットワーク上の機器を識別する番号', 'IPv4 は 32 ビット、IPv6 は 128 ビット。', 'romaji', 2, 10),
  ('2f82653b-fbc6-5b99-83b6-e36c2c4dcf44', 'f706cbea-8ec9-55c3-b7cb-0bf1a232fe7f', 'ドメイン名', 'どめいんめい', 'IP アドレスを人にわかりやすい文字列で表したもの', 'DNS がドメイン名と IP アドレスを対応づける。', 'romaji', 2, 11),
  ('22344ba4-c260-589c-8070-83f6a5d4ca02', 'f706cbea-8ec9-55c3-b7cb-0bf1a232fe7f', 'プロトコル', 'ぷろとこる', '通信を行うための約束事', 'TCP/IP、HTTP、SMTP など。', 'romaji', 2, 12),
  ('2c64e98b-b4e6-5d35-9aaa-e8273ed34a3c', 'f706cbea-8ec9-55c3-b7cb-0bf1a232fe7f', 'パケット', 'ぱけっと', 'データを小さく分割し、宛先などの情報を付けたもの', '回線を効率よく共有できる（パケット交換方式）。', 'romaji', 1, 13),
  ('28cf74a5-3c17-552d-a75c-966084719913', 'f706cbea-8ec9-55c3-b7cb-0bf1a232fe7f', '暗号化', 'あんごうか', '第三者に読まれないよう、データを変換すること', '元に戻すことを復号という。', 'romaji', 2, 14),
  ('be13f3b3-b476-59d7-89e0-3910c08416c4', 'f706cbea-8ec9-55c3-b7cb-0bf1a232fe7f', '公開鍵暗号方式', 'こうかいかぎあんごうほうしき', '暗号化と復号に異なる鍵（公開鍵・秘密鍵）を使う方式', '鍵の受け渡しの問題を解決できる。デジタル署名にも使われる。', 'romaji', 4, 15),
  ('00b91144-c0cb-521a-ba27-bb7c33ee93b3', 'f706cbea-8ec9-55c3-b7cb-0bf1a232fe7f', 'ファイアウォール', 'ふぁいあうぉーる', '外部からの不正な通信を遮断するしくみ', '「防火壁」の意味。', 'romaji', 2, 16),
  ('6d735e72-88a8-5725-8099-3c3525c75050', 'f706cbea-8ec9-55c3-b7cb-0bf1a232fe7f', '情報セキュリティ', 'じょうほうせきゅりてぃ', '機密性・完全性・可用性を確保すること', '3要素の頭文字をとって CIA ともいう。', 'romaji', 3, 17),
  ('373c7922-0b19-5c55-8e4c-b5d953261a37', 'f706cbea-8ec9-55c3-b7cb-0bf1a232fe7f', '個人情報', 'こじんじょうほう', '特定の個人を識別できる情報', '個人情報保護法で取り扱いが定められている。', 'romaji', 2, 18),
  ('123db3d1-a685-5749-a848-8ae853b4d82d', 'f706cbea-8ec9-55c3-b7cb-0bf1a232fe7f', '著作権', 'ちょさくけん', '著作物を創作した人がもつ権利', '創作した時点で自動的に発生する（無方式主義）。', 'romaji', 2, 19),
  ('5acaf5ae-d489-5815-a6e3-d14e1705a1db', 'f706cbea-8ec9-55c3-b7cb-0bf1a232fe7f', 'データベース', 'でーたべーす', '大量のデータを整理し、検索・更新しやすくしたもの', '表形式で管理するものをリレーショナルデータベースという。', 'romaji', 2, 20),
  ('b903aa44-9aac-5f26-bcad-86401bfdf9e0', 'f706cbea-8ec9-55c3-b7cb-0bf1a232fe7f', '主キー', 'しゅきー', '表の中で各行を一意に識別する項目', '例: 学籍番号。同じ値が重複してはならない。', 'romaji', 1, 21),
  ('66f70072-c552-5ca3-80d4-765794e68eb7', 'f706cbea-8ec9-55c3-b7cb-0bf1a232fe7f', '平均値', 'へいきんち', 'データの値の合計をデータの個数で割った値', '外れ値の影響を受けやすい。', 'romaji', 2, 22),
  ('25076f9b-1770-572c-8145-23715c6546f0', 'f706cbea-8ec9-55c3-b7cb-0bf1a232fe7f', '中央値', 'ちゅうおうち', 'データを大きさの順に並べたときの真ん中の値', 'メジアン。外れ値の影響を受けにくい。', 'romaji', 2, 23),
  ('df900be7-ff8d-5d14-9b7a-5ceb69188233', 'f706cbea-8ec9-55c3-b7cb-0bf1a232fe7f', '相関係数', 'そうかんけいすう', '2つの量の直線的な関係の強さを −1 から 1 で表す値', '相関があっても因果関係があるとは限らない。', 'romaji', 2, 24),
  ('d9945f38-1152-5ec9-8582-0356bd12c0e3', 'f706cbea-8ec9-55c3-b7cb-0bf1a232fe7f', '散布図', 'さんぷず', '2つの量を縦軸と横軸にとって点で表したグラフ', '相関の有無を視覚的に確かめられる。', 'romaji', 1, 25),
  ('297cba60-98ce-58f7-8c45-d3b3bb91c3e0', 'f706cbea-8ec9-55c3-b7cb-0bf1a232fe7f', 'モデル化', 'もでるか', '対象の本質的な特徴を取り出して単純化すること', 'モデルを使って試すことをシミュレーションという。', 'romaji', 1, 26),
  ('a98655bb-65f9-5517-a22f-704020aac09b', 'f706cbea-8ec9-55c3-b7cb-0bf1a232fe7f', 'シミュレーション', 'しみゅれーしょん', 'モデルを使って現象を模擬的に再現すること', '乱数を使うモンテカルロ法などがある。', 'romaji', 2, 27),
  ('aa27bf41-bb82-567f-908d-57904da1e705', 'f706cbea-8ec9-55c3-b7cb-0bf1a232fe7f', 'ユーザインタフェース', 'ゆーざいんたふぇーす', '人と機器・ソフトウェアとの接点', 'UI。使いやすさをユーザビリティという。', 'romaji', 3, 28);

-- 評論語彙（22問）
insert into public.question_sets (id, subject, title, description, is_public, is_official_test_pool, created_by)
values ('d7a8107f-45aa-5de5-a0dd-7fd65550e1b0', 'japanese', '評論語彙', '評論文の読解に欠かせない抽象語。漢字の読みと意味を指で覚えます。', true, false, null)
on conflict (id) do update set subject = excluded.subject, title = excluded.title, description = excluded.description,
  is_public = excluded.is_public, is_official_test_pool = excluded.is_official_test_pool;
delete from public.questions where set_id = 'd7a8107f-45aa-5de5-a0dd-7fd65550e1b0';
insert into public.questions (id, set_id, display_text, reading_kana, prompt_hint, explanation, input_type, difficulty, sort_order) values
  ('5b5a1050-4eb4-51f0-8bb9-a348e20a9acb', 'd7a8107f-45aa-5de5-a0dd-7fd65550e1b0', '概念', 'がいねん', '物事の本質をとらえた、一般的な意味内容', '個々の事物から共通する性質を取り出してまとめた考え。', 'romaji', 1, 0),
  ('eee51dc1-1053-5587-82a5-7cb936dbd2e9', 'd7a8107f-45aa-5de5-a0dd-7fd65550e1b0', '抽象', 'ちゅうしょう', '個々の事物から共通の性質を抜き出してとらえること', '対義語は「具体」。', 'romaji', 2, 1),
  ('91ff2fb9-dd78-5aad-90fd-88089a2a6cf4', 'd7a8107f-45aa-5de5-a0dd-7fd65550e1b0', '具体', 'ぐたい', '実際の形や内容を備えていること', '対義語は「抽象」。', 'romaji', 1, 2),
  ('79a1f3bb-15f5-5da3-a5bc-c5ffc4e718d8', 'd7a8107f-45aa-5de5-a0dd-7fd65550e1b0', '普遍', 'ふへん', 'すべてのものに共通して当てはまること', '対義語は「特殊」。', 'romaji', 1, 3),
  ('6a616628-6774-5f51-9248-cb6174dde729', 'd7a8107f-45aa-5de5-a0dd-7fd65550e1b0', '相対', 'そうたい', '他との関係・比較の上で成り立つこと', '対義語は「絶対」。', 'romaji', 1, 4),
  ('9767dce6-a806-57de-8023-27206f5ee94f', 'd7a8107f-45aa-5de5-a0dd-7fd65550e1b0', '主観', 'しゅかん', '自分ひとりの見方・考え方', '対義語は「客観」。', 'romaji', 1, 5),
  ('475949c0-364b-5f5f-b2d3-46c5a17a2b4e', 'd7a8107f-45aa-5de5-a0dd-7fd65550e1b0', '客観', 'きゃっかん', '誰が見てもそうだと認められる見方', '対義語は「主観」。', 'romaji', 2, 6),
  ('f6ff04a6-262b-51f9-8811-92607fa77947', 'd7a8107f-45aa-5de5-a0dd-7fd65550e1b0', '矛盾', 'むじゅん', '二つの事柄のつじつまが合わないこと', '『韓非子』の「矛と盾」の故事から。', 'romaji', 1, 7),
  ('ea4e255f-bf00-511d-bf6c-ade86066ccf2', 'd7a8107f-45aa-5de5-a0dd-7fd65550e1b0', '逆説', 'ぎゃくせつ', '一見真理に反するようで、実は真理を含む説', 'パラドックス。例「急がば回れ」。', 'romaji', 2, 8),
  ('59a6ecb2-5c62-5eec-8d23-e879560c1827', 'd7a8107f-45aa-5de5-a0dd-7fd65550e1b0', '象徴', 'しょうちょう', '抽象的なものを具体的なもので表すこと', 'シンボル。例「鳩は平和の象徴」。', 'romaji', 2, 9),
  ('c1376161-0cbd-548e-a0a9-0266e059fc19', 'd7a8107f-45aa-5de5-a0dd-7fd65550e1b0', '恣意的', 'しいてき', '勝手気ままで、必然性がないさま', '言語学では、記号と意味の結びつきに必然性がないことを「恣意性」という。', 'romaji', 1, 10),
  ('9cf18967-5ebb-5981-b64d-e30f77442c4c', 'd7a8107f-45aa-5de5-a0dd-7fd65550e1b0', '合理', 'ごうり', '道理や論理にかなっていること', '「合理的」「合理主義」の形で多く使われる。', 'romaji', 1, 11),
  ('7df0f1b0-a9e1-5891-83c4-9d4ce7aec2dc', 'd7a8107f-45aa-5de5-a0dd-7fd65550e1b0', '形而上', 'けいじじょう', '形を超えた、抽象的・精神的なもの', '対義語は「形而下」。', 'romaji', 2, 12),
  ('4014d470-ff18-5a67-b349-b4b47abf8e6b', 'd7a8107f-45aa-5de5-a0dd-7fd65550e1b0', '敷衍', 'ふえん', '意味をおし広げて、詳しく説明すること', '「前述の主張を敷衍すると〜」のように用いる。', 'romaji', 1, 13),
  ('87a2fe69-f7de-5d6d-becf-700e576cdb70', 'd7a8107f-45aa-5de5-a0dd-7fd65550e1b0', '止揚', 'しよう', '対立するものを、より高い次元で統一すること', 'ヘーゲル哲学の用語（アウフヘーベン）。', 'romaji', 1, 14),
  ('fec9a9ed-71fe-5d61-a658-76f871336eb0', 'd7a8107f-45aa-5de5-a0dd-7fd65550e1b0', '還元', 'かんげん', '物事を元の状態や単純な要素に戻すこと', '「利益を社会に還元する」のようにも使う。', 'romaji', 1, 15),
  ('795b62c5-03f8-5e7b-9c4c-e6d53b3c9ac8', 'd7a8107f-45aa-5de5-a0dd-7fd65550e1b0', '自明', 'じめい', '証明するまでもなく明らかなこと', '評論では「自明とされてきた前提を疑う」という論じ方が多い。', 'romaji', 1, 16),
  ('33fcb698-76a1-5d95-b121-9a5ce026f20d', 'd7a8107f-45aa-5de5-a0dd-7fd65550e1b0', '両義性', 'りょうぎせい', '一つの事柄が二つの意味をあわせ持つこと', 'アンビバレンス（相反する感情の共存）と関連して論じられる。', 'romaji', 2, 17),
  ('e2755194-303a-5c08-910f-373fc5d4ed58', 'd7a8107f-45aa-5de5-a0dd-7fd65550e1b0', '近代', 'きんだい', '日本では明治維新以降の時代', '評論では、合理主義や個人主義を特徴とする時代として論じられる。', 'romaji', 1, 18),
  ('11e7f465-c0f8-5907-8a1c-fe8c2f0f7cc9', 'd7a8107f-45aa-5de5-a0dd-7fd65550e1b0', '共同体', 'きょうどうたい', '血縁や地縁で結びついた人々の集まり', 'コミュニティ。近代化による共同体の解体がよく論じられる。', 'romaji', 2, 19),
  ('191c367d-4a1f-56ff-bfe3-30a8a41ed89d', 'd7a8107f-45aa-5de5-a0dd-7fd65550e1b0', '疎外', 'そがい', '人間が本来の姿から離れ、よそよそしくなること', 'マルクスの「労働の疎外」が有名。', 'romaji', 1, 20),
  ('0bd95609-8e2b-5be5-bd57-9d545115f614', 'd7a8107f-45aa-5de5-a0dd-7fd65550e1b0', '言説', 'げんせつ', 'ある時代・社会で語られる、ものの言い方や考え方', 'ディスクール。', 'romaji', 1, 21);

-- 古文単語 基本（24問）
insert into public.question_sets (id, subject, title, description, is_public, is_official_test_pool, created_by)
values ('0c3cbb49-dbfc-5855-aff4-c4559abfe12e', 'japanese', '古文単語 基本', '入試頻出の古文単語。表示は歴史的仮名遣いのまま入力します（例: けふ → kefu）。解説に現代仮名遣いの読みと意味を載せています。', true, false, null)
on conflict (id) do update set subject = excluded.subject, title = excluded.title, description = excluded.description,
  is_public = excluded.is_public, is_official_test_pool = excluded.is_official_test_pool;
delete from public.questions where set_id = '0c3cbb49-dbfc-5855-aff4-c4559abfe12e';
insert into public.questions (id, set_id, display_text, reading_kana, prompt_hint, explanation, input_type, difficulty, sort_order) values
  ('bb00ccd1-5982-5ef2-b953-ac01a508de3f', '0c3cbb49-dbfc-5855-aff4-c4559abfe12e', 'をかし', 'をかし', '趣がある・興味深い・かわいらしい', '【現代仮名遣い】おかし。知的な興味を感じさせる明るい趣を表す。『枕草子』の美意識を代表する語。', 'romaji', 1, 0),
  ('5fba075f-3c37-5f7d-8b9a-abefa378aa9b', '0c3cbb49-dbfc-5855-aff4-c4559abfe12e', 'あはれ', 'あはれ', 'しみじみとした趣・感動', '【現代仮名遣い】あわれ。心が深く動かされるさまを広く表す。『源氏物語』に多い。', 'romaji', 1, 1),
  ('0ccea7de-9dfd-59b5-abe5-2e98566e988c', '0c3cbb49-dbfc-5855-aff4-c4559abfe12e', 'いと', 'いと', '非常に・たいそう', '【現代仮名遣い】いと。下に打消を伴うと「それほど（〜ない）」の意になる。', 'romaji', 1, 2),
  ('72c60b25-5dad-5c8a-a4cf-dd8fa4d8ce58', '0c3cbb49-dbfc-5855-aff4-c4559abfe12e', 'けふ（今日）', 'けふ', 'きょう', '【現代仮名遣い】きょう。「ふ」は語中・語尾のハ行なので「う」と読む。', 'romaji', 1, 3),
  ('25eb36ab-f2ea-59aa-a747-9bb375269d6f', '0c3cbb49-dbfc-5855-aff4-c4559abfe12e', 'てふ（蝶）', 'てふ', 'ちょう（昆虫）', '【現代仮名遣い】ちょう。「てふ」→「てう」→「ちょう」と音が変化した。', 'romaji', 1, 4),
  ('840d84ca-8806-5092-8157-c8eac98bd8ea', '0c3cbb49-dbfc-5855-aff4-c4559abfe12e', 'あやし', 'あやし', '不思議だ・身分が低い・粗末だ', '【現代仮名遣い】あやし。「怪し」「奇し」と「賤し」の二つの意味系統がある。', 'romaji', 1, 5),
  ('cb177062-9bb0-583a-8fbd-d06676af557f', '0c3cbb49-dbfc-5855-aff4-c4559abfe12e', 'うつくし', 'うつくし', 'かわいらしい・愛らしい', '【現代仮名遣い】うつくし。現代語の「美しい」とは意味が異なる点に注意。', 'romaji', 1, 6),
  ('38ce467a-3424-5372-9f2f-3d0603463929', '0c3cbb49-dbfc-5855-aff4-c4559abfe12e', 'ありがたし', 'ありがたし', 'めったにない・めずらしい', '【現代仮名遣い】ありがたし。「有り難し」＝存在することが難しい、が原義。', 'romaji', 2, 7),
  ('4811fb33-d1e3-5a77-9aba-58fca498d18b', '0c3cbb49-dbfc-5855-aff4-c4559abfe12e', 'いみじ', 'いみじ', '程度がはなはだしい（よくも悪くも）', '【現代仮名遣い】いみじ。文脈で「すばらしい」「ひどい」のどちらかに訳し分ける。', 'romaji', 1, 8),
  ('ef96ae2a-b022-5bce-87cf-47076e845d64', '0c3cbb49-dbfc-5855-aff4-c4559abfe12e', 'ゆかし', 'ゆかし', '見たい・聞きたい・知りたい', '【現代仮名遣い】ゆかし。動詞「行く」から。心がそちらへ行きたくなる気持ち。', 'romaji', 1, 9),
  ('05f8ef85-0519-56e9-b6ba-22d64db88fa3', '0c3cbb49-dbfc-5855-aff4-c4559abfe12e', 'めでたし', 'めでたし', 'すばらしい・立派だ', '【現代仮名遣い】めでたし。「愛で甚し」が語源とされる。', 'romaji', 1, 10),
  ('9033fd3d-8857-5328-b978-d8fe6a56a1e5', '0c3cbb49-dbfc-5855-aff4-c4559abfe12e', 'つれづれなり', 'つれづれなり', 'することがなく退屈だ', '【現代仮名遣い】つれづれなり。『徒然草』の冒頭「つれづれなるままに」で有名。', 'romaji', 2, 11),
  ('2ad64acc-427c-57fb-b556-1b5b238c5f14', '0c3cbb49-dbfc-5855-aff4-c4559abfe12e', 'ののしる', 'ののしる', '大声で騒ぐ・評判になる', '【現代仮名遣い】ののしる。現代語の「悪口を言う」の意味ではないことが多い。', 'romaji', 1, 12),
  ('4bac2d16-ee8e-56f5-bf86-0e219da23e3e', '0c3cbb49-dbfc-5855-aff4-c4559abfe12e', 'あさまし', 'あさまし', '驚きあきれる・意外だ', '【現代仮名遣い】あさまし。よい意味にも悪い意味にも使う。', 'romaji', 1, 13),
  ('3623942d-001a-5d15-a2da-308368db040b', '0c3cbb49-dbfc-5855-aff4-c4559abfe12e', 'おどろく', 'おどろく', 'はっと気づく・目を覚ます', '【現代仮名遣い】おどろく。「びっくりする」以外の意味で出題されやすい。', 'romaji', 1, 14),
  ('2d4dd5dd-bdc3-5714-8acc-b17991a5f3e5', '0c3cbb49-dbfc-5855-aff4-c4559abfe12e', 'かなし（愛し）', 'かなし', 'いとしい・かわいい', '【現代仮名遣い】かなし。「悲し」と同じ語形で、心が強く動くさまを表す。', 'romaji', 1, 15),
  ('7d137bea-b664-5352-9835-616e89eb7c5a', '0c3cbb49-dbfc-5855-aff4-c4559abfe12e', 'ゐる（居る）', 'ゐる', '座る・とどまる', '【現代仮名遣い】いる。「ゐ」は wyi で入力する。', 'romaji', 1, 16),
  ('1d742b2b-9d6c-5857-85b8-d0e2848f5643', '0c3cbb49-dbfc-5855-aff4-c4559abfe12e', 'こゑ（声）', 'こゑ', 'こえ', '【現代仮名遣い】こえ。「ゑ」は wye で入力する。', 'romaji', 1, 17),
  ('6f1ae473-75cb-5632-b30d-0d9d129a68a6', '0c3cbb49-dbfc-5855-aff4-c4559abfe12e', 'なほ', 'なほ', 'やはり・さらに', '【現代仮名遣い】なお。語中のハ行は「わいうえお」と読む。', 'romaji', 1, 18),
  ('a10b60ba-1312-5ddb-8617-6c60e3001bb5', '0c3cbb49-dbfc-5855-aff4-c4559abfe12e', 'やうやう', 'やうやう', 'だんだん・しだいに', '【現代仮名遣い】ようよう。『枕草子』「やうやう白くなりゆく山ぎは」。', 'romaji', 1, 19),
  ('ae040794-3da5-5b66-9a3a-1cf28c430286', '0c3cbb49-dbfc-5855-aff4-c4559abfe12e', 'いふ（言ふ）', 'いふ', '言う', '【現代仮名遣い】いう。ハ行四段活用の動詞。', 'romaji', 1, 20),
  ('fccecce3-e5eb-5226-9b3e-4aa5a957c172', '0c3cbb49-dbfc-5855-aff4-c4559abfe12e', 'をとこ（男）', 'をとこ', 'おとこ', '【現代仮名遣い】おとこ。「を」は wo で入力する。', 'romaji', 1, 21),
  ('89be135b-fa88-55eb-97c8-f4d8259ae803', '0c3cbb49-dbfc-5855-aff4-c4559abfe12e', 'ゆゑ（故）', 'ゆゑ', '理由・わけ', '【現代仮名遣い】ゆえ。「〜ゆゑに」で「〜なので」。', 'romaji', 1, 22),
  ('417dadd4-3e4f-5333-b71f-a05dff4b0818', '0c3cbb49-dbfc-5855-aff4-c4559abfe12e', 'まうす（申す）', 'まうす', '申し上げる（「言ふ」の謙譲語）', '【現代仮名遣い】もうす。「まう」は「もう」と読む。', 'romaji', 1, 23);

-- 数学 用語・公式名（25問）
insert into public.question_sets (id, subject, title, description, is_public, is_official_test_pool, created_by)
values ('5c5e74cf-6bb3-571c-b2d3-9b28be4a5a65', 'math', '数学 用語・公式名', '数学I・A・II・Bの重要用語と公式名。', true, false, null)
on conflict (id) do update set subject = excluded.subject, title = excluded.title, description = excluded.description,
  is_public = excluded.is_public, is_official_test_pool = excluded.is_official_test_pool;
delete from public.questions where set_id = '5c5e74cf-6bb3-571c-b2d3-9b28be4a5a65';
insert into public.questions (id, set_id, display_text, reading_kana, prompt_hint, explanation, input_type, difficulty, sort_order) values
  ('ef67a225-4552-554c-9f34-a0d3da42ca52', '5c5e74cf-6bb3-571c-b2d3-9b28be4a5a65', '三平方の定理', 'さんへいほうのていり', '直角三角形の斜辺を c とすると a² + b² = c²', 'ピタゴラスの定理ともいう。', 'romaji', 3, 0),
  ('45c78798-19bb-5d2e-aa6d-a18a9e23d937', '5c5e74cf-6bb3-571c-b2d3-9b28be4a5a65', '因数分解', 'いんすうぶんかい', '多項式を積の形に変形すること', '例: x² − 5x + 6 = (x − 2)(x − 3)', 'romaji', 2, 1),
  ('6d0741ce-da75-5da5-ae43-eae42f7f558f', '5c5e74cf-6bb3-571c-b2d3-9b28be4a5a65', '二次関数', 'にじかんすう', 'y = ax² + bx + c（a ≠ 0）で表される関数', 'グラフは放物線。平方完成で頂点を求める。', 'romaji', 2, 2),
  ('5d11b0a4-2101-5a61-be95-ecbb3429aa61', '5c5e74cf-6bb3-571c-b2d3-9b28be4a5a65', '判別式', 'はんべつしき', 'D = b² − 4ac', 'D > 0 で異なる2つの実数解、D = 0 で重解、D < 0 で実数解なし。', 'romaji', 2, 3),
  ('73814ba1-b94f-5cbe-90c4-438aa9998257', '5c5e74cf-6bb3-571c-b2d3-9b28be4a5a65', '解の公式', 'かいのこうしき', 'x = (−b ± √(b² − 4ac)) / 2a', '二次方程式 ax² + bx + c = 0 の解。', 'romaji', 2, 4),
  ('bf2e404f-f886-5e5c-8a36-e07e3240fc7d', '5c5e74cf-6bb3-571c-b2d3-9b28be4a5a65', '正弦定理', 'せいげんていり', 'a / sinA = b / sinB = c / sinC = 2R', 'R は三角形の外接円の半径。', 'romaji', 2, 5),
  ('85d4ebdf-1853-50c8-8e31-468204143381', '5c5e74cf-6bb3-571c-b2d3-9b28be4a5a65', '余弦定理', 'よげんていり', 'a² = b² + c² − 2bc cosA', '2辺とその間の角から残りの辺を求められる。', 'romaji', 2, 6),
  ('6f828784-213e-5a02-872f-6239b4d71b59', '5c5e74cf-6bb3-571c-b2d3-9b28be4a5a65', '三角比', 'さんかくひ', 'sin・cos・tan', '直角三角形の辺の比で角の大きさを表す。', 'romaji', 2, 7),
  ('8cb60bbe-da53-52fc-9d6e-4b2466640184', '5c5e74cf-6bb3-571c-b2d3-9b28be4a5a65', '絶対値', 'ぜったいち', '数直線上で原点からの距離', '|−3| = 3', 'romaji', 2, 8),
  ('90109e8c-1003-55ee-99a7-0e772d4b3afb', '5c5e74cf-6bb3-571c-b2d3-9b28be4a5a65', '平方根', 'へいほうこん', '2乗すると a になる数', '正の数 a の平方根は ±√a。', 'romaji', 2, 9),
  ('dac0dc56-8893-55d4-86c3-8e8b7005ff34', '5c5e74cf-6bb3-571c-b2d3-9b28be4a5a65', '必要十分条件', 'ひつようじゅうぶんじょうけん', 'p ⇒ q と q ⇒ p がともに真', 'このとき p と q は同値であるという。', 'romaji', 4, 10),
  ('032aacd0-1318-5ecf-b51c-9ee348d9f627', '5c5e74cf-6bb3-571c-b2d3-9b28be4a5a65', '対偶', 'たいぐう', '「p ならば q」に対する「q でないならば p でない」', '命題とその対偶の真偽は一致する。', 'romaji', 1, 11),
  ('0c7acbfe-b792-5d1a-a645-2339ec66412a', '5c5e74cf-6bb3-571c-b2d3-9b28be4a5a65', '順列', 'じゅんれつ', '異なる n 個から r 個を取り出して並べる: nPr', 'nPr = n! / (n − r)!', 'romaji', 2, 12),
  ('4e7ac396-bc89-50d4-86df-625db20ad460', '5c5e74cf-6bb3-571c-b2d3-9b28be4a5a65', '組合せ', 'くみあわせ', '異なる n 個から r 個を取り出す: nCr', 'nCr = n! / (r!(n − r)!)', 'romaji', 2, 13),
  ('8ca4cdd1-6e37-5a46-b8c9-97f00f637d0f', '5c5e74cf-6bb3-571c-b2d3-9b28be4a5a65', '確率', 'かくりつ', 'ある事柄の起こりやすさを 0 以上 1 以下の数で表したもの', '同様に確からしいとき、(その事柄が起こる場合の数) / (全体の場合の数)。', 'romaji', 1, 14),
  ('970d4bd4-abfd-556e-834d-e575e462c9f0', '5c5e74cf-6bb3-571c-b2d3-9b28be4a5a65', '期待値', 'きたいち', '（値 × その確率）の総和', 'くじの「平均的な賞金」などを表す。', 'romaji', 1, 15),
  ('1285555d-b40b-5d24-a4a1-32fb0a48d252', '5c5e74cf-6bb3-571c-b2d3-9b28be4a5a65', '等差数列', 'とうさすうれつ', '隣り合う項の差が一定の数列', '一般項 aₙ = a + (n − 1)d', 'romaji', 2, 16),
  ('96bf2e9b-f55d-5fba-8070-d377ec143e1c', '5c5e74cf-6bb3-571c-b2d3-9b28be4a5a65', '等比数列', 'とうひすうれつ', '隣り合う項の比が一定の数列', '一般項 aₙ = arⁿ⁻¹', 'romaji', 2, 17),
  ('620fcca5-47db-5e1c-bcce-aeb80dba8641', '5c5e74cf-6bb3-571c-b2d3-9b28be4a5a65', '漸化式', 'ぜんかしき', '前の項から次の項を決める関係式', '例: aₙ₊₁ = 2aₙ + 1', 'romaji', 2, 18),
  ('87b400ea-3383-598f-8681-811e41e1f945', '5c5e74cf-6bb3-571c-b2d3-9b28be4a5a65', '微分', 'びぶん', '関数の瞬間の変化の割合（接線の傾き）を求めること', '(xⁿ)'' = nxⁿ⁻¹', 'romaji', 1, 19),
  ('a1c70835-5bf9-5430-8b2f-51941dea93e4', '5c5e74cf-6bb3-571c-b2d3-9b28be4a5a65', '積分', 'せきぶん', '微分の逆の演算。面積を求めるのに使う', '∫xⁿ dx = xⁿ⁺¹ / (n + 1) + C', 'romaji', 1, 20),
  ('dac15aeb-8be9-5ce2-8c22-a1cd46aac4d6', '5c5e74cf-6bb3-571c-b2d3-9b28be4a5a65', '導関数', 'どうかんすう', 'f(x) を微分して得られる関数 f''(x)', 'f''(x) = lim[h→0] (f(x + h) − f(x)) / h', 'romaji', 2, 21),
  ('24eb0598-fbcd-5b44-9503-408426bf45e6', '5c5e74cf-6bb3-571c-b2d3-9b28be4a5a65', '対数', 'たいすう', 'a を何乗すると M になるか: log_a M', 'a^p = M ⇔ p = log_a M', 'romaji', 1, 22),
  ('6f54f3fc-62a0-5815-9c24-d99095f3bd47', '5c5e74cf-6bb3-571c-b2d3-9b28be4a5a65', 'ベクトル', 'べくとる', '向きと大きさをもつ量', '成分表示 a = (a₁, a₂)。内積 a・b = |a||b|cosθ', 'romaji', 1, 23),
  ('c533f05f-57a5-587c-8594-4851d02284cb', '5c5e74cf-6bb3-571c-b2d3-9b28be4a5a65', '標準偏差', 'ひょうじゅんへんさ', '分散の正の平方根', 'データの散らばりの度合いを、元のデータと同じ単位で表す。', 'romaji', 3, 24);

-- 理科 基本用語（物理・化学・生物・地学）（26問）
insert into public.question_sets (id, subject, title, description, is_public, is_official_test_pool, created_by)
values ('9bb7b37e-4699-5b9a-a22f-a9ccb52ebe90', 'science', '理科 基本用語（物理・化学・生物・地学）', '理科4分野の基本用語。解説の【】に分野を示しています。', true, false, null)
on conflict (id) do update set subject = excluded.subject, title = excluded.title, description = excluded.description,
  is_public = excluded.is_public, is_official_test_pool = excluded.is_official_test_pool;
delete from public.questions where set_id = '9bb7b37e-4699-5b9a-a22f-a9ccb52ebe90';
insert into public.questions (id, set_id, display_text, reading_kana, prompt_hint, explanation, input_type, difficulty, sort_order) values
  ('d44f04fd-2fd9-54d4-a7ef-7b952486fda1', '9bb7b37e-4699-5b9a-a22f-a9ccb52ebe90', '慣性の法則', 'かんせいのほうそく', '力がはたらかなければ、物体は静止または等速直線運動を続ける', '【物理】ニュートンの運動の第1法則。', 'romaji', 3, 0),
  ('060128b3-8023-5d10-b0f9-96abe6459643', '9bb7b37e-4699-5b9a-a22f-a9ccb52ebe90', '加速度', 'かそくど', '単位時間あたりの速度の変化（m/s²）', '【物理】運動方程式 ma = F。', 'romaji', 1, 1),
  ('a049fcff-7895-5b31-9f69-82b291fc465f', '9bb7b37e-4699-5b9a-a22f-a9ccb52ebe90', '運動エネルギー', 'うんどうえねるぎー', '運動している物体がもつエネルギー: ½mv²', '【物理】位置エネルギーとの和を力学的エネルギーという。', 'romaji', 3, 2),
  ('6957e574-a768-59bb-a192-f0acad4705a4', '9bb7b37e-4699-5b9a-a22f-a9ccb52ebe90', '万有引力', 'ばんゆういんりょく', '質量をもつすべての物体の間にはたらく引き合う力', '【物理】F = G·Mm / r²', 'romaji', 3, 3),
  ('228ab70c-625f-506f-a61b-f2a7866f7bfe', '9bb7b37e-4699-5b9a-a22f-a9ccb52ebe90', '屈折', 'くっせつ', '波が異なる媒質に進むとき、進行方向が変わる現象', '【物理】光がプリズムで分かれるのも屈折による。', 'romaji', 1, 4),
  ('f9f2ec70-b831-5326-902a-703839e80487', '9bb7b37e-4699-5b9a-a22f-a9ccb52ebe90', 'オームの法則', 'おーむのほうそく', 'V = RI', '【物理】電圧 V は電流 I と抵抗 R の積に等しい。', 'romaji', 2, 5),
  ('098d812b-fad4-5335-a9b3-bc4f732b3181', '9bb7b37e-4699-5b9a-a22f-a9ccb52ebe90', '原子番号', 'げんしばんごう', '原子核に含まれる陽子の数', '【化学】元素の種類を決める。', 'romaji', 2, 6),
  ('e8a4c4ca-fc40-51dd-a77f-c5bf658d7a6a', '9bb7b37e-4699-5b9a-a22f-a9ccb52ebe90', '同位体', 'どういたい', '陽子の数が同じで、中性子の数が異なる原子どうし', '【化学】例: ¹H と ²H（重水素）。アイソトープ。', 'romaji', 2, 7),
  ('c15d2409-b5e6-5296-832e-2d5552e887e6', '9bb7b37e-4699-5b9a-a22f-a9ccb52ebe90', '共有結合', 'きょうゆうけつごう', '原子どうしが価電子を出し合い、電子対を共有する結合', '【化学】H₂O、CO₂ などの分子をつくる。', 'romaji', 3, 8),
  ('a2d18413-e9c0-53b0-99c3-0d16a1a464a2', '9bb7b37e-4699-5b9a-a22f-a9ccb52ebe90', '物質量', 'ぶっしつりょう', 'アボガドロ定数個の粒子の集まりを 1 mol とする量', '【化学】アボガドロ定数 6.02 × 10²³ /mol。', 'romaji', 2, 9),
  ('c0ee1f65-3137-5955-a22c-21a1c06b4ffc', '9bb7b37e-4699-5b9a-a22f-a9ccb52ebe90', '中和', 'ちゅうわ', '酸と塩基が反応して、互いの性質を打ち消し合うこと', '【化学】H⁺ + OH⁻ → H₂O', 'romaji', 1, 10),
  ('dea21ff6-cb38-5e49-9e28-5d1e2bb329de', '9bb7b37e-4699-5b9a-a22f-a9ccb52ebe90', '酸化還元反応', 'さんかかんげんはんのう', '電子の受け渡しをともなう反応', '【化学】電子を失うのが酸化、受け取るのが還元。', 'romaji', 3, 11),
  ('453a9345-fab9-5a7b-80e8-ebede3caec7d', '9bb7b37e-4699-5b9a-a22f-a9ccb52ebe90', '触媒', 'しょくばい', '自身は変化せず、反応の速さを変える物質', '【化学】活性化エネルギーを下げる。生体内では酵素がはたらく。', 'romaji', 2, 12),
  ('c2101096-af44-5cff-8ee5-d87fdeed9020', '9bb7b37e-4699-5b9a-a22f-a9ccb52ebe90', '光合成', 'こうごうせい', '光エネルギーを用いて二酸化炭素と水から有機物をつくるはたらき', '【生物】葉緑体で行われ、酸素が発生する。', 'romaji', 2, 13),
  ('816975c8-ebb3-5500-9ce8-37708743ceec', '9bb7b37e-4699-5b9a-a22f-a9ccb52ebe90', '細胞膜', 'さいぼうまく', '細胞の内外を仕切る膜', '【生物】リン脂質の二重層にタンパク質が埋め込まれている。', 'romaji', 2, 14),
  ('62536d91-951e-5811-b658-2354b195651d', '9bb7b37e-4699-5b9a-a22f-a9ccb52ebe90', '遺伝子', 'いでんし', '形質を決める遺伝情報の単位', '【生物】本体は DNA の塩基配列。', 'romaji', 1, 15),
  ('b7159fa4-2d1c-5b96-ba84-7e9ddaddee83', '9bb7b37e-4699-5b9a-a22f-a9ccb52ebe90', '恒常性', 'こうじょうせい', '体内環境を一定の範囲に保とうとする性質', '【生物】ホメオスタシス。体温や血糖濃度の調節など。', 'romaji', 2, 16),
  ('b8dab350-3ebe-521e-a7ca-588c4d89f7d5', '9bb7b37e-4699-5b9a-a22f-a9ccb52ebe90', '酵素', 'こうそ', '生体内の化学反応を促進するタンパク質', '【生物】特定の物質（基質）にだけはたらく（基質特異性）。', 'romaji', 1, 17),
  ('05a38650-7c86-586e-80d8-f38669707a42', '9bb7b37e-4699-5b9a-a22f-a9ccb52ebe90', '生態系', 'せいたいけい', '生物とそれを取り巻く環境をひとまとまりとしてとらえたもの', '【生物】生産者・消費者・分解者からなる。', 'romaji', 2, 18),
  ('7081c6a3-1756-5119-97b8-4d518e9817b6', '9bb7b37e-4699-5b9a-a22f-a9ccb52ebe90', 'ミトコンドリア', 'みとこんどりあ', '呼吸によってエネルギー（ATP）を取り出す細胞小器官', '【生物】独自の DNA をもつ。', 'romaji', 2, 19),
  ('f0d348f5-9e15-509e-9284-e6690d8c7aeb', '9bb7b37e-4699-5b9a-a22f-a9ccb52ebe90', 'プレート', 'ぷれーと', '地球の表面をおおう、厚さ数十〜百数十 km の岩盤', '【地学】プレートの運動で地震や火山活動が起こる。', 'romaji', 1, 20),
  ('c0ee6218-683e-51d9-8327-6c77fdd45e99', '9bb7b37e-4699-5b9a-a22f-a9ccb52ebe90', '震源', 'しんげん', '地震が発生した地下の場所', '【地学】その真上の地表の点を震央という。', 'romaji', 1, 21),
  ('00ed4073-747b-5c1d-92e6-171f4fdd9eff', '9bb7b37e-4699-5b9a-a22f-a9ccb52ebe90', '偏西風', 'へんせいふう', '中緯度の上空を西から東へ吹く風', '【地学】日本の天気が西から変わる原因。', 'romaji', 2, 22),
  ('9dee6474-cb87-5fa1-8927-468b3ef357fd', '9bb7b37e-4699-5b9a-a22f-a9ccb52ebe90', '火成岩', 'かせいがん', 'マグマが冷えて固まった岩石', '【地学】火山岩（急冷）と深成岩（徐冷）に分けられる。', 'romaji', 2, 23),
  ('3d5fccb9-0e06-52a6-a914-03506bb4c5b1', '9bb7b37e-4699-5b9a-a22f-a9ccb52ebe90', '地層累重の法則', 'ちそうるいじゅうのほうそく', '地層は下にあるものほど古い', '【地学】地層が逆転していない場合に成り立つ。', 'romaji', 3, 24),
  ('d7f13998-b918-59c5-b974-9bb47213e355', '9bb7b37e-4699-5b9a-a22f-a9ccb52ebe90', '黒点', 'こくてん', '太陽の表面に見える、周囲より温度の低い部分', '【地学】約 4000 ℃。数の増減は約 11 年周期。', 'romaji', 1, 25);

-- 政治・経済 基本用語（14問）
insert into public.question_sets (id, subject, title, description, is_public, is_official_test_pool, created_by)
values ('6776c1d3-151b-5ee6-9009-311f1a9e1eaf', 'social', '政治・経済 基本用語', '公共・政治経済の基本用語。', true, false, null)
on conflict (id) do update set subject = excluded.subject, title = excluded.title, description = excluded.description,
  is_public = excluded.is_public, is_official_test_pool = excluded.is_official_test_pool;
delete from public.questions where set_id = '6776c1d3-151b-5ee6-9009-311f1a9e1eaf';
insert into public.questions (id, set_id, display_text, reading_kana, prompt_hint, explanation, input_type, difficulty, sort_order) values
  ('ed52849b-4598-502b-83db-99185c0406a3', '6776c1d3-151b-5ee6-9009-311f1a9e1eaf', '三権分立', 'さんけんぶんりつ', '立法・行政・司法の権力を分け、互いに抑制させるしくみ', 'モンテスキューが『法の精神』で説いた。', 'romaji', 2, 0),
  ('d502539a-86b6-5d3d-a57c-ea5f6647fdb5', '6776c1d3-151b-5ee6-9009-311f1a9e1eaf', '国民主権', 'こくみんしゅけん', '国の政治のあり方を最終的に決める力が国民にあること', '日本国憲法の三大原則の一つ。', 'romaji', 2, 1),
  ('d5313da2-9239-5bbe-b9de-9cb08ed64497', '6776c1d3-151b-5ee6-9009-311f1a9e1eaf', '基本的人権', 'きほんてきじんけん', '人が生まれながらにもつ、侵すことのできない権利', '自由権・平等権・社会権・参政権・請求権など。', 'romaji', 3, 2),
  ('dceff76b-da4e-5c85-877b-1cd5434d3071', '6776c1d3-151b-5ee6-9009-311f1a9e1eaf', '立憲主義', 'りっけんしゅぎ', '憲法によって国家権力を制限し、人権を守る考え方', '「法の支配」と深く結びつく。', 'romaji', 2, 3),
  ('d776a161-c6d3-5a39-85c6-e567db140c2f', '6776c1d3-151b-5ee6-9009-311f1a9e1eaf', '違憲審査権', 'いけんしんさけん', '法律などが憲法に違反していないかを判断する権限', 'すべての裁判所がもつ。最高裁判所は「憲法の番人」と呼ばれる。', 'romaji', 2, 4),
  ('ceca7a38-fad2-5fa1-a775-d8885d717882', '6776c1d3-151b-5ee6-9009-311f1a9e1eaf', '内閣不信任決議', 'ないかくふしんにんけつぎ', '衆議院が内閣を信任しないと議決すること', '可決されると、内閣は10日以内に衆議院を解散するか総辞職する。', 'romaji', 3, 5),
  ('88ba0438-9f44-5f2a-809b-31dba938364c', '6776c1d3-151b-5ee6-9009-311f1a9e1eaf', '地方自治', 'ちほうじち', '地域の政治を住民の意思に基づいて行うこと', '「民主主義の学校」と呼ばれる（ブライス）。', 'romaji', 2, 6),
  ('849ca515-cede-5587-bf29-9e9026aeb070', '6776c1d3-151b-5ee6-9009-311f1a9e1eaf', '選挙権', 'せんきょけん', '選挙で投票する権利', '2016年から18歳以上に引き下げられた。', 'romaji', 2, 7),
  ('1704ca9f-9d24-57d1-9006-15abae04adbe', '6776c1d3-151b-5ee6-9009-311f1a9e1eaf', '公共の福祉', 'こうきょうのふくし', '社会全体の利益。人権どうしの衝突を調整する原理', '人権が制限される根拠として憲法に定められている。', 'romaji', 3, 8),
  ('64de0ae1-dd67-5b9f-a6c8-cd58bfd0ecc6', '6776c1d3-151b-5ee6-9009-311f1a9e1eaf', '需要と供給', 'じゅようときょうきゅう', '買いたい量と売りたい量。その一致で価格が決まる', '需要曲線と供給曲線の交点が均衡価格。', 'romaji', 3, 9),
  ('7a94f775-1d0c-5ca4-b5ae-9eef0ac8f2aa', '6776c1d3-151b-5ee6-9009-311f1a9e1eaf', '国内総生産', 'こくないそうせいさん', '一定期間に国内で生み出された付加価値の合計（GDP）', '経済規模の代表的な指標。', 'romaji', 3, 10),
  ('72d7dc5a-3eed-54ec-9120-ee743ebb7bc1', '6776c1d3-151b-5ee6-9009-311f1a9e1eaf', '累進課税', 'るいしんかぜい', '所得が高いほど税率が高くなるしくみ', '所得の再分配の機能をもつ。', 'romaji', 2, 11),
  ('cdcd2620-a4a7-50cc-8d5b-fd7b60711f51', '6776c1d3-151b-5ee6-9009-311f1a9e1eaf', '社会保障', 'しゃかいほしょう', '病気・老齢・失業などの生活上の困難を社会全体で支える制度', '社会保険・公的扶助・社会福祉・公衆衛生の4つが柱。', 'romaji', 2, 12),
  ('0fff06b8-c2ba-571b-a9b6-f57327d36f05', '6776c1d3-151b-5ee6-9009-311f1a9e1eaf', '為替相場', 'かわせそうば', '異なる通貨を交換するときの比率', '1ドル=100円が120円になるのは円安。', 'romaji', 2, 13);

-- 日本史 用語・年号（18問）
insert into public.question_sets (id, subject, title, description, is_public, is_official_test_pool, created_by)
values ('59759b98-e646-582b-86e4-bc2a6b535e1c', 'social', '日本史 用語・年号', '日本史の重要用語と年号。年号は数字キーで入力します。', true, false, null)
on conflict (id) do update set subject = excluded.subject, title = excluded.title, description = excluded.description,
  is_public = excluded.is_public, is_official_test_pool = excluded.is_official_test_pool;
delete from public.questions where set_id = '59759b98-e646-582b-86e4-bc2a6b535e1c';
insert into public.questions (id, set_id, display_text, reading_kana, prompt_hint, explanation, input_type, difficulty, sort_order) values
  ('b790b634-d107-5a50-8e02-b30ec8f8ec32', '59759b98-e646-582b-86e4-bc2a6b535e1c', '大化の改新', 'たいかのかいしん', '645年、中大兄皇子と中臣鎌足が始めた政治改革', '蘇我氏を倒し（乙巳の変）、天皇中心の国家づくりを進めた。', 'romaji', 2, 0),
  ('27c263da-9fc2-5e8d-aba0-cd8b1fe97d82', '59759b98-e646-582b-86e4-bc2a6b535e1c', '墾田永年私財法', 'こんでんえいねんしざいほう', '743年、開墾した土地の永久私有を認めた法', '荘園が生まれるきっかけとなった。', 'romaji', 3, 1),
  ('8d245d1f-ea4b-528c-a2ee-fc98719450aa', '59759b98-e646-582b-86e4-bc2a6b535e1c', '摂関政治', 'せっかんせいじ', '藤原氏が摂政・関白として行った政治', '11世紀前半の藤原道長・頼通のときに全盛となった。', 'romaji', 2, 2),
  ('60ea1816-222c-5ed6-a0ff-49d63919e192', '59759b98-e646-582b-86e4-bc2a6b535e1c', '御成敗式目', 'ごせいばいしきもく', '1232年、北条泰時が定めた武家の法', '貞永式目ともいう。最初の武家法。', 'romaji', 3, 3),
  ('90eb9c31-ea41-58a8-a9ac-6c4d4295dbf6', '59759b98-e646-582b-86e4-bc2a6b535e1c', '応仁の乱', 'おうにんのらん', '1467年に始まった、京都を中心とする大乱', '将軍のあとつぎ問題などが原因。戦国時代の始まりとされる。', 'romaji', 2, 4),
  ('dc0286e1-b520-5ba7-81ee-72cabcb38733', '59759b98-e646-582b-86e4-bc2a6b535e1c', '楽市楽座', 'らくいちらくざ', '市場の税を免除し、座の特権を廃止した政策', '織田信長が安土城下などで行った。', 'romaji', 2, 5),
  ('e8db968c-b7f1-5309-a565-296d6daefd5b', '59759b98-e646-582b-86e4-bc2a6b535e1c', '関ヶ原の戦い', 'せきがはらのたたかい', '1600年、徳川家康が石田三成らを破った戦い', '「天下分け目の戦い」と呼ばれる。', 'romaji', 3, 6),
  ('d330cf44-ec62-5d22-a9b3-926056d56342', '59759b98-e646-582b-86e4-bc2a6b535e1c', '参勤交代', 'さんきんこうたい', '大名に江戸と領地を1年おきに往復させた制度', '1635年、徳川家光が武家諸法度で制度化した。', 'romaji', 2, 7),
  ('e2808153-7b09-5fe3-92ed-ad8b4acba08d', '59759b98-e646-582b-86e4-bc2a6b535e1c', '明治維新', 'めいじいしん', '江戸幕府の滅亡から始まる近代国家形成の改革', '廃藩置県・学制・徴兵令・地租改正などが行われた。', 'romaji', 2, 8),
  ('c021cfca-222d-523e-a30e-fad8dccc95dd', '59759b98-e646-582b-86e4-bc2a6b535e1c', '大日本帝国憲法', 'だいにほんていこくけんぽう', '1889年に発布された、天皇が定めた欽定憲法', '伊藤博文らがドイツ（プロイセン）の憲法を参考に起草した。', 'romaji', 3, 9),
  ('1fba039f-8f6f-5b0d-a266-122971a23e82', '59759b98-e646-582b-86e4-bc2a6b535e1c', '産業革命', 'さんぎょうかくめい', '機械の発明による生産と社会の大きな変化', '18世紀後半のイギリスで始まった。', 'romaji', 3, 10),
  ('4704e472-731f-53d2-a286-644f8c4d8418', '59759b98-e646-582b-86e4-bc2a6b535e1c', '第一次世界大戦', 'だいいちじせかいたいせん', '1914年に始まった世界規模の戦争', 'サラエボ事件をきっかけに始まった。', 'romaji', 3, 11),
  ('f6b72076-be37-5c4c-9e9a-14b90fa86a58', '59759b98-e646-582b-86e4-bc2a6b535e1c', 'ポツダム宣言', 'ぽつだむせんげん', '1945年、日本に無条件降伏を求めた宣言', '日本は1945年8月14日に受諾を決定した。', 'romaji', 2, 12),
  ('5eca6dcc-3e44-561f-b619-eff2de899b55', '59759b98-e646-582b-86e4-bc2a6b535e1c', '日本国憲法', 'にほんこくけんぽう', '1946年11月3日公布、1947年5月3日施行', '国民主権・基本的人権の尊重・平和主義が三大原則。', 'romaji', 3, 13),
  ('29253957-4a9d-5f34-9c1c-72410ee2c1b6', '59759b98-e646-582b-86e4-bc2a6b535e1c', '1543年 鉄砲伝来', '1543ねんてっぽうでんらい', '種子島に漂着したポルトガル人が鉄砲を伝えた', '戦い方や城のつくりを大きく変えた。', 'romaji', 4, 14),
  ('7291d434-933d-50aa-83c9-baf4a77eb415', '59759b98-e646-582b-86e4-bc2a6b535e1c', '1603年 江戸幕府の成立', '1603ねんえどばくふのせいりつ', '徳川家康が征夷大将軍に任じられた', '以後、約260年続いた。', 'romaji', 4, 15),
  ('6048fc55-487d-5284-803d-8d6395524f36', '59759b98-e646-582b-86e4-bc2a6b535e1c', '1853年 ペリー来航', '1853ねんぺりーらいこう', 'アメリカの使節が浦賀に来航し、開国を求めた', '翌1854年に日米和親条約が結ばれた。', 'romaji', 3, 16),
  ('e596f99c-fe48-54aa-9121-3b2e148f800b', '59759b98-e646-582b-86e4-bc2a6b535e1c', '1951年 サンフランシスコ平和条約', '1951ねんさんふらんしすこへいわじょうやく', '日本が独立を回復した条約', '同日、日米安全保障条約も結ばれた。条約の発効は1952年。', 'romaji', 5, 17);

-- 評価テスト出題プール（英語）（20問）
insert into public.question_sets (id, subject, title, description, is_public, is_official_test_pool, created_by)
values ('e65e9c9b-c939-5b0a-832d-f9e5a30ca5b2', 'english', '評価テスト出題プール（英語）', '評価テスト専用。受験ごとに難易度・入力種別が均等になるよう抽出して出題します。', false, true, null)
on conflict (id) do update set subject = excluded.subject, title = excluded.title, description = excluded.description,
  is_public = excluded.is_public, is_official_test_pool = excluded.is_official_test_pool;
delete from public.questions where set_id = 'e65e9c9b-c939-5b0a-832d-f9e5a30ca5b2';
insert into public.questions (id, set_id, display_text, reading_kana, prompt_hint, explanation, input_type, difficulty, sort_order) values
  ('e801bd26-d6cc-561d-ac92-f8b7804178a7', 'e65e9c9b-c939-5b0a-832d-f9e5a30ca5b2', 'book', null, null, null, 'english', 1, 0),
  ('7a56612a-5526-55ac-87f7-1ebee0dde329', 'e65e9c9b-c939-5b0a-832d-f9e5a30ca5b2', 'school', null, null, null, 'english', 1, 1),
  ('cbcd1203-ea93-5969-8212-bb3e6695f9ec', 'e65e9c9b-c939-5b0a-832d-f9e5a30ca5b2', 'library', null, null, null, 'english', 1, 2),
  ('75800007-4227-5fec-ae9c-8adbdffe1e61', 'e65e9c9b-c939-5b0a-832d-f9e5a30ca5b2', 'environment', null, null, null, 'english', 2, 3),
  ('5c2c823d-97d8-59e2-a7ae-d0a88df8eecf', 'e65e9c9b-c939-5b0a-832d-f9e5a30ca5b2', 'I am a student.', null, null, null, 'english', 2, 4),
  ('18c13334-ee03-5fa2-9cf4-1062676f7494', 'e65e9c9b-c939-5b0a-832d-f9e5a30ca5b2', 'She plays the piano.', null, null, null, 'english', 3, 5),
  ('08cf5df5-b308-5524-9582-a4e0c09446fb', 'e65e9c9b-c939-5b0a-832d-f9e5a30ca5b2', 'How are you today?', null, null, null, 'english', 3, 6),
  ('37559088-bc98-5662-b2fe-a5e69d16be7f', 'e65e9c9b-c939-5b0a-832d-f9e5a30ca5b2', 'I have been to Kyoto twice.', null, null, null, 'english', 4, 7),
  ('ea47d55a-17dc-5a4f-b221-158ea129d100', 'e65e9c9b-c939-5b0a-832d-f9e5a30ca5b2', 'English is spoken in many countries.', null, null, null, 'english', 4, 8),
  ('acd27c08-b68c-5bf6-a5e1-98f2da5400e4', 'e65e9c9b-c939-5b0a-832d-f9e5a30ca5b2', 'What do you want to be in the future?', null, null, null, 'english', 4, 9),
  ('fe5ada5d-8f74-5a86-b696-2b89a450fe25', 'e65e9c9b-c939-5b0a-832d-f9e5a30ca5b2', 'If it rains tomorrow, I will stay home.', null, null, null, 'english', 4, 10),
  ('aad8e2fd-3a01-588e-85a8-194106429e6a', 'e65e9c9b-c939-5b0a-832d-f9e5a30ca5b2', 'The man who is talking with Ken is my father.', null, null, null, 'english', 5, 11),
  ('e12bc3c5-65e8-5bc0-9a5b-0dd2bc640d73', 'e65e9c9b-c939-5b0a-832d-f9e5a30ca5b2', 'I wish I could speak French as well as you.', null, null, null, 'english', 5, 12),
  ('43d6e5d6-f8f6-50ce-b60f-5f194d116927', 'e65e9c9b-c939-5b0a-832d-f9e5a30ca5b2', 'It is important for us to protect the environment.', null, null, null, 'english', 5, 13),
  ('4d7f2e46-6fc1-5363-a51d-de8d630aff32', 'e65e9c9b-c939-5b0a-832d-f9e5a30ca5b2', 'She has been studying English since she was ten years old.', null, null, null, 'english', 5, 14),
  ('4372808d-98b8-58b6-a9ff-aa9b59ecfa83', 'e65e9c9b-c939-5b0a-832d-f9e5a30ca5b2', '単語', 'たんご', null, null, 'romaji', 1, 15),
  ('e2b05c45-ca12-5763-a9aa-746c62d9cee3', 'e65e9c9b-c939-5b0a-832d-f9e5a30ca5b2', '関係代名詞', 'かんけいだいめいし', null, null, 'romaji', 3, 16),
  ('104860e2-dfaf-51c5-8d7d-7cf12167bec0', 'e65e9c9b-c939-5b0a-832d-f9e5a30ca5b2', '現在完了形', 'げんざいかんりょうけい', null, null, 'romaji', 3, 17),
  ('26a7a685-3718-5129-b443-9c455c7a837c', 'e65e9c9b-c939-5b0a-832d-f9e5a30ca5b2', '受動態は過去分詞を使う。', 'じゅどうたいはかこぶんしをつかう。', null, null, 'romaji', 4, 18),
  ('9dac32fc-825e-5be9-8d5b-6cceb968b82b', 'e65e9c9b-c939-5b0a-832d-f9e5a30ca5b2', '英文を読むときは主語と動詞を探す。', 'えいぶんをよむときはしゅごとどうしをさがす。', null, null, 'romaji', 5, 19);

-- 評価テスト出題プール（情報）（20問）
insert into public.question_sets (id, subject, title, description, is_public, is_official_test_pool, created_by)
values ('443166d6-6135-5e51-b5c3-01c6f92615f9', 'info', '評価テスト出題プール（情報）', '評価テスト専用。受験ごとに難易度・入力種別が均等になるよう抽出して出題します。', false, true, null)
on conflict (id) do update set subject = excluded.subject, title = excluded.title, description = excluded.description,
  is_public = excluded.is_public, is_official_test_pool = excluded.is_official_test_pool;
delete from public.questions where set_id = '443166d6-6135-5e51-b5c3-01c6f92615f9';
insert into public.questions (id, set_id, display_text, reading_kana, prompt_hint, explanation, input_type, difficulty, sort_order) values
  ('59f73dcd-ccb6-5aca-8077-2e7de51ffac0', '443166d6-6135-5e51-b5c3-01c6f92615f9', '情報', 'じょうほう', null, null, 'romaji', 2, 0),
  ('76ff9409-3c7e-5ca1-a90b-6daf4a465c53', '443166d6-6135-5e51-b5c3-01c6f92615f9', '暗号化', 'あんごうか', null, null, 'romaji', 2, 1),
  ('c3ce962b-830f-5af8-b93d-edb68abf99a5', '443166d6-6135-5e51-b5c3-01c6f92615f9', '二進法', 'にしんほう', null, null, 'romaji', 2, 2),
  ('2be3ccb4-a502-54b8-b68d-34252134bb83', '443166d6-6135-5e51-b5c3-01c6f92615f9', '著作権', 'ちょさくけん', null, null, 'romaji', 2, 3),
  ('78c91dbb-ca2e-5072-9b0e-e0533b845f6f', '443166d6-6135-5e51-b5c3-01c6f92615f9', '個人情報', 'こじんじょうほう', null, null, 'romaji', 2, 4),
  ('4c60397f-70c6-5bdd-863a-c28cb51e3cef', '443166d6-6135-5e51-b5c3-01c6f92615f9', '情報モラル', 'じょうほうもらる', null, null, 'romaji', 2, 5),
  ('7ea3a4d7-c767-5cdc-98aa-2d91501d05f8', '443166d6-6135-5e51-b5c3-01c6f92615f9', '変数に値を代入する。', 'へんすうにあたいをだいにゅうする。', null, null, 'romaji', 4, 6),
  ('1cc8bd1e-bceb-5144-b7a7-ba782d84a2b1', '443166d6-6135-5e51-b5c3-01c6f92615f9', 'パスワードは他人に教えない。', 'ぱすわーどはたにんにおしえない。', null, null, 'romaji', 4, 7),
  ('16cdc3af-6509-5b26-905d-ba276dc7a4ea', '443166d6-6135-5e51-b5c3-01c6f92615f9', 'アルゴリズムは問題を解く手順である。', 'あるごりずむはもんだいをとくてじゅんである。', null, null, 'romaji', 5, 8),
  ('6b6df14a-2ac0-5ca4-9420-1c25e8c0df0d', '443166d6-6135-5e51-b5c3-01c6f92615f9', 'データを可視化すると傾向がわかりやすい。', 'でーたをかしかするとけいこうがわかりやすい。', null, null, 'romaji', 5, 9),
  ('c944264e-6e71-5f69-a4df-3ad02131caa9', '443166d6-6135-5e51-b5c3-01c6f92615f9', '情報セキュリティの三要素は機密性・完全性・可用性である。', 'じょうほうせきゅりてぃのさんようそはきみつせい・かんぜんせい・かようせいである。', null, null, 'romaji', 5, 10),
  ('60b71d04-8c98-53be-9e59-ea89dff2cddc', '443166d6-6135-5e51-b5c3-01c6f92615f9', 'CPU', null, null, null, 'english', 1, 11),
  ('ed724092-9816-5cc2-8793-5d6d2dc254e7', '443166d6-6135-5e51-b5c3-01c6f92615f9', 'HTTP', null, null, null, 'english', 1, 12),
  ('22467200-764c-5137-9564-87afdc5eecde', '443166d6-6135-5e51-b5c3-01c6f92615f9', 'binary', null, null, null, 'english', 1, 13),
  ('648f3b47-d53f-539c-aaf7-019f5bb5c7e3', '443166d6-6135-5e51-b5c3-01c6f92615f9', 'algorithm', null, null, null, 'english', 2, 14),
  ('3b8bebb3-7fab-5e2f-9601-da8572d78b27', '443166d6-6135-5e51-b5c3-01c6f92615f9', 'x = x + 1', null, null, null, 'english', 2, 15),
  ('20a8dd74-9e49-56d3-b01c-91f72c2e537a', '443166d6-6135-5e51-b5c3-01c6f92615f9', 'print("Hello")', null, null, null, 'english', 2, 16),
  ('50244573-8288-547f-8e25-e7a04d6e7c87', '443166d6-6135-5e51-b5c3-01c6f92615f9', 'for i in range(10):', null, null, null, 'english', 3, 17),
  ('bd32959a-b777-5aa1-9185-4e8f6d574068', '443166d6-6135-5e51-b5c3-01c6f92615f9', 'https://example.com/index.html', null, null, null, 'english', 4, 18),
  ('5823f738-b45c-599e-843e-5ba8f9513918', '443166d6-6135-5e51-b5c3-01c6f92615f9', 'The Internet connects computers around the world.', null, null, null, 'english', 5, 19);

-- 評価テスト出題プール（国語）（20問）
insert into public.question_sets (id, subject, title, description, is_public, is_official_test_pool, created_by)
values ('ab1a38ac-78fd-5f25-8e67-ff093c613569', 'japanese', '評価テスト出題プール（国語）', '評価テスト専用。受験ごとに難易度・入力種別が均等になるよう抽出して出題します。', false, true, null)
on conflict (id) do update set subject = excluded.subject, title = excluded.title, description = excluded.description,
  is_public = excluded.is_public, is_official_test_pool = excluded.is_official_test_pool;
delete from public.questions where set_id = 'ab1a38ac-78fd-5f25-8e67-ff093c613569';
insert into public.questions (id, set_id, display_text, reading_kana, prompt_hint, explanation, input_type, difficulty, sort_order) values
  ('75b268db-010e-5826-ac90-f8dff226334e', 'ab1a38ac-78fd-5f25-8e67-ff093c613569', '推敲', 'すいこう', null, null, 'romaji', 1, 0),
  ('190e5bb3-f04d-5415-9a87-093b37dc41ac', 'ab1a38ac-78fd-5f25-8e67-ff093c613569', '矛盾', 'むじゅん', null, null, 'romaji', 1, 1),
  ('584b61e5-b990-5d6b-a68d-72670beb9cb4', 'ab1a38ac-78fd-5f25-8e67-ff093c613569', '比喩', 'ひゆ', null, null, 'romaji', 1, 2),
  ('4612e864-5ebc-519a-8f8b-34d172ebcc84', 'ab1a38ac-78fd-5f25-8e67-ff093c613569', '逆説', 'ぎゃくせつ', null, null, 'romaji', 2, 3),
  ('5bf3c625-ee3b-586b-ba9e-2ac5a17c988d', 'ab1a38ac-78fd-5f25-8e67-ff093c613569', '擬人法', 'ぎじんほう', null, null, 'romaji', 2, 4),
  ('c96e6f76-8d55-5c88-82cc-cb3abb73c4ad', 'ab1a38ac-78fd-5f25-8e67-ff093c613569', '体言止め', 'たいげんどめ', null, null, 'romaji', 2, 5),
  ('c4fa69b6-3e81-57a3-90df-fa37017b790d', 'ab1a38ac-78fd-5f25-8e67-ff093c613569', '枕草子', 'まくらのそうし', null, null, 'romaji', 2, 6),
  ('f20454b6-e244-57ee-8b16-2577b5cd0958', 'ab1a38ac-78fd-5f25-8e67-ff093c613569', '羅生門', 'らしょうもん', null, null, 'romaji', 2, 7),
  ('cbad2a74-4a2e-5e9f-919c-dfbe7f9295b6', 'ab1a38ac-78fd-5f25-8e67-ff093c613569', '春はあけぼの', 'はるはあけぼの', null, null, 'romaji', 2, 8),
  ('f7073447-3ff1-5c54-85a5-7ea09270905f', 'ab1a38ac-78fd-5f25-8e67-ff093c613569', '情けは人のためならず', 'なさけはひとのためならず', null, null, 'romaji', 3, 9),
  ('0c3fd2ec-71a5-5411-b085-9e196c32a6ec', 'ab1a38ac-78fd-5f25-8e67-ff093c613569', '今日は雨が降っている。', 'きょうはあめがふっている。', null, null, 'romaji', 3, 10),
  ('a6686174-3d25-5af3-a120-dad421e6b021', 'ab1a38ac-78fd-5f25-8e67-ff093c613569', '人は考える葦である。', 'ひとはかんがえるあしである。', null, null, 'romaji', 4, 11),
  ('6299ea9a-2ab0-57da-a3ed-51478b8a0ec1', 'ab1a38ac-78fd-5f25-8e67-ff093c613569', '祇園精舎の鐘の声', 'ぎをんしやうじやのかねのこゑ', null, null, 'romaji', 4, 12),
  ('4e2ddd0e-b4a9-5770-9ec8-c99520fbd7df', 'ab1a38ac-78fd-5f25-8e67-ff093c613569', '筆者の主張と根拠を区別して読む。', 'ひっしゃのしゅちょうとこんきょをくべつしてよむ。', null, null, 'romaji', 5, 13),
  ('cf68f420-8937-5b66-9ae1-a0eb6fc289d0', 'ab1a38ac-78fd-5f25-8e67-ff093c613569', '言葉は思考を形づくる道具である。', 'ことばはしこうをかたちづくるどうぐである。', null, null, 'romaji', 5, 14),
  ('5e9c84eb-d70d-5b26-b248-9794da98ccee', 'ab1a38ac-78fd-5f25-8e67-ff093c613569', '近代化は人々の生活を大きく変えた。', 'きんだいかはひとびとのせいかつをおおきくかえた。', null, null, 'romaji', 5, 15),
  ('20795874-3607-57e7-a931-61ee42f5733a', 'ab1a38ac-78fd-5f25-8e67-ff093c613569', '今は昔、竹取の翁といふ者ありけり。', 'いまはむかし、たけとりのおきなといふものありけり。', null, null, 'romaji', 5, 16),
  ('a51558f3-8d2f-5780-824a-73390355bb5c', 'ab1a38ac-78fd-5f25-8e67-ff093c613569', 'ゆく河の流れは絶えずして、しかももとの水にあらず。', 'ゆくかはのながれはたえずして、しかももとのみづにあらず。', null, null, 'romaji', 5, 17),
  ('804cc5cb-c885-5567-b247-7660680c8f4c', 'ab1a38ac-78fd-5f25-8e67-ff093c613569', '文章の要旨を百字以内でまとめなさい。', 'ぶんしょうのようしをひゃくじいないでまとめなさい。', null, null, 'romaji', 5, 18),
  ('ba0b8282-dff3-53ab-bf8f-134829ce7f5e', 'ab1a38ac-78fd-5f25-8e67-ff093c613569', '論理的に考える力は、すべての教科の土台になる。', 'ろんりてきにかんがえるちからは、すべてのきょうかのどだいになる。', null, null, 'romaji', 5, 19);

-- 評価テスト出題プール（数学）（21問）
insert into public.question_sets (id, subject, title, description, is_public, is_official_test_pool, created_by)
values ('cdbe59df-bd00-5239-a3a7-406b5701093a', 'math', '評価テスト出題プール（数学）', '評価テスト専用。受験ごとに難易度・入力種別が均等になるよう抽出して出題します。', false, true, null)
on conflict (id) do update set subject = excluded.subject, title = excluded.title, description = excluded.description,
  is_public = excluded.is_public, is_official_test_pool = excluded.is_official_test_pool;
delete from public.questions where set_id = 'cdbe59df-bd00-5239-a3a7-406b5701093a';
insert into public.questions (id, set_id, display_text, reading_kana, prompt_hint, explanation, input_type, difficulty, sort_order) values
  ('f90ffae7-2778-5a88-b470-7248f10289d8', 'cdbe59df-bd00-5239-a3a7-406b5701093a', '素数', 'そすう', null, null, 'romaji', 1, 0),
  ('752a3683-6b35-58e7-b922-3179506c42ed', 'cdbe59df-bd00-5239-a3a7-406b5701093a', '関数', 'かんすう', null, null, 'romaji', 1, 1),
  ('c2b06c23-2681-5b27-9268-acb263a97ef5', 'cdbe59df-bd00-5239-a3a7-406b5701093a', '微分', 'びぶん', null, null, 'romaji', 1, 2),
  ('6630ac13-3ed8-5a2a-9cb8-0adf177d4e33', 'cdbe59df-bd00-5239-a3a7-406b5701093a', '積分', 'せきぶん', null, null, 'romaji', 1, 3),
  ('562c0311-f9c7-528f-b5c8-96db517a0cca', 'cdbe59df-bd00-5239-a3a7-406b5701093a', '余弦定理', 'よげんていり', null, null, 'romaji', 2, 4),
  ('18aa3a2f-5c46-57e9-b1ac-ef74d5bad2b3', 'cdbe59df-bd00-5239-a3a7-406b5701093a', '二次方程式', 'にじほうていしき', null, null, 'romaji', 2, 5),
  ('2b7189b7-e42d-59fc-84c9-a081ded8ca57', 'cdbe59df-bd00-5239-a3a7-406b5701093a', '等差数列', 'とうさすうれつ', null, null, 'romaji', 2, 6),
  ('a2239118-4fdc-584f-851d-c929b06a2417', 'cdbe59df-bd00-5239-a3a7-406b5701093a', '条件付き確率', 'じょうけんつきかくりつ', null, null, 'romaji', 3, 7),
  ('8f78c0fd-e700-5129-a172-e7d8f3e551bc', 'cdbe59df-bd00-5239-a3a7-406b5701093a', '三角形の内角の和', 'さんかくけいのないかくのわ', null, null, 'romaji', 3, 8),
  ('2f7cc804-7770-5a1c-8d50-af9600d890c1', 'cdbe59df-bd00-5239-a3a7-406b5701093a', '二次関数の頂点を求める。', 'にじかんすうのちょうてんをもとめる。', null, null, 'romaji', 4, 9),
  ('46d374ef-637c-51c0-b7e1-264b9bc0c626', 'cdbe59df-bd00-5239-a3a7-406b5701093a', '円周率はおよそ三・一四である。', 'えんしゅうりつはおよそさん・いちよんである。', null, null, 'romaji', 5, 10),
  ('a31f0373-1a61-54d1-8abb-68ce9e678122', 'cdbe59df-bd00-5239-a3a7-406b5701093a', '相加平均は相乗平均以上である。', 'そうかへいきんはそうじょうへいきんいじょうである。', null, null, 'romaji', 5, 11),
  ('02760514-8883-59e6-bbc9-2239db282774', 'cdbe59df-bd00-5239-a3a7-406b5701093a', '指数関数のグラフは常にx軸より上にある。', 'しすうかんすうのぐらふはつねにえっくすじくよりうえにある。', null, null, 'romaji', 5, 12),
  ('e60e6ee2-b91b-5ade-a6da-17d45f8f606c', 'cdbe59df-bd00-5239-a3a7-406b5701093a', '平行四辺形の対角線はそれぞれの中点で交わる。', 'へいこうしへんけいのたいかくせんはそれぞれのちゅうてんでまじわる。', null, null, 'romaji', 5, 13),
  ('d87f6237-da10-517e-9d4c-2a5dbbb6cdd0', 'cdbe59df-bd00-5239-a3a7-406b5701093a', 'sin', null, null, null, 'english', 1, 14),
  ('975280cc-7760-590e-9e82-8f051cb1141a', 'cdbe59df-bd00-5239-a3a7-406b5701093a', 'vector', null, null, null, 'english', 1, 15),
  ('9ce88d79-10e7-5b2f-9560-7342e1197aa0', 'cdbe59df-bd00-5239-a3a7-406b5701093a', 'probability', null, null, null, 'english', 2, 16),
  ('46e7c856-9dec-5d22-8453-ae56421a529d', 'cdbe59df-bd00-5239-a3a7-406b5701093a', 'f(x) = 2x + 1', null, null, null, 'english', 2, 17),
  ('b131d0c7-39e5-5a20-9685-041274c40213', 'cdbe59df-bd00-5239-a3a7-406b5701093a', 'y = ax^2 + bx + c', null, null, null, 'english', 3, 18),
  ('7bf03c6f-81a8-5efa-ba5e-3779c713bfa9', 'cdbe59df-bd00-5239-a3a7-406b5701093a', 'The sum of the angles is 180 degrees.', null, null, null, 'english', 4, 19),
  ('e6a9259f-981a-5767-9dc3-5808444a795c', 'cdbe59df-bd00-5239-a3a7-406b5701093a', 'An even number is divisible by two without a remainder.', null, null, null, 'english', 5, 20);

-- 評価テスト出題プール（理科）（21問）
insert into public.question_sets (id, subject, title, description, is_public, is_official_test_pool, created_by)
values ('f778b672-ce5d-5189-a664-be075fcb2124', 'science', '評価テスト出題プール（理科）', '評価テスト専用。受験ごとに難易度・入力種別が均等になるよう抽出して出題します。', false, true, null)
on conflict (id) do update set subject = excluded.subject, title = excluded.title, description = excluded.description,
  is_public = excluded.is_public, is_official_test_pool = excluded.is_official_test_pool;
delete from public.questions where set_id = 'f778b672-ce5d-5189-a664-be075fcb2124';
insert into public.questions (id, set_id, display_text, reading_kana, prompt_hint, explanation, input_type, difficulty, sort_order) values
  ('0853cf83-0277-5eaa-816f-bd15cfeb9804', 'f778b672-ce5d-5189-a664-be075fcb2124', '原子', 'げんし', null, null, 'romaji', 1, 0),
  ('eebc6896-13f5-5309-afff-5788a175c7e7', 'f778b672-ce5d-5189-a664-be075fcb2124', '酸化', 'さんか', null, null, 'romaji', 1, 1),
  ('68db29b0-e34f-57ea-b23c-b9ea6f800b66', 'f778b672-ce5d-5189-a664-be075fcb2124', '遺伝子', 'いでんし', null, null, 'romaji', 1, 2),
  ('e1b5f1f6-9e4a-555a-9343-716fb8caad60', 'f778b672-ce5d-5189-a664-be075fcb2124', '光合成', 'こうごうせい', null, null, 'romaji', 2, 3),
  ('a3b3883f-bd64-5d9c-886f-ab5dd5302603', 'f778b672-ce5d-5189-a664-be075fcb2124', '細胞膜', 'さいぼうまく', null, null, 'romaji', 2, 4),
  ('763968ab-0b4a-53cd-abc2-ed8eba22bf95', 'f778b672-ce5d-5189-a664-be075fcb2124', '慣性の法則', 'かんせいのほうそく', null, null, 'romaji', 3, 5),
  ('8f38564c-024b-562f-a2f1-1d889b28a010', 'f778b672-ce5d-5189-a664-be075fcb2124', '中和反応', 'ちゅうわはんのう', null, null, 'romaji', 2, 6),
  ('a36690e6-6897-5bd5-9761-53845f0d7254', 'f778b672-ce5d-5189-a664-be075fcb2124', '運動エネルギー', 'うんどうえねるぎー', null, null, 'romaji', 3, 7),
  ('1cb30e2e-17d3-5ad6-a116-1bf5199ff67f', 'f778b672-ce5d-5189-a664-be075fcb2124', '生物は細胞からできている。', 'せいぶつはさいぼうからできている。', null, null, 'romaji', 4, 8),
  ('c159c11c-5fdd-5858-86d3-a4ab301f9987', 'f778b672-ce5d-5189-a664-be075fcb2124', '物体は力を受けると加速する。', 'ぶったいはちからをうけるとかそくする。', null, null, 'romaji', 4, 9),
  ('18d944f8-aa0d-551d-a1a3-64f8a2c44966', 'f778b672-ce5d-5189-a664-be075fcb2124', '植物は光を使って養分をつくる。', 'しょくぶつはひかりをつかってようぶんをつくる。', null, null, 'romaji', 5, 10),
  ('3eff0a74-269d-583f-baad-5dfaa65b24c9', 'f778b672-ce5d-5189-a664-be075fcb2124', '地球の表面はプレートでおおわれている。', 'ちきゅうのひょうめんはぷれーとでおおわれている。', null, null, 'romaji', 5, 11),
  ('13e9184b-7654-5f69-9a53-a6296ce8049f', 'f778b672-ce5d-5189-a664-be075fcb2124', '電流の大きさは電圧に比例し、抵抗に反比例する。', 'でんりゅうのおおきさはでんあつにひれいし、ていこうにはんぴれいする。', null, null, 'romaji', 5, 12),
  ('577f462d-8b1b-598c-ab7f-7f220a0ddff0', 'f778b672-ce5d-5189-a664-be075fcb2124', '炭酸水素ナトリウムを加熱すると二酸化炭素が発生する。', 'たんさんすいそなとりうむをかねつするとにさんかたんそがはっせいする。', null, null, 'romaji', 5, 13),
  ('6e534e74-cae7-557e-b5a9-7a11e91ad405', 'f778b672-ce5d-5189-a664-be075fcb2124', 'H2O', null, null, null, 'english', 1, 14),
  ('721059d4-74ac-5662-9a0a-c0db3ee63dfd', 'f778b672-ce5d-5189-a664-be075fcb2124', 'DNA', null, null, null, 'english', 1, 15),
  ('cd103073-6a85-59c4-a1cc-8e5f1cedd2a1', 'f778b672-ce5d-5189-a664-be075fcb2124', 'energy', null, null, null, 'english', 1, 16),
  ('e5f9d39a-fc1e-5858-8282-245ee35ac034', 'f778b672-ce5d-5189-a664-be075fcb2124', 'photosynthesis', null, null, null, 'english', 2, 17),
  ('18e7eb73-948f-57eb-a5b6-2ce19cb497b8', 'f778b672-ce5d-5189-a664-be075fcb2124', 'CO2 + H2O', null, null, null, 'english', 2, 18),
  ('7389c127-fdff-5d4b-8d61-9cecc9ecec8b', 'f778b672-ce5d-5189-a664-be075fcb2124', 'Newton''s laws of motion', null, null, null, 'english', 3, 19),
  ('115b0b4f-d3b4-583d-88f3-a38b8e005378', 'f778b672-ce5d-5189-a664-be075fcb2124', 'Every action has an equal and opposite reaction.', null, null, null, 'english', 5, 20);

-- 評価テスト出題プール（地歴・公民）（20問）
insert into public.question_sets (id, subject, title, description, is_public, is_official_test_pool, created_by)
values ('6d90800d-268a-539c-8824-a12cbbc8966a', 'social', '評価テスト出題プール（地歴・公民）', '評価テスト専用。受験ごとに難易度・入力種別が均等になるよう抽出して出題します。', false, true, null)
on conflict (id) do update set subject = excluded.subject, title = excluded.title, description = excluded.description,
  is_public = excluded.is_public, is_official_test_pool = excluded.is_official_test_pool;
delete from public.questions where set_id = '6d90800d-268a-539c-8824-a12cbbc8966a';
insert into public.questions (id, set_id, display_text, reading_kana, prompt_hint, explanation, input_type, difficulty, sort_order) values
  ('f5d13f49-14c5-5932-8cda-5b85a6b2a75e', '6d90800d-268a-539c-8824-a12cbbc8966a', '憲法', 'けんぽう', null, null, 'romaji', 1, 0),
  ('7e08af04-dc61-5a08-b54d-dd083b2ed714', '6d90800d-268a-539c-8824-a12cbbc8966a', '国会', 'こっかい', null, null, 'romaji', 1, 1),
  ('68084f34-2437-5585-8598-741a71c1d9be', '6d90800d-268a-539c-8824-a12cbbc8966a', '明治維新', 'めいじいしん', null, null, 'romaji', 2, 2),
  ('6ce9c47e-ee06-5c34-9391-4dfb16752108', '6d90800d-268a-539c-8824-a12cbbc8966a', '鎌倉幕府', 'かまくらばくふ', null, null, 'romaji', 2, 3),
  ('8cc83ecb-2c33-57c8-bf5b-55f4ff3ffa0c', '6d90800d-268a-539c-8824-a12cbbc8966a', '三権分立', 'さんけんぶんりつ', null, null, 'romaji', 2, 4),
  ('d696c1b6-cc1d-5a88-b283-931ff386028e', '6d90800d-268a-539c-8824-a12cbbc8966a', '産業革命', 'さんぎょうかくめい', null, null, 'romaji', 3, 5),
  ('7d081a13-c942-59c6-94a0-1e4559b7aacf', '6d90800d-268a-539c-8824-a12cbbc8966a', '基本的人権', 'きほんてきじんけん', null, null, 'romaji', 3, 6),
  ('584fec73-8ad9-5727-ac41-a98f8a621b2a', '6d90800d-268a-539c-8824-a12cbbc8966a', '大化の改新', 'たいかのかいしん', null, null, 'romaji', 2, 7),
  ('ec2fa876-b104-5a64-b242-213d9fe3931a', '6d90800d-268a-539c-8824-a12cbbc8966a', '需要と供給で価格が決まる。', 'じゅようときょうきゅうでかかくがきまる。', null, null, 'romaji', 4, 8),
  ('4ef58e6e-0cee-5acc-995a-40f23a7fb444', '6d90800d-268a-539c-8824-a12cbbc8966a', '江戸幕府は鎖国政策をとった。', 'えどばくふはさこくせいさくをとった。', null, null, 'romaji', 4, 9),
  ('387c3907-c2d4-5ab6-b96d-79f819f21557', '6d90800d-268a-539c-8824-a12cbbc8966a', '選挙は民主主義の基礎である。', 'せんきょはみんしゅしゅぎのきそである。', null, null, 'romaji', 4, 10),
  ('b5f0afc9-9be2-5361-a7cb-64fa90c03f26', '6d90800d-268a-539c-8824-a12cbbc8966a', '日本国憲法は国民主権を定めている。', 'にほんこくけんぽうはこくみんしゅけんをさだめている。', null, null, 'romaji', 5, 11),
  ('98ca9358-7188-5ca5-8aa5-3b7a7c35b7d7', '6d90800d-268a-539c-8824-a12cbbc8966a', '地球温暖化への対策が国際的に求められている。', 'ちきゅうおんだんかへのたいさくがこくさいてきにもとめられている。', null, null, 'romaji', 5, 12),
  ('bdb57580-e2e0-51fc-bb16-11e6ac0988ff', '6d90800d-268a-539c-8824-a12cbbc8966a', '第一次世界大戦の後に国際連盟が設立された。', 'だいいちじせかいたいせんのあとにこくさいれんめいがせつりつされた。', null, null, 'romaji', 5, 13),
  ('609aa802-c9df-546b-8166-5cad24c7e856', '6d90800d-268a-539c-8824-a12cbbc8966a', 'GDP', null, null, null, 'english', 1, 14),
  ('6a775b43-7752-55a8-8a6b-e1acd39302f5', '6d90800d-268a-539c-8824-a12cbbc8966a', 'democracy', null, null, null, 'english', 2, 15),
  ('188b6f15-518b-580f-960a-0bf5109fd6c2', '6d90800d-268a-539c-8824-a12cbbc8966a', 'United Nations', null, null, null, 'english', 2, 16),
  ('349ae296-7805-5b52-ad09-e4d19b8b251f', '6d90800d-268a-539c-8824-a12cbbc8966a', 'the Industrial Revolution', null, null, null, 'english', 3, 17),
  ('81685b37-6931-5a6e-8c7d-9c65f3da7728', '6d90800d-268a-539c-8824-a12cbbc8966a', 'All people are equal under the law.', null, null, null, 'english', 4, 18),
  ('a1debca6-7688-5c1e-86e8-cbfa0b35bc26', '6d90800d-268a-539c-8824-a12cbbc8966a', 'The Constitution guarantees the freedom of expression.', null, null, null, 'english', 5, 19);

commit;
