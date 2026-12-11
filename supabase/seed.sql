-- このファイルは scripts/build-seed.mts が生成します。直接編集しないでください。
-- 元データ: supabase/seed/questions/*.json
begin;

-- 英熟語 基本（30問）
insert into public.question_sets (id, subject, title, description, is_public, is_official_test_pool, created_by)
values ('6fae821b-33b1-5f2f-92de-e67111917e32', 'english', '英熟語 基本', 'よく使う熟語・句動詞。語と語の間のスペースも正確に入力します。', true, false, null)
on conflict (id) do update set subject = excluded.subject, title = excluded.title, description = excluded.description,
  is_public = excluded.is_public, is_official_test_pool = excluded.is_official_test_pool;
insert into public.questions (id, set_id, display_text, reading_kana, prompt_hint, explanation, input_type, difficulty, unit, sort_order) values
  ('7ecaef79-4146-5eec-aa00-8d5768720978', '6fae821b-33b1-5f2f-92de-e67111917e32', 'look forward to', null, '〜を楽しみに待つ', 'I''m looking forward to seeing you. （to の後は名詞・動名詞）', 'english', 2, '英語 > 熟語', 0),
  ('95564415-5581-56b7-b59f-84b7d0839893', '6fae821b-33b1-5f2f-92de-e67111917e32', 'take part in', null, '〜に参加する', 'Many students took part in the event.', 'english', 2, '英語 > 熟語', 1),
  ('8af928bc-a433-5494-9a65-d293396a65e4', '6fae821b-33b1-5f2f-92de-e67111917e32', 'because of', null, '〜のために（原因・理由）', 'The game was canceled because of the rain.', 'english', 2, '英語 > 熟語', 2),
  ('49951314-d724-5da8-a6ce-770cbf6de8ab', '6fae821b-33b1-5f2f-92de-e67111917e32', 'according to', null, '〜によれば', 'According to the news, it will snow tonight.', 'english', 2, '英語 > 熟語', 3),
  ('11bc69e4-a28e-5418-8791-49df862640bb', '6fae821b-33b1-5f2f-92de-e67111917e32', 'as well as', null, '〜だけでなく…も', 'She speaks French as well as English.', 'english', 2, '英語 > 熟語', 4),
  ('c146cd4e-314c-5cac-a5d0-0dabae7247f7', '6fae821b-33b1-5f2f-92de-e67111917e32', 'be able to', null, '〜することができる', 'You will be able to swim soon.', 'english', 2, '英語 > 熟語', 5),
  ('7322ad0c-2fbb-5c91-9565-0df22a703654', '6fae821b-33b1-5f2f-92de-e67111917e32', 'be afraid of', null, '〜を恐れる・怖がる', 'He is afraid of big dogs.', 'english', 2, '英語 > 熟語', 6),
  ('e76c26b7-2a7c-57fa-8b5b-6284a96caa11', '6fae821b-33b1-5f2f-92de-e67111917e32', 'be interested in', null, '〜に興味がある', 'I''m interested in science.', 'english', 2, '英語 > 熟語', 7),
  ('a604891a-4631-58b3-9d0d-bfc6657f281a', '6fae821b-33b1-5f2f-92de-e67111917e32', 'be proud of', null, '〜を誇りに思う', 'We are proud of our team.', 'english', 2, '英語 > 熟語', 8),
  ('333d3b12-f2fc-5419-8ccb-cb01f2b0b7b3', '6fae821b-33b1-5f2f-92de-e67111917e32', 'depend on', null, '〜に頼る・〜次第である', 'Children depend on their parents.', 'english', 2, '英語 > 熟語', 9),
  ('44108622-489e-5d3d-8eb6-2063c8567e4b', '6fae821b-33b1-5f2f-92de-e67111917e32', 'get along with', null, '〜と仲良くやっていく', 'I get along well with my classmates.', 'english', 2, '英語 > 熟語', 10),
  ('e8aaedd4-f342-5604-a536-9d8241d44cbd', '6fae821b-33b1-5f2f-92de-e67111917e32', 'give up', null, 'あきらめる・やめる', 'Never give up on your dream.', 'english', 1, '英語 > 熟語', 11),
  ('2fdb69d8-3d7e-5cfe-90a0-c4336a1e80b3', '6fae821b-33b1-5f2f-92de-e67111917e32', 'look after', null, '〜の世話をする（2語）', 'She looks after her little brother.', 'english', 2, '英語 > 熟語', 12),
  ('76d7e1eb-c1dd-5e93-af43-07d24145af3f', '6fae821b-33b1-5f2f-92de-e67111917e32', 'look for', null, '〜を探す', 'I''m looking for my key.', 'english', 1, '英語 > 熟語', 13),
  ('e69350f5-0509-5739-a6e1-6d8cbdf38b33', '6fae821b-33b1-5f2f-92de-e67111917e32', 'make a mistake', null, '間違える', 'Don''t be afraid of making a mistake.', 'english', 2, '英語 > 熟語', 14),
  ('98b025d1-390c-5436-a29f-6482585b2a10', '6fae821b-33b1-5f2f-92de-e67111917e32', 'pick up', null, '拾い上げる・車で迎えに行く', 'I''ll pick you up at the station.', 'english', 1, '英語 > 熟語', 15),
  ('c52ac898-b642-50b3-a8bf-aeeb70b06d74', '6fae821b-33b1-5f2f-92de-e67111917e32', 'put off', null, '延期する', 'They put off the meeting until Friday.', 'english', 1, '英語 > 熟語', 16),
  ('df25475d-7cce-5560-a98c-014b6f4eae8e', '6fae821b-33b1-5f2f-92de-e67111917e32', 'take care of', null, '〜の世話をする・〜に気をつける（3語）', 'Take care of yourself.', 'english', 2, '英語 > 熟語', 17),
  ('a7d3922b-297e-59df-9856-290c75c6f6c9', '6fae821b-33b1-5f2f-92de-e67111917e32', 'turn off', null, '（電気・機械などを）消す・止める', 'Turn off the lights when you leave.', 'english', 1, '英語 > 熟語', 18),
  ('c6f6b94e-28c8-5e69-9f47-daa71af9e670', '6fae821b-33b1-5f2f-92de-e67111917e32', 'find out', null, '（調べて）わかる・見つけ出す', 'I found out the truth.', 'english', 1, '英語 > 熟語', 19),
  ('cdb924b6-f382-5c31-8595-83377d8490e8', '6fae821b-33b1-5f2f-92de-e67111917e32', 'come up with', null, '（考えなど）を思いつく', 'She came up with a great idea.', 'english', 2, '英語 > 熟語', 20),
  ('7b67fa69-9079-5d6d-8bdd-1322e617ad6c', '6fae821b-33b1-5f2f-92de-e67111917e32', 'in fact', null, '実際に・実は', 'In fact, he is a famous singer.', 'english', 1, '英語 > 熟語', 21),
  ('f25a9219-625f-56c2-be66-05aa63c566bc', '6fae821b-33b1-5f2f-92de-e67111917e32', 'for example', null, '例えば', 'I like sports, for example, tennis and soccer.', 'english', 2, '英語 > 熟語', 22),
  ('336c7059-4220-52de-8ac4-415518c89a47', '6fae821b-33b1-5f2f-92de-e67111917e32', 'at least', null, '少なくとも', 'Sleep at least seven hours a night.', 'english', 1, '英語 > 熟語', 23),
  ('3562151e-5542-56e3-ba7e-cccd74e98dc2', '6fae821b-33b1-5f2f-92de-e67111917e32', 'on time', null, '時間どおりに', 'The train arrived on time.', 'english', 1, '英語 > 熟語', 24),
  ('be720572-9873-511f-9670-4b6b08c32292', '6fae821b-33b1-5f2f-92de-e67111917e32', 'as soon as possible', null, 'できるだけ早く', 'Please reply as soon as possible.', 'english', 3, '英語 > 熟語', 25),
  ('c350d621-2f3c-5b60-8908-8e172f9fd25b', '6fae821b-33b1-5f2f-92de-e67111917e32', 'instead of', null, '〜の代わりに', 'I drank tea instead of coffee.', 'english', 2, '英語 > 熟語', 26),
  ('5bc9c21f-eeef-5388-ba29-76723ab533ae', '6fae821b-33b1-5f2f-92de-e67111917e32', 'thanks to', null, '〜のおかげで', 'Thanks to your help, I passed the exam.', 'english', 2, '英語 > 熟語', 27),
  ('a4e06751-6b11-54bf-a356-a9a38a262ab2', '6fae821b-33b1-5f2f-92de-e67111917e32', 'be good at', null, '〜が得意である', 'She is good at playing the piano.', 'english', 2, '英語 > 熟語', 28),
  ('5d34109e-5ba2-5172-85dc-45f8c0573fc9', '6fae821b-33b1-5f2f-92de-e67111917e32', 'in order to', null, '〜するために', 'He studied hard in order to pass the exam.', 'english', 2, '英語 > 熟語', 29)
on conflict (id) do update set set_id = excluded.set_id, display_text = excluded.display_text,
  reading_kana = excluded.reading_kana, prompt_hint = excluded.prompt_hint, explanation = excluded.explanation,
  input_type = excluded.input_type, difficulty = excluded.difficulty, unit = excluded.unit, sort_order = excluded.sort_order;
delete from public.questions where set_id = '6fae821b-33b1-5f2f-92de-e67111917e32' and id not in ('7ecaef79-4146-5eec-aa00-8d5768720978', '95564415-5581-56b7-b59f-84b7d0839893', '8af928bc-a433-5494-9a65-d293396a65e4', '49951314-d724-5da8-a6ce-770cbf6de8ab', '11bc69e4-a28e-5418-8791-49df862640bb', 'c146cd4e-314c-5cac-a5d0-0dabae7247f7', '7322ad0c-2fbb-5c91-9565-0df22a703654', 'e76c26b7-2a7c-57fa-8b5b-6284a96caa11', 'a604891a-4631-58b3-9d0d-bfc6657f281a', '333d3b12-f2fc-5419-8ccb-cb01f2b0b7b3', '44108622-489e-5d3d-8eb6-2063c8567e4b', 'e8aaedd4-f342-5604-a536-9d8241d44cbd', '2fdb69d8-3d7e-5cfe-90a0-c4336a1e80b3', '76d7e1eb-c1dd-5e93-af43-07d24145af3f', 'e69350f5-0509-5739-a6e1-6d8cbdf38b33', '98b025d1-390c-5436-a29f-6482585b2a10', 'c52ac898-b642-50b3-a8bf-aeeb70b06d74', 'df25475d-7cce-5560-a98c-014b6f4eae8e', 'a7d3922b-297e-59df-9856-290c75c6f6c9', 'c6f6b94e-28c8-5e69-9f47-daa71af9e670', 'cdb924b6-f382-5c31-8595-83377d8490e8', '7b67fa69-9079-5d6d-8bdd-1322e617ad6c', 'f25a9219-625f-56c2-be66-05aa63c566bc', '336c7059-4220-52de-8ac4-415518c89a47', '3562151e-5542-56e3-ba7e-cccd74e98dc2', 'be720572-9873-511f-9670-4b6b08c32292', 'c350d621-2f3c-5b60-8908-8e172f9fd25b', '5bc9c21f-eeef-5388-ba29-76723ab533ae', 'a4e06751-6b11-54bf-a356-a9a38a262ab2', '5d34109e-5ba2-5172-85dc-45f8c0573fc9');

-- 英語 例文 2（文法別）（20問）
insert into public.question_sets (id, subject, title, description, is_public, is_official_test_pool, created_by)
values ('549dc649-cb5e-5817-a03a-04e848cab0f3', 'english', '英語 例文 2（文法別）', '文法事項ごとの例文。単元で文法事項を選んで練習できます。', true, false, null)
on conflict (id) do update set subject = excluded.subject, title = excluded.title, description = excluded.description,
  is_public = excluded.is_public, is_official_test_pool = excluded.is_official_test_pool;
insert into public.questions (id, set_id, display_text, reading_kana, prompt_hint, explanation, input_type, difficulty, unit, sort_order) values
  ('d8cff163-3181-5e52-a5a5-cac3e711993e', '549dc649-cb5e-5817-a03a-04e848cab0f3', 'I have lived in this town since I was a child.', null, '私は子どものころからこの町に住んでいる。', '現在完了（継続）。since 〜「〜以来」。', 'english', 5, '英語 > 文法（完了形）', 0),
  ('6dc6c77f-b402-5f9d-ae54-db9d46290074', '549dc649-cb5e-5817-a03a-04e848cab0f3', 'She has just finished her homework.', null, '彼女はちょうど宿題を終えたところだ。', '現在完了（完了）。just「ちょうど」。', 'english', 4, '英語 > 文法（完了形）', 1),
  ('a071181b-cdcb-5d0f-8856-f10fe9c2d337', '549dc649-cb5e-5817-a03a-04e848cab0f3', 'The letter was written by my grandmother.', null, 'その手紙は祖母によって書かれた。', '受動態（be動詞 + 過去分詞）。', 'english', 5, '英語 > 文法（受動態）', 2),
  ('e9963ede-e5cf-5fb3-b541-d7501a54748b', '549dc649-cb5e-5817-a03a-04e848cab0f3', 'This is the house where I was born.', null, 'ここは私が生まれた家だ。', '関係副詞 where。場所を表す先行詞を修飾する。', 'english', 4, '英語 > 文法（関係詞）', 3),
  ('5abd65ba-5a53-5bbe-aaff-09eb23de0864', '549dc649-cb5e-5817-a03a-04e848cab0f3', 'What I want is your honest opinion.', null, '私がほしいのはあなたの正直な意見だ。', '関係代名詞 what「〜するもの・こと」。', 'english', 4, '英語 > 文法（関係詞）', 4),
  ('a89ca1cd-48bc-54e9-939d-f6d81376d0bf', '549dc649-cb5e-5817-a03a-04e848cab0f3', 'The boy playing the guitar is my brother.', null, 'ギターを弾いている少年は私の兄だ。', '現在分詞が後ろから名詞を修飾する。', 'english', 5, '英語 > 文法（分詞）', 5),
  ('cc5a3084-36ab-513f-bbc0-d5b62b3696f6', '549dc649-cb5e-5817-a03a-04e848cab0f3', 'I had my bike repaired yesterday.', null, '昨日、自転車を修理してもらった。', 'have + 物 + 過去分詞「〜してもらう」。', 'english', 4, '英語 > 文法（分詞）', 6),
  ('91a5193a-9ff1-5dbd-bdfc-24acc18f7d04', '549dc649-cb5e-5817-a03a-04e848cab0f3', 'I don''t know what to do next.', null, '次に何をすればよいかわからない。', '疑問詞 + to 不定詞。', 'english', 4, '英語 > 文法（不定詞）', 7),
  ('47f28a63-088e-5552-bdf2-c1308be3cc18', '549dc649-cb5e-5817-a03a-04e848cab0f3', 'He is too tired to walk any farther.', null, '彼は疲れすぎて、これ以上歩けない。', 'too ... to 〜「…すぎて〜できない」。', 'english', 4, '英語 > 文法（不定詞）', 8),
  ('0b822a12-7dda-5e07-a292-853d2cdf024a', '549dc649-cb5e-5817-a03a-04e848cab0f3', 'She made me laugh.', null, '彼女は私を笑わせた。', '使役動詞 make + 人 + 動詞の原形「（人）に〜させる」。', 'english', 3, '英語 > 文法（不定詞）', 9),
  ('8e3d2fec-3221-539c-8e9f-63f28eb15a39', '549dc649-cb5e-5817-a03a-04e848cab0f3', 'I''m not used to getting up early.', null, '私は早起きに慣れていない。', 'be used to + 動名詞「〜に慣れている」。', 'english', 4, '英語 > 文法（動名詞）', 10),
  ('17597ae5-3e4a-5ac6-912f-3afb90856bdd', '549dc649-cb5e-5817-a03a-04e848cab0f3', 'If I were you, I would accept the offer.', null, 'もし私があなたなら、その申し出を受けるだろう。', '仮定法過去。be動詞は主語に関係なく were を使うことが多い。', 'english', 4, '英語 > 文法（仮定法）', 11),
  ('e3e66189-00ad-5797-8271-b5fda3de471f', '549dc649-cb5e-5817-a03a-04e848cab0f3', 'He speaks as if he knew everything.', null, '彼はまるで何でも知っているかのように話す。', 'as if + 仮定法過去「まるで〜かのように」。', 'english', 4, '英語 > 文法（仮定法）', 12),
  ('ce834849-a390-5307-9598-be57217f0cf5', '549dc649-cb5e-5817-a03a-04e848cab0f3', 'This book is easier to read than that one.', null, 'この本はあの本より読みやすい。', '比較級 + than。to read が easier を説明する。', 'english', 5, '英語 > 文法（比較）', 13),
  ('3cae993a-61c1-5dcd-a354-b9dbd90770dc', '549dc649-cb5e-5817-a03a-04e848cab0f3', 'Tokyo is one of the largest cities in the world.', null, '東京は世界で最も大きな都市の一つだ。', 'one of the + 最上級 + 複数名詞。', 'english', 5, '英語 > 文法（比較）', 14),
  ('0e4dbd0c-1472-540f-8ef4-eb0d72010313', '549dc649-cb5e-5817-a03a-04e848cab0f3', 'The more you practice, the better you will become.', null, '練習すればするほど、上手になる。', 'the + 比較級 ..., the + 比較級 〜「…すればするほど〜」。', 'english', 5, '英語 > 文法（比較）', 15),
  ('874e5caf-32fa-5f92-98c8-bdf0c3d82f0e', '549dc649-cb5e-5817-a03a-04e848cab0f3', 'It was not until yesterday that I heard the news.', null, '昨日になって初めて、その知らせを聞いた。', 'It is not until 〜 that ...「〜して初めて…」。', 'english', 5, '英語 > 文法（強調構文）', 16),
  ('40ed213f-f4fb-55f0-99b1-ff9cc884c059', '549dc649-cb5e-5817-a03a-04e848cab0f3', 'Do you mind if I open the window?', null, '窓を開けてもかまいませんか。', '許可を求める丁寧な表現。「どうぞ」と答えるときは No を使う。', 'english', 4, '英語 > 会話表現', 17),
  ('43676111-fbf5-51ae-be97-89f0bc487816', '549dc649-cb5e-5817-a03a-04e848cab0f3', 'I was about to leave when the phone rang.', null, '出かけようとしていたとき、電話が鳴った。', 'be about to 〜「まさに〜しようとしている」。', 'english', 5, '英語 > 会話表現', 18),
  ('aa9ffdab-b3cf-5abd-b208-d2ba158e3cd1', '549dc649-cb5e-5817-a03a-04e848cab0f3', 'You had better see a doctor.', null, '医者に診てもらったほうがいい。', 'had better + 動詞の原形。強い忠告を表す。', 'english', 4, '英語 > 会話表現', 19)
on conflict (id) do update set set_id = excluded.set_id, display_text = excluded.display_text,
  reading_kana = excluded.reading_kana, prompt_hint = excluded.prompt_hint, explanation = excluded.explanation,
  input_type = excluded.input_type, difficulty = excluded.difficulty, unit = excluded.unit, sort_order = excluded.sort_order;
delete from public.questions where set_id = '549dc649-cb5e-5817-a03a-04e848cab0f3' and id not in ('d8cff163-3181-5e52-a5a5-cac3e711993e', '6dc6c77f-b402-5f9d-ae54-db9d46290074', 'a071181b-cdcb-5d0f-8856-f10fe9c2d337', 'e9963ede-e5cf-5fb3-b541-d7501a54748b', '5abd65ba-5a53-5bbe-aaff-09eb23de0864', 'a89ca1cd-48bc-54e9-939d-f6d81376d0bf', 'cc5a3084-36ab-513f-bbc0-d5b62b3696f6', '91a5193a-9ff1-5dbd-bdfc-24acc18f7d04', '47f28a63-088e-5552-bdf2-c1308be3cc18', '0b822a12-7dda-5e07-a292-853d2cdf024a', '8e3d2fec-3221-539c-8e9f-63f28eb15a39', '17597ae5-3e4a-5ac6-912f-3afb90856bdd', 'e3e66189-00ad-5797-8271-b5fda3de471f', 'ce834849-a390-5307-9598-be57217f0cf5', '3cae993a-61c1-5dcd-a354-b9dbd90770dc', '0e4dbd0c-1472-540f-8ef4-eb0d72010313', '874e5caf-32fa-5f92-98c8-bdf0c3d82f0e', '40ed213f-f4fb-55f0-99b1-ff9cc884c059', '43676111-fbf5-51ae-be97-89f0bc487816', 'aa9ffdab-b3cf-5abd-b208-d2ba158e3cd1');

-- 英語 基本例文（12問）
insert into public.question_sets (id, subject, title, description, is_public, is_official_test_pool, created_by)
values ('6e66d68b-8f47-5c02-8187-f31f6252f3d6', 'english', '英語 基本例文', '文法事項を含む基本例文。大文字・句読点・アポストロフィまで正確に入力します。', true, false, null)
on conflict (id) do update set subject = excluded.subject, title = excluded.title, description = excluded.description,
  is_public = excluded.is_public, is_official_test_pool = excluded.is_official_test_pool;
insert into public.questions (id, set_id, display_text, reading_kana, prompt_hint, explanation, input_type, difficulty, unit, sort_order) values
  ('44b257a4-f1e5-5c22-beaf-8f845aa68b98', '6e66d68b-8f47-5c02-8187-f31f6252f3d6', 'How are you doing today?', null, '今日の調子はどうですか。', 'あいさつの定番表現。', 'english', 3, '英語 > 基本例文（文法）', 0),
  ('b1ed0cca-bdc4-5b0d-ac14-52c1c9d66b8d', '6e66d68b-8f47-5c02-8187-f31f6252f3d6', 'I have been studying English for three years.', null, '私は3年間英語を勉強しています。', '現在完了進行形（have been + -ing）。', 'english', 5, '英語 > 基本例文（文法）', 1),
  ('5e800570-f4aa-57f6-9577-08303e833e89', '6e66d68b-8f47-5c02-8187-f31f6252f3d6', 'Could you tell me the way to the station?', null, '駅への道を教えていただけますか。', 'Could you 〜? は丁寧な依頼。', 'english', 5, '英語 > 基本例文（文法）', 2),
  ('7c8885b9-e773-53a5-80e2-188c6b9ea3f4', '6e66d68b-8f47-5c02-8187-f31f6252f3d6', 'It is important to get enough sleep.', null, '十分な睡眠をとることは大切だ。', '形式主語 it + to 不定詞。', 'english', 4, '英語 > 基本例文（文法）', 3),
  ('42ce821c-550d-5d17-93f7-9a511bab5c60', '6e66d68b-8f47-5c02-8187-f31f6252f3d6', 'If it rains tomorrow, I will stay home.', null, '明日雨が降れば、家にいるつもりだ。', '時・条件の副詞節では未来のことも現在形で表す。', 'english', 4, '英語 > 基本例文（文法）', 4),
  ('4f6782c2-af1b-5f00-b68e-1ae1295509e4', '6e66d68b-8f47-5c02-8187-f31f6252f3d6', 'The book which I bought yesterday is interesting.', null, '昨日私が買った本はおもしろい。', '関係代名詞 which（目的格）。', 'english', 5, '英語 > 基本例文（文法）', 5),
  ('7c76492a-2ab1-5461-8a17-57f371f7d67b', '6e66d68b-8f47-5c02-8187-f31f6252f3d6', 'She is the tallest student in our class.', null, '彼女は私たちのクラスで一番背が高い生徒だ。', '最上級 the + -est + in 〜。', 'english', 4, '英語 > 基本例文（文法）', 6),
  ('f60a18ff-b4bc-5b65-a74a-515e0ad9947f', '6e66d68b-8f47-5c02-8187-f31f6252f3d6', 'I wish I could speak French.', null, 'フランス語を話せたらいいのに。', '仮定法過去（I wish + 過去形）。', 'english', 4, '英語 > 基本例文（文法）', 7),
  ('8e977cc3-990d-5087-8910-ebbdce536031', '6e66d68b-8f47-5c02-8187-f31f6252f3d6', 'Thank you for helping me with my homework.', null, '宿題を手伝ってくれてありがとう。', 'help 人 with 物 =「人の〜を手伝う」。', 'english', 5, '英語 > 基本例文（文法）', 8),
  ('6cf2ca15-5c3b-55ae-94c1-1034d5f06ff0', '6e66d68b-8f47-5c02-8187-f31f6252f3d6', 'Practice makes perfect.', null, '習うより慣れよ。', 'ことわざ。', 'english', 3, '英語 > 基本例文（文法）', 9),
  ('001955fb-fe53-508e-bef9-c0407d6d0674', '6e66d68b-8f47-5c02-8187-f31f6252f3d6', 'What do you want to be in the future?', null, '将来、何になりたいですか。', 'want to be 〜 =「〜になりたい」。', 'english', 4, '英語 > 基本例文（文法）', 10),
  ('67fd5d2b-4cb4-5436-bcaa-f0966b491bcd', '6e66d68b-8f47-5c02-8187-f31f6252f3d6', 'We''re looking forward to seeing you.', null, 'お会いできるのを楽しみにしています。', 'look forward to + -ing。to は前置詞。', 'english', 4, '英語 > 基本例文（文法）', 11)
on conflict (id) do update set set_id = excluded.set_id, display_text = excluded.display_text,
  reading_kana = excluded.reading_kana, prompt_hint = excluded.prompt_hint, explanation = excluded.explanation,
  input_type = excluded.input_type, difficulty = excluded.difficulty, unit = excluded.unit, sort_order = excluded.sort_order;
delete from public.questions where set_id = '6e66d68b-8f47-5c02-8187-f31f6252f3d6' and id not in ('44b257a4-f1e5-5c22-beaf-8f845aa68b98', 'b1ed0cca-bdc4-5b0d-ac14-52c1c9d66b8d', '5e800570-f4aa-57f6-9577-08303e833e89', '7c8885b9-e773-53a5-80e2-188c6b9ea3f4', '42ce821c-550d-5d17-93f7-9a511bab5c60', '4f6782c2-af1b-5f00-b68e-1ae1295509e4', '7c76492a-2ab1-5461-8a17-57f371f7d67b', 'f60a18ff-b4bc-5b65-a74a-515e0ad9947f', '8e977cc3-990d-5087-8910-ebbdce536031', '6cf2ca15-5c3b-55ae-94c1-1034d5f06ff0', '001955fb-fe53-508e-bef9-c0407d6d0674', '67fd5d2b-4cb4-5436-bcaa-f0966b491bcd');

-- 英単語 頻出 2（50問）
insert into public.question_sets (id, subject, title, description, is_public, is_official_test_pool, created_by)
values ('401b2ee3-75cf-50f5-b226-6c5c555b5b24', 'english', '英単語 頻出 2', '高校の教科書・入試頻出の英単語。ヒントの意味から綴りを思い出して入力します。', true, false, null)
on conflict (id) do update set subject = excluded.subject, title = excluded.title, description = excluded.description,
  is_public = excluded.is_public, is_official_test_pool = excluded.is_official_test_pool;
insert into public.questions (id, set_id, display_text, reading_kana, prompt_hint, explanation, input_type, difficulty, unit, sort_order) values
  ('df9c8533-060d-50e9-8a7f-4b23ebf7c4e4', '401b2ee3-75cf-50f5-b226-6c5c555b5b24', 'increase', null, '増える・増やす；増加', 'The number of tourists has increased.', 'english', 1, '英語 > 頻出単語', 0),
  ('f72cc915-57b8-560a-aa7f-af30a6b76375', '401b2ee3-75cf-50f5-b226-6c5c555b5b24', 'decrease', null, '減る・減らす；減少', 'The population of the town decreased.', 'english', 1, '英語 > 頻出単語', 1),
  ('8f1aaa07-acdb-5a71-9c12-6df4bad6669a', '401b2ee3-75cf-50f5-b226-6c5c555b5b24', 'suggest', null, '提案する', 'She suggested that we take a break.', 'english', 1, '英語 > 頻出単語', 2),
  ('d6d695af-e9f5-54d1-b56c-cdf5bb9956e3', '401b2ee3-75cf-50f5-b226-6c5c555b5b24', 'describe', null, '（特徴などを）述べる・描写する', 'Can you describe the man you saw?', 'english', 1, '英語 > 頻出単語', 3),
  ('735f7585-63ff-5e87-b292-b2d036b54e51', '401b2ee3-75cf-50f5-b226-6c5c555b5b24', 'explain', null, '説明する', 'Please explain the rule to me.', 'english', 1, '英語 > 頻出単語', 4),
  ('98fdc1fa-fa10-5fb2-a415-e3439c915ef8', '401b2ee3-75cf-50f5-b226-6c5c555b5b24', 'recognize', null, '認識する・それとわかる', 'I didn''t recognize her at first.', 'english', 2, '英語 > 頻出単語', 5),
  ('2ec6579e-a98a-524e-a521-ba2e5139ceed', '401b2ee3-75cf-50f5-b226-6c5c555b5b24', 'realize', null, '気づく・実現する', 'I realized that I had made a mistake.', 'english', 1, '英語 > 頻出単語', 6),
  ('44b610d6-1d0a-5e40-9a7e-528467aa8527', '401b2ee3-75cf-50f5-b226-6c5c555b5b24', 'prefer', null, '〜のほうを好む', 'I prefer tea to coffee.', 'english', 1, '英語 > 頻出単語', 7),
  ('9537d013-d02e-575c-8b61-0d80a2d5fb2b', '401b2ee3-75cf-50f5-b226-6c5c555b5b24', 'provide', null, '提供する・与える', 'The school provides lunch for students.', 'english', 1, '英語 > 頻出単語', 8),
  ('32e947ad-6b75-5c30-95e0-a8de3eb90d7f', '401b2ee3-75cf-50f5-b226-6c5c555b5b24', 'require', null, '必要とする', 'This job requires patience.', 'english', 1, '英語 > 頻出単語', 9),
  ('e6f1cbe9-16a9-55be-a87c-05b8c5989e98', '401b2ee3-75cf-50f5-b226-6c5c555b5b24', 'reduce', null, '減らす', 'We should reduce plastic waste.', 'english', 1, '英語 > 頻出単語', 10),
  ('a17e6bc7-68e3-57af-b31b-f4fe65bd50cc', '401b2ee3-75cf-50f5-b226-6c5c555b5b24', 'protect', null, '守る・保護する', 'Sunscreen protects your skin.', 'english', 1, '英語 > 頻出単語', 11),
  ('51083969-3d1d-5b70-960c-b4285a3dcc1d', '401b2ee3-75cf-50f5-b226-6c5c555b5b24', 'produce', null, '生産する・生み出す', 'This factory produces cars.', 'english', 1, '英語 > 頻出単語', 12),
  ('7b124b03-e89f-51d4-a959-beb8696baee9', '401b2ee3-75cf-50f5-b226-6c5c555b5b24', 'compare', null, '比較する', 'Compare your answer with your partner''s.', 'english', 1, '英語 > 頻出単語', 13),
  ('ad0e81a6-bda3-542e-b19c-331292313c25', '401b2ee3-75cf-50f5-b226-6c5c555b5b24', 'solve', null, '解決する・解く', 'We solved the problem together.', 'english', 1, '英語 > 頻出単語', 14),
  ('3a193f47-9935-590b-badc-7c0ae41bdb3c', '401b2ee3-75cf-50f5-b226-6c5c555b5b24', 'prepare', null, '準備する', 'I prepared for the test.', 'english', 1, '英語 > 頻出単語', 15),
  ('f8d36e17-7ef1-5e1a-ae5e-130ca1f1e951', '401b2ee3-75cf-50f5-b226-6c5c555b5b24', 'respect', null, '尊敬する・尊重する；尊敬', 'We should respect each other''s opinions.', 'english', 1, '英語 > 頻出単語', 16),
  ('7b511cae-f783-57d4-9d05-1aeacb9dea31', '401b2ee3-75cf-50f5-b226-6c5c555b5b24', 'attention', null, '注意・注目', 'Pay attention to the teacher.', 'english', 2, '英語 > 頻出単語', 17),
  ('bf8f4540-40db-5227-a901-6f057facc938', '401b2ee3-75cf-50f5-b226-6c5c555b5b24', 'advantage', null, '利点・有利な点', 'Speaking two languages is a great advantage.', 'english', 2, '英語 > 頻出単語', 18),
  ('d53f53a2-be07-5049-ac8f-2a85bda000b0', '401b2ee3-75cf-50f5-b226-6c5c555b5b24', 'effect', null, '影響・効果', 'The medicine had a good effect.', 'english', 1, '英語 > 頻出単語', 19),
  ('3f3b681e-1c28-556a-b029-2c8b0638ac48', '401b2ee3-75cf-50f5-b226-6c5c555b5b24', 'purpose', null, '目的', 'What is the purpose of your visit?', 'english', 1, '英語 > 頻出単語', 20),
  ('5d84a0c7-5cd2-550d-8a06-47a67d37ab27', '401b2ee3-75cf-50f5-b226-6c5c555b5b24', 'situation', null, '状況・立場', 'The situation is getting better.', 'english', 2, '英語 > 頻出単語', 21),
  ('f13d019b-6d54-5e3c-90e0-054e78b7ac1b', '401b2ee3-75cf-50f5-b226-6c5c555b5b24', 'resource', null, '資源', 'Water is a precious resource.', 'english', 1, '英語 > 頻出単語', 22),
  ('42fb6761-1c26-518a-8975-478f745caa2c', '401b2ee3-75cf-50f5-b226-6c5c555b5b24', 'pollution', null, '汚染・公害', 'Air pollution is a serious problem.', 'english', 2, '英語 > 頻出単語', 23),
  ('43462fd2-bdf9-5f81-a71c-6f9cd1e6ad3a', '401b2ee3-75cf-50f5-b226-6c5c555b5b24', 'climate', null, '気候', 'Climate change affects everyone.', 'english', 1, '英語 > 頻出単語', 24),
  ('bd26d62a-0cc8-54e3-a605-619189da684b', '401b2ee3-75cf-50f5-b226-6c5c555b5b24', 'temperature', null, '温度・気温', 'The temperature dropped below zero.', 'english', 2, '英語 > 頻出単語', 25),
  ('22f5e287-9739-5292-b614-c65e8d393e29', '401b2ee3-75cf-50f5-b226-6c5c555b5b24', 'research', null, '研究・調査；研究する', 'He does research on robots.', 'english', 1, '英語 > 頻出単語', 26),
  ('21e9d46b-4660-5522-a730-cd859a46f8a4', '401b2ee3-75cf-50f5-b226-6c5c555b5b24', 'information', null, '情報', 'The internet gives us a lot of information.', 'english', 2, '英語 > 頻出単語', 27),
  ('e7edbeaa-afdd-5094-a2c0-d3f15ac1fe9a', '401b2ee3-75cf-50f5-b226-6c5c555b5b24', 'community', null, '地域社会・共同体', 'She works for the local community.', 'english', 2, '英語 > 頻出単語', 28),
  ('eacf13e3-408f-55cb-b2cf-e7c1a5425765', '401b2ee3-75cf-50f5-b226-6c5c555b5b24', 'tradition', null, '伝統', 'This festival has a long tradition.', 'english', 2, '英語 > 頻出単語', 29),
  ('e8b747c3-0cb2-59b6-91c1-7cf550f0e2e0', '401b2ee3-75cf-50f5-b226-6c5c555b5b24', 'foreign', null, '外国の', 'Learning a foreign language is fun.', 'english', 1, '英語 > 頻出単語', 30),
  ('d8e15255-6ccc-55d0-9ec4-6ebc94ab4179', '401b2ee3-75cf-50f5-b226-6c5c555b5b24', 'global', null, '世界的な・地球規模の', 'Global warming is a big issue.', 'english', 1, '英語 > 頻出単語', 31),
  ('bb87ecb3-294e-5198-8204-d0538c793ab6', '401b2ee3-75cf-50f5-b226-6c5c555b5b24', 'natural', null, '自然の・当然の', 'It is natural to feel nervous.', 'english', 1, '英語 > 頻出単語', 32),
  ('3a0aa7c4-ce27-522f-b5d4-5eab5054ce23', '401b2ee3-75cf-50f5-b226-6c5c555b5b24', 'physical', null, '身体の・物理的な', 'Physical exercise is good for your health.', 'english', 1, '英語 > 頻出単語', 33),
  ('29809ae2-fdc8-5012-9418-af78e7765ff9', '401b2ee3-75cf-50f5-b226-6c5c555b5b24', 'positive', null, '前向きな・肯定的な', 'Try to stay positive.', 'english', 1, '英語 > 頻出単語', 34),
  ('8c3e5bfb-02e4-5afb-8d15-213f702f6eec', '401b2ee3-75cf-50f5-b226-6c5c555b5b24', 'similar', null, '似ている', 'My opinion is similar to yours.', 'english', 1, '英語 > 頻出単語', 35),
  ('3c5d8d76-28e6-57ca-82f1-7e382f062e07', '401b2ee3-75cf-50f5-b226-6c5c555b5b24', 'common', null, '共通の・よくある', 'This is a common mistake.', 'english', 1, '英語 > 頻出単語', 36),
  ('2c6bae2c-bc4a-5a79-b787-534c1b613d25', '401b2ee3-75cf-50f5-b226-6c5c555b5b24', 'recent', null, '最近の', 'Recent studies show that sleep is important.', 'english', 1, '英語 > 頻出単語', 37),
  ('2157eb59-f2dd-515a-bc10-2f2ebdd4fb6e', '401b2ee3-75cf-50f5-b226-6c5c555b5b24', 'independent', null, '独立した・自立した', 'She wants to be independent of her parents.', 'english', 2, '英語 > 頻出単語', 38),
  ('a8320f0f-ad20-5258-8efe-dbc4d95f7f16', '401b2ee3-75cf-50f5-b226-6c5c555b5b24', 'especially', null, '特に', 'I like fruit, especially apples.', 'english', 2, '英語 > 頻出単語', 39),
  ('50704ed2-4b62-5f06-ae34-6c7c043e798b', '401b2ee3-75cf-50f5-b226-6c5c555b5b24', 'probably', null, 'おそらく・たぶん', 'It will probably rain tomorrow.', 'english', 1, '英語 > 頻出単語', 40),
  ('9f947f3a-827f-51cb-b507-76b14bc33918', '401b2ee3-75cf-50f5-b226-6c5c555b5b24', 'actually', null, '実は・実際に', 'Actually, I have never been to Kyoto.', 'english', 1, '英語 > 頻出単語', 41),
  ('ceba2cad-52e4-547f-b606-fea825182727', '401b2ee3-75cf-50f5-b226-6c5c555b5b24', 'although', null, '〜だけれども', 'Although it was cold, we went swimming.', 'english', 1, '英語 > 頻出単語', 42),
  ('f3fb0e5d-38b4-5e27-bd5b-bdd783869f53', '401b2ee3-75cf-50f5-b226-6c5c555b5b24', 'whether', null, '〜かどうか', 'I don''t know whether he will come.', 'english', 1, '英語 > 頻出単語', 43),
  ('d30fae95-48e2-582a-9f05-74cce32dc295', '401b2ee3-75cf-50f5-b226-6c5c555b5b24', 'however', null, 'しかしながら', 'However, the plan did not work.', 'english', 1, '英語 > 頻出単語', 44),
  ('62e4a0af-82e8-538b-9061-ffaf35e41b7c', '401b2ee3-75cf-50f5-b226-6c5c555b5b24', 'therefore', null, 'それゆえに・したがって', 'He was sick; therefore, he stayed home.', 'english', 2, '英語 > 頻出単語', 45),
  ('8be14a31-40df-5532-9c3b-062dcda3dfbc', '401b2ee3-75cf-50f5-b226-6c5c555b5b24', 'behavior', null, '振る舞い・行動', 'Animal behavior is interesting to study.', 'english', 1, '英語 > 頻出単語', 46),
  ('cb618199-1f81-5fd1-8c79-3c50a3b48915', '401b2ee3-75cf-50f5-b226-6c5c555b5b24', 'decision', null, '決定・決心', 'It was a difficult decision.', 'english', 1, '英語 > 頻出単語', 47),
  ('4122be99-23d0-53e0-8ec0-1dd3abc094d7', '401b2ee3-75cf-50f5-b226-6c5c555b5b24', 'opinion', null, '意見', 'What is your opinion about this?', 'english', 1, '英語 > 頻出単語', 48),
  ('82f8fb51-ac81-5f92-b5ef-9987c1581a62', '401b2ee3-75cf-50f5-b226-6c5c555b5b24', 'various', null, 'さまざまな', 'People come here for various reasons.', 'english', 1, '英語 > 頻出単語', 49)
on conflict (id) do update set set_id = excluded.set_id, display_text = excluded.display_text,
  reading_kana = excluded.reading_kana, prompt_hint = excluded.prompt_hint, explanation = excluded.explanation,
  input_type = excluded.input_type, difficulty = excluded.difficulty, unit = excluded.unit, sort_order = excluded.sort_order;
delete from public.questions where set_id = '401b2ee3-75cf-50f5-b226-6c5c555b5b24' and id not in ('df9c8533-060d-50e9-8a7f-4b23ebf7c4e4', 'f72cc915-57b8-560a-aa7f-af30a6b76375', '8f1aaa07-acdb-5a71-9c12-6df4bad6669a', 'd6d695af-e9f5-54d1-b56c-cdf5bb9956e3', '735f7585-63ff-5e87-b292-b2d036b54e51', '98fdc1fa-fa10-5fb2-a415-e3439c915ef8', '2ec6579e-a98a-524e-a521-ba2e5139ceed', '44b610d6-1d0a-5e40-9a7e-528467aa8527', '9537d013-d02e-575c-8b61-0d80a2d5fb2b', '32e947ad-6b75-5c30-95e0-a8de3eb90d7f', 'e6f1cbe9-16a9-55be-a87c-05b8c5989e98', 'a17e6bc7-68e3-57af-b31b-f4fe65bd50cc', '51083969-3d1d-5b70-960c-b4285a3dcc1d', '7b124b03-e89f-51d4-a959-beb8696baee9', 'ad0e81a6-bda3-542e-b19c-331292313c25', '3a193f47-9935-590b-badc-7c0ae41bdb3c', 'f8d36e17-7ef1-5e1a-ae5e-130ca1f1e951', '7b511cae-f783-57d4-9d05-1aeacb9dea31', 'bf8f4540-40db-5227-a901-6f057facc938', 'd53f53a2-be07-5049-ac8f-2a85bda000b0', '3f3b681e-1c28-556a-b029-2c8b0638ac48', '5d84a0c7-5cd2-550d-8a06-47a67d37ab27', 'f13d019b-6d54-5e3c-90e0-054e78b7ac1b', '42fb6761-1c26-518a-8975-478f745caa2c', '43462fd2-bdf9-5f81-a71c-6f9cd1e6ad3a', 'bd26d62a-0cc8-54e3-a605-619189da684b', '22f5e287-9739-5292-b614-c65e8d393e29', '21e9d46b-4660-5522-a730-cd859a46f8a4', 'e7edbeaa-afdd-5094-a2c0-d3f15ac1fe9a', 'eacf13e3-408f-55cb-b2cf-e7c1a5425765', 'e8b747c3-0cb2-59b6-91c1-7cf550f0e2e0', 'd8e15255-6ccc-55d0-9ec4-6ebc94ab4179', 'bb87ecb3-294e-5198-8204-d0538c793ab6', '3a0aa7c4-ce27-522f-b5d4-5eab5054ce23', '29809ae2-fdc8-5012-9418-af78e7765ff9', '8c3e5bfb-02e4-5afb-8d15-213f702f6eec', '3c5d8d76-28e6-57ca-82f1-7e382f062e07', '2c6bae2c-bc4a-5a79-b787-534c1b613d25', '2157eb59-f2dd-515a-bc10-2f2ebdd4fb6e', 'a8320f0f-ad20-5258-8efe-dbc4d95f7f16', '50704ed2-4b62-5f06-ae34-6c7c043e798b', '9f947f3a-827f-51cb-b507-76b14bc33918', 'ceba2cad-52e4-547f-b606-fea825182727', 'f3fb0e5d-38b4-5e27-bd5b-bdd783869f53', 'd30fae95-48e2-582a-9f05-74cce32dc295', '62e4a0af-82e8-538b-9061-ffaf35e41b7c', '8be14a31-40df-5532-9c3b-062dcda3dfbc', 'cb618199-1f81-5fd1-8c79-3c50a3b48915', '4122be99-23d0-53e0-8ec0-1dd3abc094d7', '82f8fb51-ac81-5f92-b5ef-9987c1581a62');

-- 英単語 基本（22問）
insert into public.question_sets (id, subject, title, description, is_public, is_official_test_pool, created_by)
values ('85bda5c5-b64d-5a6e-81cd-ace60f5a97f9', 'english', '英単語 基本', '高校の教科書頻出の英単語。綴りを指で覚えます（大文字小文字は区別します）。', true, false, null)
on conflict (id) do update set subject = excluded.subject, title = excluded.title, description = excluded.description,
  is_public = excluded.is_public, is_official_test_pool = excluded.is_official_test_pool;
insert into public.questions (id, set_id, display_text, reading_kana, prompt_hint, explanation, input_type, difficulty, unit, sort_order) values
  ('1b8b7a8f-a47f-5bb9-904c-b2b3992f8507', '85bda5c5-b64d-5a6e-81cd-ace60f5a97f9', 'environment', null, '環境', 'We must protect the environment.', 'english', 2, '英語 > 基本単語', 0),
  ('8e5543ef-56c5-56bb-b6ab-a7f029a281c0', '85bda5c5-b64d-5a6e-81cd-ace60f5a97f9', 'important', null, '重要な', 'It is important to listen to others.', 'english', 2, '英語 > 基本単語', 1),
  ('d0044644-83ea-5041-adbf-bcda0b4b357a', '85bda5c5-b64d-5a6e-81cd-ace60f5a97f9', 'experience', null, '経験（する）', 'I learned a lot from the experience.', 'english', 2, '英語 > 基本単語', 2),
  ('37f57853-8b93-5753-ae22-ffa6016660c7', '85bda5c5-b64d-5a6e-81cd-ace60f5a97f9', 'knowledge', null, '知識', 'Knowledge is power.', 'english', 2, '英語 > 基本単語', 3),
  ('1f228d3e-58c0-57c5-83ec-b4e78f498670', '85bda5c5-b64d-5a6e-81cd-ace60f5a97f9', 'necessary', null, '必要な', 'Water is necessary for life.', 'english', 2, '英語 > 基本単語', 4),
  ('9658a0ed-7f11-5531-84da-733d9f616891', '85bda5c5-b64d-5a6e-81cd-ace60f5a97f9', 'opportunity', null, '機会', 'This is a good opportunity to study abroad.', 'english', 2, '英語 > 基本単語', 5),
  ('fe399dc0-7ed2-5995-99f1-d436e38cc74d', '85bda5c5-b64d-5a6e-81cd-ace60f5a97f9', 'communicate', null, '意思を伝え合う', 'We communicate with each other by email.', 'english', 2, '英語 > 基本単語', 6),
  ('8046d80f-979d-5cbe-85fc-c252748fba7b', '85bda5c5-b64d-5a6e-81cd-ace60f5a97f9', 'develop', null, '発達させる・開発する', 'The company developed a new app.', 'english', 1, '英語 > 基本単語', 7),
  ('4dfdb318-a4d9-5651-a06d-bd8940cab5b9', '85bda5c5-b64d-5a6e-81cd-ace60f5a97f9', 'society', null, '社会', 'We live in an information society.', 'english', 1, '英語 > 基本単語', 8),
  ('0841db0e-89ce-5acf-9f4e-e7ae1770e82a', '85bda5c5-b64d-5a6e-81cd-ace60f5a97f9', 'culture', null, '文化', 'Japanese culture is popular around the world.', 'english', 1, '英語 > 基本単語', 9),
  ('5e0ca284-0f6e-566e-b2e8-03e03dfa6165', '85bda5c5-b64d-5a6e-81cd-ace60f5a97f9', 'technology', null, '科学技術', 'Technology changes the way we live.', 'english', 2, '英語 > 基本単語', 10),
  ('e607565e-799b-5b40-b101-7e3dd1a4ee23', '85bda5c5-b64d-5a6e-81cd-ace60f5a97f9', 'responsibility', null, '責任', 'It is our responsibility to recycle.', 'english', 2, '英語 > 基本単語', 11),
  ('d62c1436-21b5-50a8-8897-5b6acde87fae', '85bda5c5-b64d-5a6e-81cd-ace60f5a97f9', 'government', null, '政府', 'The government announced a new plan.', 'english', 2, '英語 > 基本単語', 12),
  ('2a38281b-767b-50c2-97ca-6b8bc23b1e4c', '85bda5c5-b64d-5a6e-81cd-ace60f5a97f9', 'economy', null, '経済', 'Tourism supports the local economy.', 'english', 1, '英語 > 基本単語', 13),
  ('3745043a-2a7a-5b8e-8f4a-cb12a9c71ade', '85bda5c5-b64d-5a6e-81cd-ace60f5a97f9', 'population', null, '人口', 'The population of Japan is decreasing.', 'english', 2, '英語 > 基本単語', 14),
  ('0b43cfa6-f4f2-5eaa-b73a-452b1964248c', '85bda5c5-b64d-5a6e-81cd-ace60f5a97f9', 'ancient', null, '古代の', 'We visited an ancient temple.', 'english', 1, '英語 > 基本単語', 15),
  ('1101e961-f91a-5278-aa98-2d83ee6e8331', '85bda5c5-b64d-5a6e-81cd-ace60f5a97f9', 'influence', null, '影響（を与える）', 'Friends have a great influence on us.', 'english', 2, '英語 > 基本単語', 16),
  ('236ca1de-b342-5ad8-9c2a-97e4bc64423e', '85bda5c5-b64d-5a6e-81cd-ace60f5a97f9', 'variety', null, '多様性・種類', 'The shop sells a variety of goods.', 'english', 1, '英語 > 基本単語', 17),
  ('9f1a030c-6f94-5974-a5ba-12fa7cd9af5f', '85bda5c5-b64d-5a6e-81cd-ace60f5a97f9', 'improve', null, '改善する・上達させる', 'I want to improve my English.', 'english', 1, '英語 > 基本単語', 18),
  ('4179c079-538f-5140-b561-94b64aa37aad', '85bda5c5-b64d-5a6e-81cd-ace60f5a97f9', 'consider', null, 'よく考える・〜とみなす', 'Please consider my idea.', 'english', 1, '英語 > 基本単語', 19),
  ('c66468a3-0096-5196-8c7c-8212e1e84779', '85bda5c5-b64d-5a6e-81cd-ace60f5a97f9', 'available', null, '利用できる・手に入る', 'Free Wi-Fi is available here.', 'english', 2, '英語 > 基本単語', 20),
  ('cfb6f1b7-ee26-56ce-9ee4-bf1718efa5e5', '85bda5c5-b64d-5a6e-81cd-ace60f5a97f9', 'achieve', null, '達成する', 'She achieved her goal.', 'english', 1, '英語 > 基本単語', 21)
on conflict (id) do update set set_id = excluded.set_id, display_text = excluded.display_text,
  reading_kana = excluded.reading_kana, prompt_hint = excluded.prompt_hint, explanation = excluded.explanation,
  input_type = excluded.input_type, difficulty = excluded.difficulty, unit = excluded.unit, sort_order = excluded.sort_order;
delete from public.questions where set_id = '85bda5c5-b64d-5a6e-81cd-ace60f5a97f9' and id not in ('1b8b7a8f-a47f-5bb9-904c-b2b3992f8507', '8e5543ef-56c5-56bb-b6ab-a7f029a281c0', 'd0044644-83ea-5041-adbf-bcda0b4b357a', '37f57853-8b93-5753-ae22-ffa6016660c7', '1f228d3e-58c0-57c5-83ec-b4e78f498670', '9658a0ed-7f11-5531-84da-733d9f616891', 'fe399dc0-7ed2-5995-99f1-d436e38cc74d', '8046d80f-979d-5cbe-85fc-c252748fba7b', '4dfdb318-a4d9-5651-a06d-bd8940cab5b9', '0841db0e-89ce-5acf-9f4e-e7ae1770e82a', '5e0ca284-0f6e-566e-b2e8-03e03dfa6165', 'e607565e-799b-5b40-b101-7e3dd1a4ee23', 'd62c1436-21b5-50a8-8897-5b6acde87fae', '2a38281b-767b-50c2-97ca-6b8bc23b1e4c', '3745043a-2a7a-5b8e-8f4a-cb12a9c71ade', '0b43cfa6-f4f2-5eaa-b73a-452b1964248c', '1101e961-f91a-5278-aa98-2d83ee6e8331', '236ca1de-b342-5ad8-9c2a-97e4bc64423e', '9f1a030c-6f94-5974-a5ba-12fa7cd9af5f', '4179c079-538f-5140-b561-94b64aa37aad', 'c66468a3-0096-5196-8c7c-8212e1e84779', 'cfb6f1b7-ee26-56ce-9ee4-bf1718efa5e5');

-- 地理総合 用語（30問）
insert into public.question_sets (id, subject, title, description, is_public, is_official_test_pool, created_by)
values ('fc2d52cf-a826-5e8c-8bfe-2b40de40f6ee', 'social', '地理総合 用語', '地理総合の地図・GIS、生活文化と国際協力、防災に関する基本用語。', true, false, null)
on conflict (id) do update set subject = excluded.subject, title = excluded.title, description = excluded.description,
  is_public = excluded.is_public, is_official_test_pool = excluded.is_official_test_pool;
insert into public.questions (id, set_id, display_text, reading_kana, prompt_hint, explanation, input_type, difficulty, unit, sort_order) values
  ('b4011aa6-7545-539e-b109-d52e0aed1914', 'fc2d52cf-a826-5e8c-8bfe-2b40de40f6ee', '地理情報システム', 'ちりじょうほうしすてむ', '位置に関するさまざまな情報をコンピュータ上の地図に重ねて表示・分析する仕組み', 'GIS。防災や都市計画などに使われる。', 'romaji', 3, '地理総合 > 地図と地理情報システム', 0),
  ('b497d40e-3966-5df2-a136-d101f2588369', 'fc2d52cf-a826-5e8c-8bfe-2b40de40f6ee', '衛星測位システム', 'えいせいそくいしすてむ', '人工衛星の電波を使って、地球上の現在地を求める仕組み', 'アメリカの GPS や日本の「みちびき」など。', 'romaji', 3, '地理総合 > 地図と地理情報システム', 1),
  ('f74254f0-d0c5-5d46-a1ff-40a48ba1d8b3', 'fc2d52cf-a826-5e8c-8bfe-2b40de40f6ee', 'メルカトル図法', 'めるかとるずほう', '経線と緯線が直角に交わるように描いた地図の図法', '航海図に使われる。高緯度ほど面積が大きく表される。', 'romaji', 2, '地理総合 > 地図と地理情報システム', 2),
  ('6e0106ae-3327-5cfc-b5ba-3b7a3d61b38e', 'fc2d52cf-a826-5e8c-8bfe-2b40de40f6ee', '正距方位図法', 'せいきょほういずほう', '図の中心からの距離と方位が正しく表される地図の図法', '航空図に使われる。', 'romaji', 3, '地理総合 > 地図と地理情報システム', 3),
  ('e3986ed2-8a4d-544f-9adc-cd98990c7379', 'fc2d52cf-a826-5e8c-8bfe-2b40de40f6ee', '時差', 'じさ', '地域による標準時の違い', '経度 15 度ごとに 1 時間の差がある。', 'romaji', 1, '地理総合 > 地図と地理情報システム', 4),
  ('cf425383-354e-5a42-8eea-e7090ab7e512', 'fc2d52cf-a826-5e8c-8bfe-2b40de40f6ee', '本初子午線', 'ほんしょしごせん', '経度 0 度の経線', 'イギリスのロンドンにある旧グリニッジ天文台を通る。', 'romaji', 2, '地理総合 > 地図と地理情報システム', 5),
  ('accec97c-0969-5903-94b9-5d912bc2ebad', 'fc2d52cf-a826-5e8c-8bfe-2b40de40f6ee', '日付変更線', 'ひづけへんこうせん', 'ほぼ 180 度の経線に沿って引かれた、日付を調整するための線', '西から東へ越えるときは日付を1日戻す。', 'romaji', 3, '地理総合 > 地図と地理情報システム', 6),
  ('717ce037-295c-501b-b2cf-ef8249364197', 'fc2d52cf-a826-5e8c-8bfe-2b40de40f6ee', '地形図', 'ちけいず', '国土地理院が作成する、土地の起伏や土地利用を表した地図', '縮尺 2 万 5 千分の 1 などがある。等高線で高さを表す。', 'romaji', 1, '地理総合 > 地図と地理情報システム', 7),
  ('8b00965a-aa08-5f3a-baba-dee44906709f', 'fc2d52cf-a826-5e8c-8bfe-2b40de40f6ee', 'ハザードマップ', 'はざーどまっぷ', '自然災害による被害の予測範囲や避難場所などを示した地図', '市町村などが作成している。', 'romaji', 2, '地理総合 > 地図と地理情報システム', 8),
  ('dcb9129e-9c56-57ac-bb0e-45d90268fe36', 'fc2d52cf-a826-5e8c-8bfe-2b40de40f6ee', '主題図', 'しゅだいず', '特定のテーマについて表した地図', '人口分布図、土地利用図など。', 'romaji', 2, '地理総合 > 地図と地理情報システム', 9),
  ('6daaffc1-0d9b-5a03-a79a-b1e484dcf07a', 'fc2d52cf-a826-5e8c-8bfe-2b40de40f6ee', '熱帯', 'ねったい', '最も寒い月の平均気温が 18 ℃ 以上の気候帯', '熱帯雨林気候やサバナ気候がある。', 'romaji', 1, '地理総合 > 国際理解と国際協力', 10),
  ('8f073939-b109-5f8a-92cb-17ae2f986a0f', 'fc2d52cf-a826-5e8c-8bfe-2b40de40f6ee', '乾燥帯', 'かんそうたい', '降水量が少なく、蒸発量が降水量を上回る気候帯', '砂漠気候とステップ気候がある。', 'romaji', 2, '地理総合 > 国際理解と国際協力', 11),
  ('21906fff-5c68-5a00-95b8-d0b96a496e95', 'fc2d52cf-a826-5e8c-8bfe-2b40de40f6ee', '温帯', 'おんたい', '最も寒い月の平均気温が −3 ℃ 以上 18 ℃ 未満の気候帯', '日本の大部分はこの気候帯に属する。', 'romaji', 1, '地理総合 > 国際理解と国際協力', 12),
  ('44a97be8-269e-5033-aed4-79787f45b06a', 'fc2d52cf-a826-5e8c-8bfe-2b40de40f6ee', '冷帯', 'れいたい', '最も寒い月の平均気温が −3 ℃ 未満で、最も暖かい月が 10 ℃ 以上の気候帯', '亜寒帯ともいう。針葉樹林（タイガ）が広がる。', 'romaji', 1, '地理総合 > 国際理解と国際協力', 13),
  ('0bf1e6c3-0e10-5330-9f13-8a56bd8ceecc', 'fc2d52cf-a826-5e8c-8bfe-2b40de40f6ee', 'モンスーン', 'もんすーん', '季節によって風向きが大きく変わる風', '季節風。東アジアや南アジアに雨季をもたらす。', 'romaji', 2, '地理総合 > 国際理解と国際協力', 14),
  ('411b8aa6-97a3-585a-9cee-2a629714dd35', 'fc2d52cf-a826-5e8c-8bfe-2b40de40f6ee', '焼畑農業', 'やきはたのうぎょう', '森林や草地を焼き、その灰を肥料にして作物を育てる農業', '熱帯の地域などで伝統的に行われてきた。', 'romaji', 3, '地理総合 > 国際理解と国際協力', 15),
  ('7e1ba16c-2e8d-5477-bcfc-2b5532138282', 'fc2d52cf-a826-5e8c-8bfe-2b40de40f6ee', '遊牧', 'ゆうぼく', '水や草を求めて、家畜とともに移動しながら暮らす牧畜', '乾燥地域や寒冷な地域などで行われる。', 'romaji', 1, '地理総合 > 国際理解と国際協力', 16),
  ('1635c31e-4dd3-507c-907e-875341de19fa', 'fc2d52cf-a826-5e8c-8bfe-2b40de40f6ee', '世界宗教', 'せかいしゅうきょう', '民族や地域をこえて世界に広がった宗教', 'キリスト教・イスラーム（イスラム教）・仏教。', 'romaji', 3, '地理総合 > 国際理解と国際協力', 17),
  ('084a5cc2-abaf-5943-aa15-cf5c9cdfd4d8', 'fc2d52cf-a826-5e8c-8bfe-2b40de40f6ee', '多文化共生', 'たぶんかきょうせい', '国籍や民族の異なる人々が、互いの文化を認め合いながら共に生きること', '地域の多言語での案内なども、その取り組みの一つ。', 'romaji', 3, '地理総合 > 国際理解と国際協力', 18),
  ('b379fb1e-42f2-582f-86dd-f118bf376311', 'fc2d52cf-a826-5e8c-8bfe-2b40de40f6ee', '政府開発援助', 'せいふかいはつえんじょ', '先進国の政府が発展途上国に行う、資金や技術の援助', 'ODA。', 'romaji', 3, '地理総合 > 国際理解と国際協力', 19),
  ('92da34df-fcdd-5472-8ea3-aa8acbafc208', 'fc2d52cf-a826-5e8c-8bfe-2b40de40f6ee', '非政府組織', 'ひせいふそしき', '政府から独立して、国際協力などの活動を行う民間の団体', 'NGO。', 'romaji', 2, '地理総合 > 国際理解と国際協力', 20),
  ('e9def1b5-b471-559d-a32c-0fdb91c2f52a', 'fc2d52cf-a826-5e8c-8bfe-2b40de40f6ee', 'フェアトレード', 'ふぇあとれーど', '発展途上国の生産者の生活を支えるため、適正な価格で継続的に取引すること', 'コーヒーやカカオなどで広がっている。', 'romaji', 2, '地理総合 > 国際理解と国際協力', 21),
  ('75d1552e-48b8-57b6-aa8c-0281c6507e34', 'fc2d52cf-a826-5e8c-8bfe-2b40de40f6ee', '経済連携協定', 'けいざいれんけいきょうてい', '貿易の自由化に加え、投資や人の移動など幅広い分野で協力する協定', 'EPA。', 'romaji', 3, '地理総合 > 国際理解と国際協力', 22),
  ('2ecc4426-fa74-56c9-ae7a-666db116c3a2', 'fc2d52cf-a826-5e8c-8bfe-2b40de40f6ee', '液状化現象', 'えきじょうかげんしょう', '地震の揺れによって、地盤が液体のようになる現象', '埋め立て地や川沿いの低い土地で起こりやすい。', 'romaji', 3, '地理総合 > 持続可能な地域づくりと私たち', 23),
  ('17d41867-8a36-5b28-bc54-567a53aeeff4', 'fc2d52cf-a826-5e8c-8bfe-2b40de40f6ee', '津波', 'つなみ', '海底の地震などで海水が持ち上げられて起こる、大きな波', '強い揺れを感じたら、すぐに高い所へ避難する。', 'romaji', 1, '地理総合 > 持続可能な地域づくりと私たち', 24),
  ('eae3f48b-9979-541a-8620-d2b3ef341b06', 'fc2d52cf-a826-5e8c-8bfe-2b40de40f6ee', '扇状地', 'せんじょうち', '川が山地から平地に出る所に、土砂が積もってできた扇形の地形', '水はけがよく、果樹園に利用されることが多い。', 'romaji', 2, '地理総合 > 持続可能な地域づくりと私たち', 25),
  ('450dd650-8743-549e-9809-85e2c3883e9c', 'fc2d52cf-a826-5e8c-8bfe-2b40de40f6ee', '三角州', 'さんかくす', '川の河口付近に土砂が積もってできた、低く平らな地形', 'デルタともいう。水害に注意が必要。', 'romaji', 2, '地理総合 > 持続可能な地域づくりと私たち', 26),
  ('28e5ad8e-fcd8-54d6-8737-d60f4ed81e51', 'fc2d52cf-a826-5e8c-8bfe-2b40de40f6ee', '自助', 'じじょ', '災害のときに、自分や家族の身を自分で守ること', '地域で助け合う共助、行政による公助とあわせて防災の考え方。', 'romaji', 1, '地理総合 > 持続可能な地域づくりと私たち', 27),
  ('5b19a7b1-69da-55c0-bdc0-86324ba790b9', 'fc2d52cf-a826-5e8c-8bfe-2b40de40f6ee', 'ヒートアイランド現象', 'ひーとあいらんどげんしょう', '都市の中心部の気温が、周辺の地域より高くなる現象', '舗装や建物、エアコンの排熱などが原因。', 'romaji', 3, '地理総合 > 持続可能な地域づくりと私たち', 28),
  ('9f44b729-51d5-5491-a244-cbd586a287d2', 'fc2d52cf-a826-5e8c-8bfe-2b40de40f6ee', '再生可能エネルギー', 'さいせいかのうえねるぎー', '太陽光や風力など、自然の中でくり返し使えるエネルギー', '発電時に二酸化炭素をほとんど出さない。', 'romaji', 3, '地理総合 > 持続可能な地域づくりと私たち', 29)
on conflict (id) do update set set_id = excluded.set_id, display_text = excluded.display_text,
  reading_kana = excluded.reading_kana, prompt_hint = excluded.prompt_hint, explanation = excluded.explanation,
  input_type = excluded.input_type, difficulty = excluded.difficulty, unit = excluded.unit, sort_order = excluded.sort_order;
delete from public.questions where set_id = 'fc2d52cf-a826-5e8c-8bfe-2b40de40f6ee' and id not in ('b4011aa6-7545-539e-b109-d52e0aed1914', 'b497d40e-3966-5df2-a136-d101f2588369', 'f74254f0-d0c5-5d46-a1ff-40a48ba1d8b3', '6e0106ae-3327-5cfc-b5ba-3b7a3d61b38e', 'e3986ed2-8a4d-544f-9adc-cd98990c7379', 'cf425383-354e-5a42-8eea-e7090ab7e512', 'accec97c-0969-5903-94b9-5d912bc2ebad', '717ce037-295c-501b-b2cf-ef8249364197', '8b00965a-aa08-5f3a-baba-dee44906709f', 'dcb9129e-9c56-57ac-bb0e-45d90268fe36', '6daaffc1-0d9b-5a03-a79a-b1e484dcf07a', '8f073939-b109-5f8a-92cb-17ae2f986a0f', '21906fff-5c68-5a00-95b8-d0b96a496e95', '44a97be8-269e-5033-aed4-79787f45b06a', '0bf1e6c3-0e10-5330-9f13-8a56bd8ceecc', '411b8aa6-97a3-585a-9cee-2a629714dd35', '7e1ba16c-2e8d-5477-bcfc-2b5532138282', '1635c31e-4dd3-507c-907e-875341de19fa', '084a5cc2-abaf-5943-aa15-cf5c9cdfd4d8', 'b379fb1e-42f2-582f-86dd-f118bf376311', '92da34df-fcdd-5472-8ea3-aa8acbafc208', 'e9def1b5-b471-559d-a32c-0fdb91c2f52a', '75d1552e-48b8-57b6-aa8c-0281c6507e34', '2ecc4426-fa74-56c9-ae7a-666db116c3a2', '17d41867-8a36-5b28-bc54-567a53aeeff4', 'eae3f48b-9979-541a-8620-d2b3ef341b06', '450dd650-8743-549e-9809-85e2c3883e9c', '28e5ad8e-fcd8-54d6-8737-d60f4ed81e51', '5b19a7b1-69da-55c0-bdc0-86324ba790b9', '9f44b729-51d5-5491-a244-cbd586a287d2');

-- 歴史総合 用語（79問）
insert into public.question_sets (id, subject, title, description, is_public, is_official_test_pool, created_by)
values ('8ccb4305-1d7e-56ed-8d40-248d6a8cf1cd', 'social', '歴史総合 用語', '歴史総合の3つの大項目（近代化・大衆化・グローバル化）に沿った重要用語。', true, false, null)
on conflict (id) do update set subject = excluded.subject, title = excluded.title, description = excluded.description,
  is_public = excluded.is_public, is_official_test_pool = excluded.is_official_test_pool;
insert into public.questions (id, set_id, display_text, reading_kana, prompt_hint, explanation, input_type, difficulty, unit, sort_order) values
  ('cc251db0-1d17-58c0-a2f1-d9f37035e0a5', '8ccb4305-1d7e-56ed-8d40-248d6a8cf1cd', '大西洋三角貿易', 'たいせいようさんかくぼうえき', 'ヨーロッパ・アフリカ・アメリカ大陸を結んで行われた貿易', '武器などをアフリカへ、奴隷をアメリカ大陸へ、砂糖や綿花などをヨーロッパへ運んだ。', 'romaji', 4, '歴史総合 > 近代化と私たち', 0),
  ('2d2528f2-0e35-59c6-80e6-ec76803a252b', '8ccb4305-1d7e-56ed-8d40-248d6a8cf1cd', '蒸気機関', 'じょうききかん', 'ワットが改良し、工場や鉄道・蒸気船の動力となった機関', '産業革命を支えた技術。', 'romaji', 2, '歴史総合 > 近代化と私たち', 1),
  ('7d944a14-a407-5dd6-99a6-003400f0174c', '8ccb4305-1d7e-56ed-8d40-248d6a8cf1cd', '綿工業', 'めんこうぎょう', 'イギリスの産業革命で、最初に機械化が進んだ工業', '紡績機・織機の発明で生産量が大きく増えた。', 'romaji', 2, '歴史総合 > 近代化と私たち', 2),
  ('80343be1-0d76-57dd-bf83-dc5423555b8a', '8ccb4305-1d7e-56ed-8d40-248d6a8cf1cd', '資本主義', 'しほんしゅぎ', '資本家が労働者を雇い、利潤を求めて商品を生産する経済のしくみ', '産業革命を通じて広まった。', 'romaji', 2, '歴史総合 > 近代化と私たち', 3),
  ('f4bcbfda-641b-56d0-a22a-a55b13caac40', '8ccb4305-1d7e-56ed-8d40-248d6a8cf1cd', '社会主義', 'しゃかいしゅぎ', '生産手段を社会の共有にして、平等な社会をめざす考え方', '労働問題を背景に生まれた。マルクスらが唱えた。', 'romaji', 2, '歴史総合 > 近代化と私たち', 4),
  ('b8b17705-5a42-5e0f-935e-96fe49451f0e', '8ccb4305-1d7e-56ed-8d40-248d6a8cf1cd', 'アメリカ独立宣言', 'あめりかどくりつせんげん', '1776年、基本的人権と革命権をうたって発表された宣言', 'ジェファソンらが起草した。', 'romaji', 3, '歴史総合 > 近代化と私たち', 5),
  ('50cdca03-852e-5da1-9907-119aa1514adb', '8ccb4305-1d7e-56ed-8d40-248d6a8cf1cd', 'フランス人権宣言', 'ふらんすじんけんせんげん', '1789年、人間の自由と平等、国民主権などをうたった宣言', 'フランス革命の初期に国民議会が採択した。', 'romaji', 3, '歴史総合 > 近代化と私たち', 6),
  ('7028a88d-1137-5bfa-b33d-291bf435d9ef', '8ccb4305-1d7e-56ed-8d40-248d6a8cf1cd', '国民国家', 'こくみんこっか', '国民としての一体感をもつ人々によって構成される国家', '共通の言語や歴史の教育を通じて国民意識が育てられた。', 'romaji', 2, '歴史総合 > 近代化と私たち', 7),
  ('dea3df6c-3e0e-5046-b99e-abce422bbe98', '8ccb4305-1d7e-56ed-8d40-248d6a8cf1cd', 'ナショナリズム', 'なしょなりずむ', '国民や民族としてのまとまりや、独立・発展をめざす考え方や運動', '19世紀のヨーロッパで、ドイツやイタリアの統一を進めた。', 'romaji', 2, '歴史総合 > 近代化と私たち', 8),
  ('74430331-b6af-5057-a906-71a4b816cf76', '8ccb4305-1d7e-56ed-8d40-248d6a8cf1cd', 'ナポレオン', 'なぽれおん', 'フランス革命後に皇帝となり、ヨーロッパの大部分を支配した人物', '民法典（ナポレオン法典）で法の下の平等や私有財産の不可侵を定めた。', 'romaji', 2, '歴史総合 > 近代化と私たち', 9),
  ('261ab0f5-33d1-5444-8793-646064e1d644', '8ccb4305-1d7e-56ed-8d40-248d6a8cf1cd', 'ウィーン体制', 'うぃーんたいせい', 'ナポレオン戦争の後、ヨーロッパの秩序を革命前の状態に戻そうとした国際体制', '自由主義やナショナリズムの運動を抑えようとした。', 'romaji', 2, '歴史総合 > 近代化と私たち', 10),
  ('793c7624-f7a5-59be-8e83-71c07d7afe63', '8ccb4305-1d7e-56ed-8d40-248d6a8cf1cd', '南北戦争', 'なんぼくせんそう', '1861年に始まった、アメリカの北部と南部の内戦', 'リンカン大統領が奴隷解放宣言を出した。', 'romaji', 2, '歴史総合 > 近代化と私たち', 11),
  ('1952b9de-e213-5a12-bdb6-023afa9f4550', '8ccb4305-1d7e-56ed-8d40-248d6a8cf1cd', 'アヘン戦争', 'あへんせんそう', '1840年に始まった、イギリスと清との戦争', '南京条約で香港島がイギリスに割譲され、5港が開かれた。', 'romaji', 2, '歴史総合 > 近代化と私たち', 12),
  ('dd2a3f3a-0921-5985-b23f-1b2ee5d1def9', '8ccb4305-1d7e-56ed-8d40-248d6a8cf1cd', '日米修好通商条約', 'にちべいしゅうこうつうしょうじょうやく', '1858年に結ばれた、日本とアメリカの通商条約', '領事裁判権を認め、関税自主権のない不平等条約だった。', 'romaji', 4, '歴史総合 > 近代化と私たち', 13),
  ('f1918a41-56f9-5b42-8b02-3c42a4bec67d', '8ccb4305-1d7e-56ed-8d40-248d6a8cf1cd', '領事裁判権', 'りょうじさいばんけん', '外国人が滞在国で罪を犯しても、自国の領事が自国の法で裁く権利', '1894年、陸奥宗光外相のときに撤廃に成功した。', 'romaji', 3, '歴史総合 > 近代化と私たち', 14),
  ('924b5b6e-8956-53fb-abde-47530879035d', '8ccb4305-1d7e-56ed-8d40-248d6a8cf1cd', '関税自主権', 'かんぜいじしゅけん', '輸入品にかける関税の率を、自国で決める権利', '1911年、小村寿太郎外相のときに完全に回復した。', 'romaji', 3, '歴史総合 > 近代化と私たち', 15),
  ('db119276-2a90-5c40-b4c8-6193dafb5435', '8ccb4305-1d7e-56ed-8d40-248d6a8cf1cd', '富国強兵', 'ふこくきょうへい', '経済を発展させて軍事力を強めることをめざした明治政府のスローガン', '徴兵令（1873年）などが進められた。', 'romaji', 2, '歴史総合 > 近代化と私たち', 16),
  ('e1c1e196-5ea7-55e8-a187-892a115a4c45', '8ccb4305-1d7e-56ed-8d40-248d6a8cf1cd', '殖産興業', 'しょくさんこうぎょう', '明治政府が近代的な産業を育てるために進めた政策', '富岡製糸場などの官営模範工場をつくった。', 'romaji', 3, '歴史総合 > 近代化と私たち', 17),
  ('6436a497-2305-593a-bb28-f41eb544ffb9', '8ccb4305-1d7e-56ed-8d40-248d6a8cf1cd', '地租改正', 'ちそかいせい', '1873年に始まった、土地の所有者に地価の3%を現金で納めさせる税制改革', '政府の財政が安定した。', 'romaji', 2, '歴史総合 > 近代化と私たち', 18),
  ('8f04776e-3035-5da4-95e1-32ecbccbd0dd', '8ccb4305-1d7e-56ed-8d40-248d6a8cf1cd', '文明開化', 'ぶんめいかいか', '明治の初めに、西洋の文化や生活様式が取り入れられた風潮', '洋服、れんが造りの建物、太陽暦などが広まった。', 'romaji', 2, '歴史総合 > 近代化と私たち', 19),
  ('2f3169bd-6109-5761-bcd6-f561c117358f', '8ccb4305-1d7e-56ed-8d40-248d6a8cf1cd', '自由民権運動', 'じゆうみんけんうんどう', '国会の開設や憲法の制定などを求めた明治時代の政治運動', '板垣退助らの民撰議院設立の建白書（1874年）から始まった。', 'romaji', 3, '歴史総合 > 近代化と私たち', 20),
  ('75d5e50e-cac6-53b7-8cd6-b615bda206e4', '8ccb4305-1d7e-56ed-8d40-248d6a8cf1cd', '帝国主義', 'ていこくしゅぎ', '列強が軍事力を背景に、植民地や勢力圏を広げようとした動き', '19世紀後半から本格化し、アフリカの分割などが進んだ。', 'romaji', 2, '歴史総合 > 近代化と私たち', 21),
  ('80443020-f314-58c2-86e0-8f438e0312f8', '8ccb4305-1d7e-56ed-8d40-248d6a8cf1cd', '日清戦争', 'にっしんせんそう', '1894年に始まった、朝鮮をめぐる日本と清の戦争', '下関条約で日本は台湾などを得た。', 'romaji', 2, '歴史総合 > 近代化と私たち', 22),
  ('f1035fdf-0bc7-592b-813a-34a2a7ddaa9a', '8ccb4305-1d7e-56ed-8d40-248d6a8cf1cd', '三国干渉', 'さんごくかんしょう', '1895年、ロシア・フランス・ドイツが日本に遼東半島の返還を求めたこと', '日本はこれを受け入れ、ロシアへの対抗意識が高まった。', 'romaji', 3, '歴史総合 > 近代化と私たち', 23),
  ('f72952aa-7dc2-504c-91c6-44b827351902', '8ccb4305-1d7e-56ed-8d40-248d6a8cf1cd', '日露戦争', 'にちろせんそう', '1904年に始まった、日本とロシアの戦争', 'アメリカの仲介によるポーツマス条約で講和した。', 'romaji', 2, '歴史総合 > 近代化と私たち', 24),
  ('6b29bfb6-eda5-54b0-a3b9-37198a733160', '8ccb4305-1d7e-56ed-8d40-248d6a8cf1cd', '韓国併合', 'かんこくへいごう', '1910年、日本が大韓帝国を植民地にしたこと', '朝鮮総督府を置いて統治した。', 'romaji', 2, '歴史総合 > 近代化と私たち', 25),
  ('e1d9e6ec-1485-5730-bea5-7ab8e418b0d9', '8ccb4305-1d7e-56ed-8d40-248d6a8cf1cd', '辛亥革命', 'しんがいかくめい', '1911年に起こり、清を倒して中華民国を成立させた革命', '孫文が臨時大総統となった。', 'romaji', 2, '歴史総合 > 近代化と私たち', 26),
  ('fb05df6d-1bea-514a-91f0-6dac9881bb3b', '8ccb4305-1d7e-56ed-8d40-248d6a8cf1cd', '移民', 'いみん', '仕事や生活の場を求めて、他の国や地域に移り住む人々', '19世紀には多くの人々がヨーロッパやアジアからアメリカ大陸などへ渡った。', 'romaji', 1, '歴史総合 > 近代化と私たち', 27),
  ('219f7608-2bd1-5ec7-b20d-772f6114b07b', '8ccb4305-1d7e-56ed-8d40-248d6a8cf1cd', '万国博覧会', 'ばんこくはくらんかい', '各国が産業や技術、文化を展示する国際的な博覧会', '1851年のロンドン万博が最初。', 'romaji', 3, '歴史総合 > 近代化と私たち', 28),
  ('22fac85b-87d9-54f0-b849-815f180156a4', '8ccb4305-1d7e-56ed-8d40-248d6a8cf1cd', '総力戦', 'そうりょくせん', '国の経済や国民の生活をすべて動員して戦う戦争', '第一次世界大戦で本格化した。', 'romaji', 2, '歴史総合 > 国際秩序の変化や大衆化と私たち', 29),
  ('37319685-0556-5328-9bae-19c91a1b0d6e', '8ccb4305-1d7e-56ed-8d40-248d6a8cf1cd', 'ロシア革命', 'ろしあかくめい', '1917年に帝政が倒れ、レーニンらによるソヴィエト政権が生まれた革命', '1922年にソヴィエト社会主義共和国連邦が成立した。', 'romaji', 2, '歴史総合 > 国際秩序の変化や大衆化と私たち', 30),
  ('64eb4b8e-9565-5256-81d4-e3a9003e9f36', '8ccb4305-1d7e-56ed-8d40-248d6a8cf1cd', 'ヴェルサイユ条約', 'ゔぇるさいゆじょうやく', '1919年に結ばれた、第一次世界大戦の連合国とドイツとの講和条約', 'ドイツは植民地を失い、巨額の賠償金を課された。', 'romaji', 3, '歴史総合 > 国際秩序の変化や大衆化と私たち', 31),
  ('70d62212-8405-542b-bb0d-4e0c8d4a7919', '8ccb4305-1d7e-56ed-8d40-248d6a8cf1cd', '国際連盟', 'こくさいれんめい', '1920年に発足した、世界の平和を目的とする初めての国際機構', 'アメリカは参加しなかった。', 'romaji', 2, '歴史総合 > 国際秩序の変化や大衆化と私たち', 32),
  ('5d1aab7a-5011-5337-907a-1a0e31ffbdba', '8ccb4305-1d7e-56ed-8d40-248d6a8cf1cd', '民族自決', 'みんぞくじけつ', 'それぞれの民族が、自らの政治のあり方を自ら決めるべきだという考え', 'アメリカのウィルソン大統領が十四か条の平和原則で唱えた。', 'romaji', 2, '歴史総合 > 国際秩序の変化や大衆化と私たち', 33),
  ('de9932b4-61e9-570d-85d0-27851c4b081f', '8ccb4305-1d7e-56ed-8d40-248d6a8cf1cd', '大衆社会', 'たいしゅうしゃかい', '多くの一般の人々が、政治・経済・文化の担い手となる社会', '新聞・ラジオ・映画などのマスメディアが発達した。', 'romaji', 3, '歴史総合 > 国際秩序の変化や大衆化と私たち', 34),
  ('8a607523-2f49-5c95-a5d9-42046c02de99', '8ccb4305-1d7e-56ed-8d40-248d6a8cf1cd', '大正デモクラシー', 'たいしょうでもくらしー', '大正時代に広がった、民主主義や自由主義を求める風潮', '吉野作造が民本主義を唱えた。', 'romaji', 3, '歴史総合 > 国際秩序の変化や大衆化と私たち', 35),
  ('bd040109-c0d3-5861-ab5b-5b8dadc10197', '8ccb4305-1d7e-56ed-8d40-248d6a8cf1cd', '普通選挙法', 'ふつうせんきょほう', '1925年に成立した、満25歳以上のすべての男性に選挙権を与えた法律', '同じ年に治安維持法も成立した。', 'romaji', 3, '歴史総合 > 国際秩序の変化や大衆化と私たち', 36),
  ('436d29d7-1ff0-53f9-970c-22a7ccec86ee', '8ccb4305-1d7e-56ed-8d40-248d6a8cf1cd', '治安維持法', 'ちあんいじほう', '1925年に成立した、社会主義の運動などを取り締まる法律', 'のちに対象が広げられ、言論や思想の統制に使われた。', 'romaji', 2, '歴史総合 > 国際秩序の変化や大衆化と私たち', 37),
  ('0b685223-0381-569c-8135-9a679a055807', '8ccb4305-1d7e-56ed-8d40-248d6a8cf1cd', '女性参政権', 'じょせいさんせいけん', '女性が選挙で投票し、立候補する権利', '日本では1945年に認められ、翌年の選挙で女性議員が誕生した。', 'romaji', 3, '歴史総合 > 国際秩序の変化や大衆化と私たち', 38),
  ('cb163c37-139f-5b7f-b538-f7904212c145', '8ccb4305-1d7e-56ed-8d40-248d6a8cf1cd', '世界恐慌', 'せかいきょうこう', '1929年、ニューヨークの株式市場での株価の暴落から始まった世界的な不況', '各国で失業者が急増した。', 'romaji', 2, '歴史総合 > 国際秩序の変化や大衆化と私たち', 39),
  ('4bf77906-35bb-5bef-9038-3718ea590fde', '8ccb4305-1d7e-56ed-8d40-248d6a8cf1cd', 'ニューディール政策', 'にゅーでぃーるせいさく', '世界恐慌に対して、アメリカのローズヴェルト大統領が行った経済政策', '公共事業などで、政府が経済に積極的に介入した。', 'romaji', 3, '歴史総合 > 国際秩序の変化や大衆化と私たち', 40),
  ('9157b40f-6af8-5a64-8da1-34588b04e41c', '8ccb4305-1d7e-56ed-8d40-248d6a8cf1cd', 'ブロック経済', 'ぶろっくけいざい', '本国と植民地などで経済圏をつくり、他国の商品を締め出す政策', 'イギリスやフランスが行い、国際的な対立を深めた。', 'romaji', 2, '歴史総合 > 国際秩序の変化や大衆化と私たち', 41),
  ('beb9c1f9-7fea-55ed-a557-82fc29f2b47f', '8ccb4305-1d7e-56ed-8d40-248d6a8cf1cd', 'ファシズム', 'ふぁしずむ', '個人の自由を否定し、独裁と対外侵略を進める全体主義の運動や体制', 'イタリアのムッソリーニ、ドイツのヒトラー（ナチス）など。', 'romaji', 2, '歴史総合 > 国際秩序の変化や大衆化と私たち', 42),
  ('8bceae35-db3e-570f-b9f6-9ed74ca560e5', '8ccb4305-1d7e-56ed-8d40-248d6a8cf1cd', '満州事変', 'まんしゅうじへん', '1931年、関東軍が南満州鉄道の線路を爆破したことから始まった軍事行動', '翌年、満州国が建国された。', 'romaji', 2, '歴史総合 > 国際秩序の変化や大衆化と私たち', 43),
  ('816cbdfc-bff9-5397-9682-fe0baa457350', '8ccb4305-1d7e-56ed-8d40-248d6a8cf1cd', '日中戦争', 'にっちゅうせんそう', '1937年に始まった、日本と中国の全面的な戦争', '盧溝橋事件がきっかけとなった。', 'romaji', 3, '歴史総合 > 国際秩序の変化や大衆化と私たち', 44),
  ('ac353a18-71aa-5bb0-942b-2ba76ce8563e', '8ccb4305-1d7e-56ed-8d40-248d6a8cf1cd', '第二次世界大戦', 'だいにじせかいたいせん', '1939年、ドイツのポーランド侵攻によって始まった戦争', '1945年に終結した。', 'romaji', 3, '歴史総合 > 国際秩序の変化や大衆化と私たち', 45),
  ('08a813fc-28ef-5196-b4cb-9ea700f4ca05', '8ccb4305-1d7e-56ed-8d40-248d6a8cf1cd', '太平洋戦争', 'たいへいようせんそう', '1941年、日本の真珠湾攻撃などから始まった、日本とアメリカ・イギリスなどとの戦争', '1945年、日本はポツダム宣言を受け入れて降伏した。', 'romaji', 3, '歴史総合 > 国際秩序の変化や大衆化と私たち', 46),
  ('c46dcf1d-a905-52d2-9124-795b8e710fa3', '8ccb4305-1d7e-56ed-8d40-248d6a8cf1cd', '大西洋憲章', 'たいせいようけんしょう', '1941年、アメリカとイギリスの首脳が戦後の国際秩序の原則を示した宣言', '国際連合の理念の基礎となった。', 'romaji', 3, '歴史総合 > 国際秩序の変化や大衆化と私たち', 47),
  ('80d0bb68-41fe-586d-98a7-15ca2e6195f2', '8ccb4305-1d7e-56ed-8d40-248d6a8cf1cd', '国際連合', 'こくさいれんごう', '1945年に発足した、平和と安全の維持を目的とする国際機構', '本部はニューヨーク。', 'romaji', 2, '歴史総合 > 国際秩序の変化や大衆化と私たち', 48),
  ('41d96bb6-6770-5b74-bc4c-7fd2f3dc943b', '8ccb4305-1d7e-56ed-8d40-248d6a8cf1cd', '安全保障理事会', 'あんぜんほしょうりじかい', '国際連合で、国際平和と安全の維持に主要な責任を負う機関', '常任理事国5か国は拒否権をもつ。', 'romaji', 3, '歴史総合 > 国際秩序の変化や大衆化と私たち', 49),
  ('fce6e716-390f-59c2-879e-c5a60aea8440', '8ccb4305-1d7e-56ed-8d40-248d6a8cf1cd', '冷戦', 'れいせん', '第二次世界大戦後の、アメリカとソ連を中心とする対立', '両国が直接戦うことはなかったが、各地で代理戦争が起きた。', 'romaji', 1, '歴史総合 > 国際秩序の変化や大衆化と私たち', 50),
  ('11ac480b-04f6-5ec1-8c0e-bb5b666e8990', '8ccb4305-1d7e-56ed-8d40-248d6a8cf1cd', '農地改革', 'のうちかいかく', '戦後、地主の土地を国が買い上げ、小作人に安く売り渡した改革', '自作農が大幅に増えた。', 'romaji', 2, '歴史総合 > 国際秩序の変化や大衆化と私たち', 51),
  ('18cdd889-0ef6-5da7-80d7-6cc305d30c84', '8ccb4305-1d7e-56ed-8d40-248d6a8cf1cd', '財閥解体', 'ざいばつかいたい', '戦後、日本の経済を支配していた大企業のグループを解体した改革', '経済の民主化の一つとして行われた。', 'romaji', 2, '歴史総合 > 国際秩序の変化や大衆化と私たち', 52),
  ('923993b5-dabb-5856-9c53-7f8dd77793fd', '8ccb4305-1d7e-56ed-8d40-248d6a8cf1cd', '朝鮮戦争', 'ちょうせんせんそう', '1950年に始まった、朝鮮半島の南北の国家の間の戦争', '日本は特需によって経済が回復した。', 'romaji', 3, '歴史総合 > 国際秩序の変化や大衆化と私たち', 53),
  ('f03aa68b-8f5f-5d85-a0fe-ba5e254a7cf7', '8ccb4305-1d7e-56ed-8d40-248d6a8cf1cd', '高度経済成長', 'こうどけいざいせいちょう', '1950年代半ばから1973年ごろまで続いた、日本の急速な経済成長', '家電製品が普及し、国民の生活が大きく変わった。', 'romaji', 3, '歴史総合 > グローバル化と私たち', 54),
  ('d4d99a1b-ba6b-5f34-a871-ada41c33b317', '8ccb4305-1d7e-56ed-8d40-248d6a8cf1cd', '石油危機', 'せきゆきき', '1973年、中東での戦争をきっかけに原油の価格が大きく上がったこと', 'オイルショック。日本の高度経済成長が終わった。', 'romaji', 2, '歴史総合 > グローバル化と私たち', 55),
  ('24d14330-b820-5388-b4ad-01e48b623784', '8ccb4305-1d7e-56ed-8d40-248d6a8cf1cd', '公害', 'こうがい', '産業活動などによって環境が汚され、人々の健康や生活が害されること', '水俣病・新潟水俣病・イタイイタイ病・四日市ぜんそくを四大公害病という。', 'romaji', 1, '歴史総合 > グローバル化と私たち', 56),
  ('36048571-45e2-51f5-b239-6c585e21a0f5', '8ccb4305-1d7e-56ed-8d40-248d6a8cf1cd', '公害対策基本法', 'こうがいたいさくきほんほう', '1967年に制定された、公害対策の基本となる法律', '1993年に環境基本法に引き継がれた。', 'romaji', 3, '歴史総合 > グローバル化と私たち', 57),
  ('6e7325a2-75d8-571e-a169-69e489ef2a5a', '8ccb4305-1d7e-56ed-8d40-248d6a8cf1cd', '日米安全保障条約', 'にちべいあんぜんほしょうじょうやく', '1951年、サンフランシスコ平和条約と同じ日に結ばれた日米間の条約', 'アメリカ軍が日本に駐留することを認めた。', 'romaji', 4, '歴史総合 > グローバル化と私たち', 58),
  ('8b484f0b-6f8a-5ab3-a56f-9799c727e0b1', '8ccb4305-1d7e-56ed-8d40-248d6a8cf1cd', '日ソ共同宣言', 'にっそきょうどうせんげん', '1956年、日本とソ連の国交を回復させた宣言', 'これにより日本の国際連合への加盟が実現した。', 'romaji', 3, '歴史総合 > グローバル化と私たち', 59),
  ('91b06919-abc1-53c9-b79b-87e30a0dd66c', '8ccb4305-1d7e-56ed-8d40-248d6a8cf1cd', '日韓基本条約', 'にっかんきほんじょうやく', '1965年、日本と韓国の国交を正常化した条約', '佐藤栄作内閣のときに結ばれた。', 'romaji', 3, '歴史総合 > グローバル化と私たち', 60),
  ('844dd7f1-7a43-5fa3-ad20-203c2641d62a', '8ccb4305-1d7e-56ed-8d40-248d6a8cf1cd', '日中共同声明', 'にっちゅうきょうどうせいめい', '1972年、日本と中華人民共和国の国交を正常化した声明', '1978年には日中平和友好条約が結ばれた。', 'romaji', 4, '歴史総合 > グローバル化と私たち', 61),
  ('0d9911c8-2903-583d-8b1c-d8f0f641610d', '8ccb4305-1d7e-56ed-8d40-248d6a8cf1cd', '沖縄返還', 'おきなわへんかん', '1972年、沖縄の施政権がアメリカから日本に返されたこと', '返還後もアメリカ軍の基地の多くが残った。', 'romaji', 2, '歴史総合 > グローバル化と私たち', 62),
  ('7808651e-adc5-5cd1-bd61-a868f72572da', '8ccb4305-1d7e-56ed-8d40-248d6a8cf1cd', 'アジア・アフリカ会議', 'あじあ・あふりかかいぎ', '1955年、インドネシアのバンドンで開かれた国際会議', '平和十原則を採択した。', 'romaji', 3, '歴史総合 > グローバル化と私たち', 63),
  ('d591572b-d807-5ed8-85ae-b2713dac68e8', '8ccb4305-1d7e-56ed-8d40-248d6a8cf1cd', '第三世界', 'だいさんせかい', '冷戦期に、東西どちらの陣営にも属さなかったアジア・アフリカなどの国々', '非同盟諸国として連帯した。', 'romaji', 2, '歴史総合 > グローバル化と私たち', 64),
  ('d4cc0b52-47a1-53e1-8ba8-78723d642a69', '8ccb4305-1d7e-56ed-8d40-248d6a8cf1cd', 'キューバ危機', 'きゅーばきき', '1962年、ソ連がカリブ海の島国にミサイル基地を建設し、米ソの核戦争の危機が高まった事件', 'これをきっかけに米ソの対話が進んだ。', 'romaji', 2, '歴史総合 > グローバル化と私たち', 65),
  ('2155a6d0-5228-5443-bda7-cd139f0970df', '8ccb4305-1d7e-56ed-8d40-248d6a8cf1cd', 'ベトナム戦争', 'べとなむせんそう', '1960年代に本格化した、アメリカが介入した東南アジアの戦争', '世界各地で反戦運動が広がった。', 'romaji', 2, '歴史総合 > グローバル化と私たち', 66),
  ('10eb491c-1dc4-5621-9a09-e5abfae90213', '8ccb4305-1d7e-56ed-8d40-248d6a8cf1cd', 'ベルリンの壁', 'べるりんのかべ', '1961年に東ドイツが築き、1989年に崩壊した、冷戦の象徴となった壁', '翌1990年に東西ドイツが統一した。', 'romaji', 2, '歴史総合 > グローバル化と私たち', 67),
  ('762e67ff-f28e-5d1c-be5c-a8a072558136', '8ccb4305-1d7e-56ed-8d40-248d6a8cf1cd', 'マルタ会談', 'まるたかいだん', '1989年、アメリカとソ連の首脳が冷戦の終結を宣言した会談', '地中海の島で行われた。', 'romaji', 2, '歴史総合 > グローバル化と私たち', 68),
  ('00410d65-07e8-55fb-9b18-ca5f83121059', '8ccb4305-1d7e-56ed-8d40-248d6a8cf1cd', 'ソ連解体', 'それんかいたい', '1991年、ソヴィエト社会主義共和国連邦が消滅したこと', '独立国家共同体（CIS）がつくられた。', 'romaji', 2, '歴史総合 > グローバル化と私たち', 69),
  ('c2848102-ebb7-569e-b2e4-995e6cdac9f4', '8ccb4305-1d7e-56ed-8d40-248d6a8cf1cd', 'ヨーロッパ連合', 'よーろっぱれんごう', '1993年に発足した、ヨーロッパの国々の地域統合', 'EU。共通通貨ユーロを導入した。', 'romaji', 3, '歴史総合 > グローバル化と私たち', 70),
  ('f31d1fd0-dc42-5e98-8699-06d14d793d92', '8ccb4305-1d7e-56ed-8d40-248d6a8cf1cd', '東南アジア諸国連合', 'とうなんあじあしょこくれんごう', '1967年に発足した、東南アジアの国々の地域協力の機構', 'ASEAN。', 'romaji', 4, '歴史総合 > グローバル化と私たち', 71),
  ('d2baa412-3edf-5d88-a5d7-57871e970b6b', '8ccb4305-1d7e-56ed-8d40-248d6a8cf1cd', 'グローバル化', 'ぐろーばるか', '人・もの・お金・情報が国境を越えて移動し、地球規模で結びつきが強まること', '冷戦の終結後に急速に進んだ。', 'romaji', 2, '歴史総合 > グローバル化と私たち', 72),
  ('0496b77d-feef-56fc-a412-15738b843753', '8ccb4305-1d7e-56ed-8d40-248d6a8cf1cd', '地域紛争', 'ちいきふんそう', '冷戦の後、各地で起こった、民族や宗教の対立などによる争い', '旧ユーゴスラビアの紛争など。', 'romaji', 2, '歴史総合 > グローバル化と私たち', 73),
  ('37fd5136-701d-5637-b4a8-7558a75e4cb9', '8ccb4305-1d7e-56ed-8d40-248d6a8cf1cd', '難民', 'なんみん', '迫害や紛争などから逃れるため、自分の国を離れた人々', '国連難民高等弁務官事務所（UNHCR）が保護・支援を行う。', 'romaji', 1, '歴史総合 > グローバル化と私たち', 74),
  ('b91122ba-a5a5-5d8d-ba0b-cad9112f9d69', '8ccb4305-1d7e-56ed-8d40-248d6a8cf1cd', '持続可能な開発目標', 'じぞくかのうなかいはつもくひょう', '2015年に国連で採択された、2030年までに達成をめざす17の目標', 'SDGs。', 'romaji', 4, '歴史総合 > グローバル化と私たち', 75),
  ('1fc90b1f-b5fb-5a66-aa28-434baac42e13', '8ccb4305-1d7e-56ed-8d40-248d6a8cf1cd', 'バブル経済', 'ばぶるけいざい', '1980年代後半、株価や地価が実際の価値以上に高くなった日本の経済の状況', '1990年代の初めに崩壊し、長い不況が続いた。', 'romaji', 2, '歴史総合 > グローバル化と私たち', 76),
  ('6f741481-f4fe-5442-b445-0df217bae161', '8ccb4305-1d7e-56ed-8d40-248d6a8cf1cd', '男女雇用機会均等法', 'だんじょこようきかいきんとうほう', '1985年に制定された、職場での男女の差別をなくすための法律', '募集・採用・昇進などで性別による差別を禁じている。', 'romaji', 4, '歴史総合 > グローバル化と私たち', 77),
  ('3910bdca-3ed6-5f7e-a15c-8bd98238dfbf', '8ccb4305-1d7e-56ed-8d40-248d6a8cf1cd', '情報通信技術', 'じょうほうつうしんぎじゅつ', 'コンピュータやインターネットを使って情報をやり取りする技術', 'ICT。グローバル化を大きく進めた。', 'romaji', 3, '歴史総合 > グローバル化と私たち', 78)
on conflict (id) do update set set_id = excluded.set_id, display_text = excluded.display_text,
  reading_kana = excluded.reading_kana, prompt_hint = excluded.prompt_hint, explanation = excluded.explanation,
  input_type = excluded.input_type, difficulty = excluded.difficulty, unit = excluded.unit, sort_order = excluded.sort_order;
delete from public.questions where set_id = '8ccb4305-1d7e-56ed-8d40-248d6a8cf1cd' and id not in ('cc251db0-1d17-58c0-a2f1-d9f37035e0a5', '2d2528f2-0e35-59c6-80e6-ec76803a252b', '7d944a14-a407-5dd6-99a6-003400f0174c', '80343be1-0d76-57dd-bf83-dc5423555b8a', 'f4bcbfda-641b-56d0-a22a-a55b13caac40', 'b8b17705-5a42-5e0f-935e-96fe49451f0e', '50cdca03-852e-5da1-9907-119aa1514adb', '7028a88d-1137-5bfa-b33d-291bf435d9ef', 'dea3df6c-3e0e-5046-b99e-abce422bbe98', '74430331-b6af-5057-a906-71a4b816cf76', '261ab0f5-33d1-5444-8793-646064e1d644', '793c7624-f7a5-59be-8e83-71c07d7afe63', '1952b9de-e213-5a12-bdb6-023afa9f4550', 'dd2a3f3a-0921-5985-b23f-1b2ee5d1def9', 'f1918a41-56f9-5b42-8b02-3c42a4bec67d', '924b5b6e-8956-53fb-abde-47530879035d', 'db119276-2a90-5c40-b4c8-6193dafb5435', 'e1c1e196-5ea7-55e8-a187-892a115a4c45', '6436a497-2305-593a-bb28-f41eb544ffb9', '8f04776e-3035-5da4-95e1-32ecbccbd0dd', '2f3169bd-6109-5761-bcd6-f561c117358f', '75d5e50e-cac6-53b7-8cd6-b615bda206e4', '80443020-f314-58c2-86e0-8f438e0312f8', 'f1035fdf-0bc7-592b-813a-34a2a7ddaa9a', 'f72952aa-7dc2-504c-91c6-44b827351902', '6b29bfb6-eda5-54b0-a3b9-37198a733160', 'e1d9e6ec-1485-5730-bea5-7ab8e418b0d9', 'fb05df6d-1bea-514a-91f0-6dac9881bb3b', '219f7608-2bd1-5ec7-b20d-772f6114b07b', '22fac85b-87d9-54f0-b849-815f180156a4', '37319685-0556-5328-9bae-19c91a1b0d6e', '64eb4b8e-9565-5256-81d4-e3a9003e9f36', '70d62212-8405-542b-bb0d-4e0c8d4a7919', '5d1aab7a-5011-5337-907a-1a0e31ffbdba', 'de9932b4-61e9-570d-85d0-27851c4b081f', '8a607523-2f49-5c95-a5d9-42046c02de99', 'bd040109-c0d3-5861-ab5b-5b8dadc10197', '436d29d7-1ff0-53f9-970c-22a7ccec86ee', '0b685223-0381-569c-8135-9a679a055807', 'cb163c37-139f-5b7f-b538-f7904212c145', '4bf77906-35bb-5bef-9038-3718ea590fde', '9157b40f-6af8-5a64-8da1-34588b04e41c', 'beb9c1f9-7fea-55ed-a557-82fc29f2b47f', '8bceae35-db3e-570f-b9f6-9ed74ca560e5', '816cbdfc-bff9-5397-9682-fe0baa457350', 'ac353a18-71aa-5bb0-942b-2ba76ce8563e', '08a813fc-28ef-5196-b4cb-9ea700f4ca05', 'c46dcf1d-a905-52d2-9124-795b8e710fa3', '80d0bb68-41fe-586d-98a7-15ca2e6195f2', '41d96bb6-6770-5b74-bc4c-7fd2f3dc943b', 'fce6e716-390f-59c2-879e-c5a60aea8440', '11ac480b-04f6-5ec1-8c0e-bb5b666e8990', '18cdd889-0ef6-5da7-80d7-6cc305d30c84', '923993b5-dabb-5856-9c53-7f8dd77793fd', 'f03aa68b-8f5f-5d85-a0fe-ba5e254a7cf7', 'd4d99a1b-ba6b-5f34-a871-ada41c33b317', '24d14330-b820-5388-b4ad-01e48b623784', '36048571-45e2-51f5-b239-6c585e21a0f5', '6e7325a2-75d8-571e-a169-69e489ef2a5a', '8b484f0b-6f8a-5ab3-a56f-9799c727e0b1', '91b06919-abc1-53c9-b79b-87e30a0dd66c', '844dd7f1-7a43-5fa3-ad20-203c2641d62a', '0d9911c8-2903-583d-8b1c-d8f0f641610d', '7808651e-adc5-5cd1-bd61-a868f72572da', 'd591572b-d807-5ed8-85ae-b2713dac68e8', 'd4cc0b52-47a1-53e1-8ba8-78723d642a69', '2155a6d0-5228-5443-bda7-cd139f0970df', '10eb491c-1dc4-5621-9a09-e5abfae90213', '762e67ff-f28e-5d1c-be5c-a8a072558136', '00410d65-07e8-55fb-9b18-ca5f83121059', 'c2848102-ebb7-569e-b2e4-995e6cdac9f4', 'f31d1fd0-dc42-5e98-8699-06d14d793d92', 'd2baa412-3edf-5d88-a5d7-57871e970b6b', '0496b77d-feef-56fc-a412-15738b843753', '37fd5136-701d-5637-b4a8-7558a75e4cb9', 'b91122ba-a5a5-5d8d-ba0b-cad9112f9d69', '1fc90b1f-b5fb-5a66-aa28-434baac42e13', '6f741481-f4fe-5442-b445-0df217bae161', '3910bdca-3ed6-5f7e-a15c-8bd98238dfbf');

-- Python 基本構文（20問）
insert into public.question_sets (id, subject, title, description, is_public, is_official_test_pool, created_by)
values ('d401bb2a-e983-592e-8744-63dce381f3fc', 'info', 'Python 基本構文', '情報Iで使う Python の基本構文。記号・大文字小文字・インデント（Tab またはスペース4つ）まで正確に入力します。', true, false, null)
on conflict (id) do update set subject = excluded.subject, title = excluded.title, description = excluded.description,
  is_public = excluded.is_public, is_official_test_pool = excluded.is_official_test_pool;
insert into public.questions (id, set_id, display_text, reading_kana, prompt_hint, explanation, input_type, difficulty, unit, sort_order) values
  ('f9c61444-ea76-5d85-8977-3a6f033bc8d3', 'd401bb2a-e983-592e-8744-63dce381f3fc', 'print("Hello, World!")', null, '画面に「Hello, World!」と表示する', 'print() は引数を画面に出力する関数。', 'code', 3, '情報I > プログラミング（Python）', 0),
  ('7072236a-f450-54ef-bad4-46c6aa45ebf8', 'd401bb2a-e983-592e-8744-63dce381f3fc', 'x = 10', null, '変数 x に 10 を代入する', '= は「等しい」ではなく「代入」。', 'code', 1, '情報I > プログラミング（Python）', 1),
  ('86d3808e-ac5e-5c65-9c53-2173a31de6cd', 'd401bb2a-e983-592e-8744-63dce381f3fc', 'total = a + b', null, 'a と b の和を total に代入する', '算術演算子: + - * / // % **', 'code', 2, '情報I > プログラミング（Python）', 2),
  ('8f913bf4-214a-5268-b53c-705b51fd3bc9', 'd401bb2a-e983-592e-8744-63dce381f3fc', 'name = input("Name: ")', null, 'キーボードから入力された文字列を name に代入する', 'input() の戻り値は文字列。数値にするには int() を使う。', 'code', 3, '情報I > プログラミング（Python）', 3),
  ('c7ebda52-6f49-599f-b250-b9de2c65b69e', 'd401bb2a-e983-592e-8744-63dce381f3fc', 'scores = [80, 65, 90]', null, '3つの点数を要素にもつリストを作る', 'リストの要素は 0 番目から数える（scores[0] は 80）。', 'code', 3, '情報I > プログラミング（Python）', 4),
  ('f0b59332-355b-591c-9f1b-e33c2b37ba7d', 'd401bb2a-e983-592e-8744-63dce381f3fc', 'len(scores)', null, 'リスト scores の要素数を求める', '文字列の長さも len() で求められる。', 'code', 2, '情報I > プログラミング（Python）', 5),
  ('381ae95c-4dcb-560e-887d-6f7289165bac', 'd401bb2a-e983-592e-8744-63dce381f3fc', 'scores.append(75)', null, 'リスト scores の末尾に 75 を追加する', 'メソッドは「オブジェクト.メソッド名()」の形で呼び出す。', 'code', 3, '情報I > プログラミング（Python）', 6),
  ('d49631f0-f3ab-58b5-8071-d9985a386d9e', 'd401bb2a-e983-592e-8744-63dce381f3fc', 'average = sum(scores) / len(scores)', null, '点数の平均を求める', 'sum() は合計、len() は個数。', 'code', 4, '情報I > プログラミング（Python）', 7),
  ('22000e4f-bb78-5301-87f7-36d4271febfd', 'd401bb2a-e983-592e-8744-63dce381f3fc', 'x % 2 == 0', null, 'x が偶数かどうかを判定する式', '% は割り算の余り、== は等しいかどうかの比較。', 'code', 2, '情報I > プログラミング（Python）', 8),
  ('aef2144e-bf55-5808-9bbc-9b6f5854aba8', 'd401bb2a-e983-592e-8744-63dce381f3fc', 'import random', null, '乱数を扱うモジュールを読み込む', 'モジュールを使う前に import する。', 'code', 2, '情報I > プログラミング（Python）', 9),
  ('090ad4c1-fcfe-5497-b790-171940f07a57', 'd401bb2a-e983-592e-8744-63dce381f3fc', 'n = random.randint(1, 6)', null, '1 以上 6 以下の整数の乱数を n に代入する（さいころ）', 'randint(a, b) は両端の a と b も含む。', 'code', 3, '情報I > プログラミング（Python）', 10),
  ('612063ea-1c26-52c8-8b45-14507b0f2a52', 'd401bb2a-e983-592e-8744-63dce381f3fc', 'if x > 0:
    print("positive")', null, 'x が正のときだけ表示する（分岐）', '条件の後に「:」を付け、実行する処理はインデントする。', 'code', 4, '情報I > プログラミング（Python）', 11),
  ('f5d1bda7-c78f-5156-8864-05a23f1a70eb', 'd401bb2a-e983-592e-8744-63dce381f3fc', 'if score >= 60:
    print("pass")
else:
    print("fail")', null, '60点以上なら pass、そうでなければ fail と表示する', 'else: は if の条件が成り立たないときの処理。', 'code', 5, '情報I > プログラミング（Python）', 12),
  ('b550e755-8b1d-53f7-b216-55745c0523bb', 'd401bb2a-e983-592e-8744-63dce381f3fc', 'for i in range(5):
    print(i)', null, '0 から 4 までを順に表示する（反復）', 'range(5) は 0, 1, 2, 3, 4 を生成する。', 'code', 4, '情報I > プログラミング（Python）', 13),
  ('0d6233ca-48f1-5b19-84a9-cc062c1d19a1', 'd401bb2a-e983-592e-8744-63dce381f3fc', 'while n < 10:
    n = n + 1', null, 'n が 10 未満の間、n を 1 ずつ増やす', '条件がずっと成り立つと無限ループになるので注意。', 'code', 4, '情報I > プログラミング（Python）', 14),
  ('70251ae6-3058-5429-8ae8-3af0e5c4bd8e', 'd401bb2a-e983-592e-8744-63dce381f3fc', 'def add(a, b):
    return a + b', null, '2つの数の和を返す関数 add を定義する', 'def で関数を定義し、return で値を返す。', 'code', 4, '情報I > プログラミング（Python）', 15),
  ('447f4cb8-0dfb-5e2c-9dc5-4281f73f1135', 'd401bb2a-e983-592e-8744-63dce381f3fc', 'data = {"apple": 120, "banana": 80}', null, '果物の名前と値段を対応づける辞書を作る', '辞書は キー: 値 の組を { } で囲む。', 'code', 4, '情報I > プログラミング（Python）', 16),
  ('b0e55cf0-b1bf-52f9-9003-a14947a5aea5', 'd401bb2a-e983-592e-8744-63dce381f3fc', 'for key, value in data.items():
    print(key, value)', null, '辞書のキーと値をすべて表示する', 'items() はキーと値の組を順に取り出す。', 'code', 5, '情報I > プログラミング（Python）', 17),
  ('b0fadad4-260f-5406-ac8c-38723fc17828', 'd401bb2a-e983-592e-8744-63dce381f3fc', 'text = "abc".upper()', null, '文字列を大文字に変換する', '結果は "ABC"。小文字にするのは lower()。', 'code', 3, '情報I > プログラミング（Python）', 18),
  ('22ee6102-3290-5d19-8b30-7705d94f3bc8', 'd401bb2a-e983-592e-8744-63dce381f3fc', 'print(f"{name} is {age} years old")', null, 'f文字列で変数の値を埋め込んで表示する', 'f"..." の中の {変数名} が値に置き換わる。', 'code', 4, '情報I > プログラミング（Python）', 19)
on conflict (id) do update set set_id = excluded.set_id, display_text = excluded.display_text,
  reading_kana = excluded.reading_kana, prompt_hint = excluded.prompt_hint, explanation = excluded.explanation,
  input_type = excluded.input_type, difficulty = excluded.difficulty, unit = excluded.unit, sort_order = excluded.sort_order;
delete from public.questions where set_id = 'd401bb2a-e983-592e-8744-63dce381f3fc' and id not in ('f9c61444-ea76-5d85-8977-3a6f033bc8d3', '7072236a-f450-54ef-bad4-46c6aa45ebf8', '86d3808e-ac5e-5c65-9c53-2173a31de6cd', '8f913bf4-214a-5268-b53c-705b51fd3bc9', 'c7ebda52-6f49-599f-b250-b9de2c65b69e', 'f0b59332-355b-591c-9f1b-e33c2b37ba7d', '381ae95c-4dcb-560e-887d-6f7289165bac', 'd49631f0-f3ab-58b5-8071-d9985a386d9e', '22000e4f-bb78-5301-87f7-36d4271febfd', 'aef2144e-bf55-5808-9bbc-9b6f5854aba8', '090ad4c1-fcfe-5497-b790-171940f07a57', '612063ea-1c26-52c8-8b45-14507b0f2a52', 'f5d1bda7-c78f-5156-8864-05a23f1a70eb', 'b550e755-8b1d-53f7-b216-55745c0523bb', '0d6233ca-48f1-5b19-84a9-cc062c1d19a1', '70251ae6-3058-5429-8ae8-3af0e5c4bd8e', '447f4cb8-0dfb-5e2c-9dc5-4281f73f1135', 'b0e55cf0-b1bf-52f9-9003-a14947a5aea5', 'b0fadad4-260f-5406-ac8c-38723fc17828', '22ee6102-3290-5d19-8b30-7705d94f3bc8');

-- 情報I 用語 2（情報社会・デジタル化・ネットワーク・データの活用）（85問）
insert into public.question_sets (id, subject, title, description, is_public, is_official_test_pool, created_by)
values ('10b6be06-5066-5395-ac1b-d8c27426fc29', 'info', '情報I 用語 2（情報社会・デジタル化・ネットワーク・データの活用）', '情報Iの教科書の単元に沿った重要用語。単元で絞り込んで練習できます。', true, false, null)
on conflict (id) do update set subject = excluded.subject, title = excluded.title, description = excluded.description,
  is_public = excluded.is_public, is_official_test_pool = excluded.is_official_test_pool;
insert into public.questions (id, set_id, display_text, reading_kana, prompt_hint, explanation, input_type, difficulty, unit, sort_order) values
  ('d2319079-1205-5f52-8b6d-0b0465cc9f2f', '10b6be06-5066-5395-ac1b-d8c27426fc29', '知的財産権', 'ちてきざいさんけん', '人間の知的な創作活動によって生み出されたものを保護する権利の総称', '産業財産権と著作権などに分けられる。', 'romaji', 3, '情報I > 情報社会と法', 0),
  ('321e9cb2-2ced-564f-b3db-2a796f229e92', '10b6be06-5066-5395-ac1b-d8c27426fc29', '産業財産権', 'さんぎょうざいさんけん', '特許権・実用新案権・意匠権・商標権をまとめた呼び名', '特許庁に出願し、登録されることで権利が発生する。', 'romaji', 3, '情報I > 情報社会と法', 1),
  ('3e99b33d-0451-5401-9822-01bb1da14328', '10b6be06-5066-5395-ac1b-d8c27426fc29', '特許権', 'とっきょけん', '産業上利用できる新しい発明を独占的に利用できる権利', '存続期間は原則として出願から20年。', 'romaji', 2, '情報I > 情報社会と法', 2),
  ('5cbea284-08f9-5113-b9b4-4be9b8787a7a', '10b6be06-5066-5395-ac1b-d8c27426fc29', '商標権', 'しょうひょうけん', '商品やサービスに使うマークや名称を保護する権利', '10年ごとに更新すれば、継続して保護される。', 'romaji', 2, '情報I > 情報社会と法', 3),
  ('6a9f279e-e526-5f62-a68a-5c75ee0462af', '10b6be06-5066-5395-ac1b-d8c27426fc29', '肖像権', 'しょうぞうけん', '自分の顔や姿を無断で撮影・公開されない権利', '法律の条文ではなく、裁判の判例によって認められてきた。', 'romaji', 2, '情報I > 情報社会と法', 4),
  ('f0de2a7d-9320-5584-848a-7de44bd81c54', '10b6be06-5066-5395-ac1b-d8c27426fc29', '引用', 'いんよう', '他人の著作物を、出典を明示して必要な範囲で自分の著作物に取り入れること', '自分の文章が主で引用部分が従であること、引用部分を明確に区別することなどが条件。', 'romaji', 1, '情報I > 情報社会と法', 5),
  ('0721f04a-b4b3-5f75-bf21-35ba1491cb16', '10b6be06-5066-5395-ac1b-d8c27426fc29', 'クリエイティブ・コモンズ', 'くりえいてぃぶ・こもんず', '作者が作品の利用条件を意思表示するためのライセンスの仕組み', '表示（BY）・非営利（NC）・改変禁止（ND）・継承（SA）の組み合わせで示す。', 'romaji', 3, '情報I > 情報社会と法', 6),
  ('19cc4e3f-c6fc-5fe4-b34f-f4929eb8686e', '10b6be06-5066-5395-ac1b-d8c27426fc29', '不正アクセス禁止法', 'ふせいあくせすきんしほう', '他人のIDやパスワードを無断で使ってコンピュータを利用することなどを禁じた法律', '他人のIDとパスワードを無断で第三者に教える行為も処罰の対象になる。', 'romaji', 3, '情報I > 情報社会と法', 7),
  ('3fb63409-6274-535a-8cbe-6ebcb2386f92', '10b6be06-5066-5395-ac1b-d8c27426fc29', '個人情報保護法', 'こじんじょうほうほごほう', '個人情報を取り扱う事業者が守るべき義務などを定めた法律', '本人の同意なく第三者に提供することは原則として禁止されている。', 'romaji', 3, '情報I > 情報社会と法', 8),
  ('5489ef6f-62a9-5232-8d5a-191f09b6bb4a', '10b6be06-5066-5395-ac1b-d8c27426fc29', '情報モラル', 'じょうほうもらる', '情報社会で適正に活動するための基となる考え方と態度', '自分と他者の権利を尊重し、情報社会での行動に責任をもつことが大切。', 'romaji', 2, '情報I > 情報社会と法', 9),
  ('0062d3e2-618f-575c-812a-be2330b18b22', '10b6be06-5066-5395-ac1b-d8c27426fc29', 'デジタルデバイド', 'でじたるでばいど', '情報技術を利用できる人とできない人との間に生じる格差', '年齢・地域・経済状況などが要因となる。情報格差ともいう。', 'romaji', 2, '情報I > 情報社会と法', 10),
  ('11790a76-5110-54da-8f67-12282bf9d90b', '10b6be06-5066-5395-ac1b-d8c27426fc29', 'フィッシング', 'ふぃっしんぐ', '実在の企業などを装った偽のメールやWebサイトで、IDやパスワードを盗み取る詐欺', 'メール内のリンクを安易に開かず、公式サイトから確認する。', 'romaji', 2, '情報I > 情報社会と法', 11),
  ('a97ffa66-9dde-574d-9563-9f6812d170b4', '10b6be06-5066-5395-ac1b-d8c27426fc29', 'マルウェア', 'まるうぇあ', 'コンピュータに害を与える目的で作られた悪意のあるソフトウェアの総称', 'ウイルス、ワーム、トロイの木馬、ランサムウェアなどがある。', 'romaji', 2, '情報I > 情報社会と法', 12),
  ('e9408b16-3f97-5ade-a32d-c41bc487f2a5', '10b6be06-5066-5395-ac1b-d8c27426fc29', '情報デザイン', 'じょうほうでざいん', '目的や受け手に合わせて、情報をわかりやすく伝わるように整理・表現すること', '抽象化・可視化・構造化などの手法を使う。', 'romaji', 3, '情報I > 情報デザイン', 13),
  ('a20fb3a7-094e-5668-9ffe-003fb447bcb7', '10b6be06-5066-5395-ac1b-d8c27426fc29', 'ユニバーサルデザイン', 'ゆにばーさるでざいん', '年齢や障害の有無などにかかわらず、できるだけ多くの人が利用しやすいように設計すること', '段差のない入口や、多言語の案内表示などが例。', 'romaji', 3, '情報I > 情報デザイン', 14),
  ('23ccf252-4514-54a1-85ba-8fd9e0c75507', '10b6be06-5066-5395-ac1b-d8c27426fc29', 'アクセシビリティ', 'あくせしびりてぃ', '高齢者や障害のある人を含め、誰もが情報やサービスを利用できる度合い', '画像に代替テキストを付ける、文字と背景の色の差を大きくするなどで高められる。', 'romaji', 2, '情報I > 情報デザイン', 15),
  ('117231ca-11d5-5540-9665-97ec5051f8db', '10b6be06-5066-5395-ac1b-d8c27426fc29', 'ユーザビリティ', 'ゆーざびりてぃ', '製品やサービスの使いやすさ', '目的を効率よく、満足して達成できるかで評価する。', 'romaji', 2, '情報I > 情報デザイン', 16),
  ('68ea90a8-4b9b-5028-8eb8-a17c0854683c', '10b6be06-5066-5395-ac1b-d8c27426fc29', 'ピクトグラム', 'ぴくとぐらむ', '伝えたい情報を単純な図記号で表したもの', '非常口のマークのように、言葉に頼らずに意味を伝えられる。', 'romaji', 2, '情報I > 情報デザイン', 17),
  ('c3ddd217-26b7-5835-bd78-c49c81bafd24', '10b6be06-5066-5395-ac1b-d8c27426fc29', '抽象化', 'ちゅうしょうか', '情報の本質的な部分を取り出し、不要な部分を取り除くこと', '路線図は、駅の順番やつながりに着目して抽象化した例。', 'romaji', 2, '情報I > 情報デザイン', 18),
  ('3e98f28b-fa05-5809-917b-84b3f6ada92e', '10b6be06-5066-5395-ac1b-d8c27426fc29', '可視化', 'かしか', 'データや関係を図やグラフなど、目に見える形で表すこと', '数値の表をグラフにすると、傾向をつかみやすくなる。', 'romaji', 1, '情報I > 情報デザイン', 19),
  ('39762c7b-8162-54d1-a083-2b16356fa5cf', '10b6be06-5066-5395-ac1b-d8c27426fc29', '構造化', 'こうぞうか', '情報を階層や順序などで整理し、関係をわかりやすくすること', '見出し・箇条書き・表などを使う。', 'romaji', 2, '情報I > 情報デザイン', 20),
  ('022664c2-c83f-5acb-a3be-bc521947da85', '10b6be06-5066-5395-ac1b-d8c27426fc29', 'シグニファイア', 'しぐにふぁいあ', '利用者がとるべき行動を示す手がかり', 'ボタンの立体的な見た目は「押せる」ことを示す。', 'romaji', 2, '情報I > 情報デザイン', 21),
  ('f65d36ca-5291-51fd-9de1-26a36c92360f', '10b6be06-5066-5395-ac1b-d8c27426fc29', 'アナログ', 'あなろぐ', '連続的に変化する量で情報を表す方式', '針で示す時計や、レコードの溝などが例。', 'romaji', 1, '情報I > 情報のデジタル化', 22),
  ('f235de0c-abbb-5953-8b8c-0ae2813a617e', '10b6be06-5066-5395-ac1b-d8c27426fc29', 'デジタル', 'でじたる', '情報を一定の間隔で区切り、段階的な数値で表す方式', 'コピーや伝送をしても劣化しにくい。', 'romaji', 1, '情報I > 情報のデジタル化', 23),
  ('91aa3c77-3fcb-5060-a31b-1a702a6f5b91', '10b6be06-5066-5395-ac1b-d8c27426fc29', '符号化', 'ふごうか', '量子化した値を 0 と 1 の並びに置き換えること', 'デジタル化は 標本化 → 量子化 → 符号化 の順に行う。', 'romaji', 1, '情報I > 情報のデジタル化', 24),
  ('57c45588-946c-5794-b36c-957f18715bdb', '10b6be06-5066-5395-ac1b-d8c27426fc29', '十六進法', 'じゅうろくしんほう', '0〜9 と A〜F の16種類の記号で数を表す方法', '2進数の4桁を1桁で表せる。例: 2進数 1111 は 16進数で F。', 'romaji', 3, '情報I > 情報のデジタル化', 25),
  ('8894a0a0-160c-5fdd-9a22-3407ba0a2956', '10b6be06-5066-5395-ac1b-d8c27426fc29', '補数', 'ほすう', 'コンピュータで負の数を表したり、減算を加算で行ったりするために使う数', '2進数の「2の補数」は、各ビットを反転して1を加えて求める。', 'romaji', 1, '情報I > 情報のデジタル化', 26),
  ('d441b5df-6f9a-54cf-99d2-7612787d27ca', '10b6be06-5066-5395-ac1b-d8c27426fc29', '画素', 'がそ', '画像を構成する最小の点', 'ピクセルともいう。画素数が多いほど細かく表現できる。', 'romaji', 1, '情報I > 情報のデジタル化', 27),
  ('2fc0a861-ef3d-50d7-9e1a-eb6ef775bc00', '10b6be06-5066-5395-ac1b-d8c27426fc29', '光の三原色', 'ひかりのさんげんしょく', 'ディスプレイで色を表すのに使う赤・緑・青', 'RGB。重ねるほど明るくなり、すべて重ねると白になる（加法混色）。', 'romaji', 3, '情報I > 情報のデジタル化', 28),
  ('be535491-df72-5ced-9c76-fa1622498cdd', '10b6be06-5066-5395-ac1b-d8c27426fc29', '色の三原色', 'いろのさんげんしょく', '印刷で色を表すのに使うシアン・マゼンタ・イエロー', 'CMY。重ねるほど暗くなる（減法混色）。', 'romaji', 3, '情報I > 情報のデジタル化', 29),
  ('03759ecf-b923-53d1-a53f-15d645c9d9c1', '10b6be06-5066-5395-ac1b-d8c27426fc29', 'フレームレート', 'ふれーむれーと', '動画で1秒間に表示する画像（コマ）の数', '単位は fps。大きいほど動きがなめらかになる。', 'romaji', 2, '情報I > 情報のデジタル化', 30),
  ('2c80eab0-cfbd-5583-998f-1c0cf039548f', '10b6be06-5066-5395-ac1b-d8c27426fc29', 'ランレングス圧縮', 'らんれんぐすあっしゅく', '同じ値が続く部分を「値と個数」で表す圧縮方法', '例: AAAABB → A4B2。可逆圧縮の一つ。', 'romaji', 3, '情報I > 情報のデジタル化', 31),
  ('10c0d56e-a1dc-5431-8b0d-d3656caf4f1e', '10b6be06-5066-5395-ac1b-d8c27426fc29', 'サンプリング周波数', 'さんぷりんぐしゅうはすう', '音などのアナログ信号を1秒間に標本化する回数', '単位は Hz。音楽CDは 44.1kHz。', 'romaji', 3, '情報I > 情報のデジタル化', 32),
  ('00548293-1195-5267-89cc-3043cc2408a5', '10b6be06-5066-5395-ac1b-d8c27426fc29', 'CPU', 'CPU', 'コンピュータの中心で、演算と制御を行う装置', '中央処理装置。命令を 取り出し → 解読 → 実行 の順に処理する。', 'romaji', 1, '情報I > コンピュータの仕組み', 33),
  ('c882c5d6-78fc-55db-a751-b0eac674cfc7', '10b6be06-5066-5395-ac1b-d8c27426fc29', '主記憶装置', 'しゅきおくそうち', 'CPUが直接読み書きする、プログラムやデータを一時的に記憶する装置', 'メインメモリ。電源を切ると内容が消える。', 'romaji', 2, '情報I > コンピュータの仕組み', 34),
  ('0c219ed8-e198-52f8-a8f3-b046ae2b9544', '10b6be06-5066-5395-ac1b-d8c27426fc29', '補助記憶装置', 'ほじょきおくそうち', '電源を切ってもデータを保存しておける記憶装置', 'SSD、HDD、USBメモリなど。', 'romaji', 3, '情報I > コンピュータの仕組み', 35),
  ('167805ff-c4b8-5e77-ab21-387e3d280d30', '10b6be06-5066-5395-ac1b-d8c27426fc29', 'オペレーティングシステム', 'おぺれーてぃんぐしすてむ', 'ハードウェアを管理し、アプリケーションが動く基盤となるソフトウェア', 'OS。Windows、macOS、Linux、Android など。', 'romaji', 3, '情報I > コンピュータの仕組み', 36),
  ('77ed916b-3f38-50bb-9e8b-24188314a300', '10b6be06-5066-5395-ac1b-d8c27426fc29', 'アプリケーションソフトウェア', 'あぷりけーしょんそふとうぇあ', '文書作成や表計算など、特定の目的のために使うソフトウェア', 'OS の上で動作する。', 'romaji', 4, '情報I > コンピュータの仕組み', 37),
  ('277d601f-4ff6-5af7-a26a-f26b8cc6d0ef', '10b6be06-5066-5395-ac1b-d8c27426fc29', '論理回路', 'ろんりかいろ', '0 と 1 の入力に対して論理演算を行う回路', 'AND回路・OR回路・NOT回路を組み合わせて加算なども行う。', 'romaji', 2, '情報I > コンピュータの仕組み', 38),
  ('229370bf-35e7-5320-949e-ee9ca0ba0a86', '10b6be06-5066-5395-ac1b-d8c27426fc29', '論理積', 'ろんりせき', '2つの入力がどちらも 1 のときだけ 1 を出力する演算', 'AND。', 'romaji', 2, '情報I > コンピュータの仕組み', 39),
  ('1f583769-85ab-57ae-8cf2-e9f951d25db0', '10b6be06-5066-5395-ac1b-d8c27426fc29', '論理和', 'ろんりわ', '2つの入力の少なくとも一方が 1 なら 1 を出力する演算', 'OR。', 'romaji', 1, '情報I > コンピュータの仕組み', 40),
  ('995bfb6f-5595-5b9d-a3d5-7c59502dcb66', '10b6be06-5066-5395-ac1b-d8c27426fc29', '否定', 'ひてい', '入力が 1 なら 0、0 なら 1 を出力する演算', 'NOT。', 'romaji', 1, '情報I > コンピュータの仕組み', 41),
  ('33e9aa3f-b289-557c-b391-8db173dcec92', '10b6be06-5066-5395-ac1b-d8c27426fc29', 'クロック周波数', 'くろっくしゅうはすう', 'CPUが動作の基準として1秒間に刻む信号の回数', '単位は Hz。高いほど一般に処理が速い。', 'romaji', 3, '情報I > コンピュータの仕組み', 42),
  ('fd43d74e-8eaf-596e-afe4-fa526964eccc', '10b6be06-5066-5395-ac1b-d8c27426fc29', '入力装置', 'にゅうりょくそうち', 'キーボードやマウスなど、データをコンピュータに入れる装置', 'コンピュータの五大装置は 入力・出力・記憶・演算・制御。', 'romaji', 3, '情報I > コンピュータの仕組み', 43),
  ('88a8b75c-34ac-5712-8ec1-5c9d9d155de4', '10b6be06-5066-5395-ac1b-d8c27426fc29', 'LAN', 'LAN', '学校や家庭など、限られた範囲のコンピュータを結ぶネットワーク', 'Local Area Network。広い範囲を結ぶものは WAN。', 'romaji', 1, '情報I > ネットワークと情報セキュリティ', 44),
  ('80a96aee-d35f-5659-a28a-dff4afe07747', '10b6be06-5066-5395-ac1b-d8c27426fc29', 'インターネット', 'いんたーねっと', '世界中のネットワークを相互に接続した、地球規模のネットワーク', 'TCP/IP という共通のプロトコルで通信する。', 'romaji', 2, '情報I > ネットワークと情報セキュリティ', 45),
  ('744c0357-d7bf-5fea-9135-bfe156fc2d43', '10b6be06-5066-5395-ac1b-d8c27426fc29', 'ルータ', 'るーた', '異なるネットワークの間で、パケットの転送経路を選んで中継する機器', '宛先の IP アドレスを見て次の送り先を決める。', 'romaji', 1, '情報I > ネットワークと情報セキュリティ', 46),
  ('be57ff2a-0a66-5213-bd04-7a5d82ebe9e1', '10b6be06-5066-5395-ac1b-d8c27426fc29', 'DNS', 'DNS', 'ドメイン名と IP アドレスを対応づける仕組み', 'Domain Name System。Web ページを開くときに最初に問い合わせる。', 'romaji', 1, '情報I > ネットワークと情報セキュリティ', 47),
  ('98e11a4d-5b71-540d-a4b3-1e046aa80d75', '10b6be06-5066-5395-ac1b-d8c27426fc29', 'パケット交換方式', 'ぱけっとこうかんほうしき', 'データを小さな単位に分けて送る通信方式', '1本の回線を複数の通信で共有でき、効率がよい。', 'romaji', 3, '情報I > ネットワークと情報セキュリティ', 48),
  ('3b61e715-3022-50cc-a15e-104f05d23070', '10b6be06-5066-5395-ac1b-d8c27426fc29', 'URL', 'URL', 'Web ページなどの場所を示す文字列', 'スキーム（https）・ドメイン名・パスなどからなる。', 'romaji', 1, '情報I > ネットワークと情報セキュリティ', 49),
  ('7239f9a7-f29f-5682-9b1e-67b3d5e29035', '10b6be06-5066-5395-ac1b-d8c27426fc29', 'HTTPS', 'HTTPS', '通信を暗号化して Web ページをやり取りするためのプロトコル', 'ブラウザに鍵のマークが表示される。', 'romaji', 2, '情報I > ネットワークと情報セキュリティ', 50),
  ('70bec1a6-8dc3-5dba-9bfb-ab93a981f8f4', '10b6be06-5066-5395-ac1b-d8c27426fc29', '共通鍵暗号方式', 'きょうつうかぎあんごうほうしき', '暗号化と復号に同じ鍵を使う暗号方式', '処理は速いが、鍵を相手に安全に渡す方法が課題になる。', 'romaji', 4, '情報I > ネットワークと情報セキュリティ', 51),
  ('0d8da646-3320-5f42-a394-77dc54e2adeb', '10b6be06-5066-5395-ac1b-d8c27426fc29', 'デジタル署名', 'でじたるしょめい', '送信者本人であることと、内容が改ざんされていないことを確かめる仕組み', '送信者の秘密鍵で署名し、受信者は送信者の公開鍵で検証する。', 'romaji', 2, '情報I > ネットワークと情報セキュリティ', 52),
  ('4f7d4342-235b-50fa-a968-51e36207831b', '10b6be06-5066-5395-ac1b-d8c27426fc29', '電子証明書', 'でんししょうめいしょ', '公開鍵の持ち主が本物であることを、認証局が証明するデータ', 'HTTPS の通信でも、サーバの正しさを確かめるのに使われる。', 'romaji', 3, '情報I > ネットワークと情報セキュリティ', 53),
  ('705f8d6c-a64e-53ac-9a57-f3774e46e134', '10b6be06-5066-5395-ac1b-d8c27426fc29', '多要素認証', 'たようそにんしょう', '知識・所持・生体のうち、異なる種類の要素を2つ以上組み合わせて本人を確認すること', 'パスワード（知識）とスマートフォンに届く確認コード（所持）の組み合わせなど。', 'romaji', 3, '情報I > ネットワークと情報セキュリティ', 54),
  ('bbe8337f-24a6-5e72-b56c-2618c21bc6f0', '10b6be06-5066-5395-ac1b-d8c27426fc29', '無線LAN', 'むせんLAN', '電波を使ってネットワークに接続する仕組み', 'Wi-Fi はその規格に対応した機器の呼び名として広く使われる。', 'romaji', 2, '情報I > ネットワークと情報セキュリティ', 55),
  ('0818721b-29ae-5d15-ac86-6fb71a8de16f', '10b6be06-5066-5395-ac1b-d8c27426fc29', 'バックアップ', 'ばっくあっぷ', 'データの消失に備えて、別の場所に複製を保存しておくこと', 'ランサムウェアの被害への対策としても重要。', 'romaji', 2, '情報I > ネットワークと情報セキュリティ', 56),
  ('71dd1799-7d9d-5845-8858-007927545aee', '10b6be06-5066-5395-ac1b-d8c27426fc29', '量的データ', 'りょうてきでーた', '数値で表され、大小の比較や計算に意味があるデータ', '身長、気温、テストの点数など。', 'romaji', 2, '情報I > データの活用', 57),
  ('efeb904d-831e-5db5-b2d2-8d8e85003613', '10b6be06-5066-5395-ac1b-d8c27426fc29', '質的データ', 'しつてきでーた', '分類や種類を表すデータ', '血液型、好きな教科、都道府県名など。', 'romaji', 2, '情報I > データの活用', 58),
  ('00524656-ea23-5a21-93a7-39f3b3a84262', '10b6be06-5066-5395-ac1b-d8c27426fc29', '最頻値', 'さいひんち', 'データの中で最も多く現れる値', 'モード。代表値の一つ。', 'romaji', 2, '情報I > データの活用', 59),
  ('13810a52-bc19-559b-9cd9-6f975fbefbf6', '10b6be06-5066-5395-ac1b-d8c27426fc29', '分散', 'ぶんさん', '各データと平均値との差（偏差）の2乗の平均', 'その正の平方根が標準偏差。', 'romaji', 1, '情報I > データの活用', 60),
  ('4ce748a6-7cc9-5dd7-900e-7ccd2a526060', '10b6be06-5066-5395-ac1b-d8c27426fc29', '四分位数', 'しぶんいすう', 'データを小さい順に並べて4等分する位置にある値', '第1四分位数・第2四分位数（中央値）・第3四分位数。', 'romaji', 2, '情報I > データの活用', 61),
  ('def7464a-59ff-586b-8795-7786530fb017', '10b6be06-5066-5395-ac1b-d8c27426fc29', '箱ひげ図', 'はこひげず', '最小値・四分位数・最大値を使って、データの散らばりを表した図', '複数のデータの分布を比べるのに便利。', 'romaji', 2, '情報I > データの活用', 62),
  ('711927ff-b74b-55d0-9cae-9cbdae943989', '10b6be06-5066-5395-ac1b-d8c27426fc29', 'ヒストグラム', 'ひすとぐらむ', 'データをいくつかの区間に分け、それぞれの度数を柱の高さで表したグラフ', '度数分布表をグラフにしたもの。', 'romaji', 2, '情報I > データの活用', 63),
  ('00ba952a-d3c6-57c2-90b8-9b38118b74b9', '10b6be06-5066-5395-ac1b-d8c27426fc29', '外れ値', 'はずれち', '他のデータから大きく離れた値', '平均値は外れ値の影響を受けやすいが、中央値は受けにくい。', 'romaji', 1, '情報I > データの活用', 64),
  ('5aeebf93-19ef-5e2e-9d93-6d291352ba8d', '10b6be06-5066-5395-ac1b-d8c27426fc29', '回帰直線', 'かいきちょくせん', '散布図の点の並びに最もよく当てはまる直線', '一方の値からもう一方の値を予測するのに使う。', 'romaji', 2, '情報I > データの活用', 65),
  ('90e12d06-1e9a-5db0-af83-ce309fec0cae', '10b6be06-5066-5395-ac1b-d8c27426fc29', 'オープンデータ', 'おーぷんでーた', '誰でも自由に利用・再配布できる形で公開されたデータ', '国や自治体の統計データなど。', 'romaji', 2, '情報I > データの活用', 66),
  ('fe8daffb-cbed-5597-855f-b803149f6fa7', '10b6be06-5066-5395-ac1b-d8c27426fc29', 'ビッグデータ', 'びっぐでーた', '量が膨大で、種類や発生する頻度も多様なデータ', 'SNS の投稿や、センサーで集めた位置情報など。', 'romaji', 2, '情報I > データの活用', 67),
  ('9a07d89f-9ed1-5b1e-af1f-f86d9398f338', '10b6be06-5066-5395-ac1b-d8c27426fc29', 'テキストマイニング', 'てきすとまいにんぐ', '文章のデータから、よく使われる語や語どうしの関係を分析すること', 'アンケートの自由記述の分析などに使う。', 'romaji', 3, '情報I > データの活用', 68),
  ('e3f9147a-71df-54d3-84c3-8c1910a30cb7', '10b6be06-5066-5395-ac1b-d8c27426fc29', '関係データベース', 'かんけいでーたべーす', 'データを表の形で管理し、表どうしを関連づけて扱うデータベース', 'リレーショナルデータベース。SQL で操作する。', 'romaji', 3, '情報I > データの活用', 69),
  ('afb52318-7ff8-50b3-bc58-d20007d1dfe8', '10b6be06-5066-5395-ac1b-d8c27426fc29', '順次構造', 'じゅんじこうぞう', '処理を上から順に実行するアルゴリズムの構造', '基本構造の一つ。', 'romaji', 2, '情報I > アルゴリズムとプログラミング', 70),
  ('a75ab09b-2f69-5408-bbd8-5bd1ffea7b44', '10b6be06-5066-5395-ac1b-d8c27426fc29', '分岐構造', 'ぶんきこうぞう', '条件によって実行する処理を切り替えるアルゴリズムの構造', '選択構造ともいう。Python では if 文で書く。', 'romaji', 2, '情報I > アルゴリズムとプログラミング', 71),
  ('f309bee0-de08-594a-a473-5a0faead833a', '10b6be06-5066-5395-ac1b-d8c27426fc29', '反復構造', 'はんぷくこうぞう', '同じ処理を繰り返すアルゴリズムの構造', 'Python では for 文や while 文で書く。', 'romaji', 2, '情報I > アルゴリズムとプログラミング', 72),
  ('eb1121b2-b376-5bbf-a01b-5dc5ce7f0cb6', '10b6be06-5066-5395-ac1b-d8c27426fc29', '変数', 'へんすう', 'データを一時的に入れておく、名前の付いた入れ物', 'Python では x = 10 のように代入する。', 'romaji', 1, '情報I > アルゴリズムとプログラミング', 73),
  ('3963950c-033f-5748-86d1-d076a81f10dd', '10b6be06-5066-5395-ac1b-d8c27426fc29', '配列', 'はいれつ', '同じ種類のデータを並べ、番号で扱えるようにしたもの', '番号を添字という。Python ではリストを使う。', 'romaji', 1, '情報I > アルゴリズムとプログラミング', 74),
  ('aea013ad-cb29-59b5-bd57-97a848d6ca64', '10b6be06-5066-5395-ac1b-d8c27426fc29', '関数', 'かんすう', '一連の処理をまとめて名前を付け、呼び出して使えるようにしたもの', 'Python では def で定義する。', 'romaji', 1, '情報I > アルゴリズムとプログラミング', 75),
  ('9595d44a-84e4-5104-a14a-15e00fd2ab7d', '10b6be06-5066-5395-ac1b-d8c27426fc29', '線形探索', 'せんけいたんさく', 'データを先頭から順に調べて目的の値を探す方法', 'データが整列されていなくても使える。', 'romaji', 2, '情報I > アルゴリズムとプログラミング', 76),
  ('a0f36bfb-0fb3-5091-b2db-7fc55f1c881e', '10b6be06-5066-5395-ac1b-d8c27426fc29', '二分探索', 'にぶんたんさく', '整列したデータの中央の値と比べて、探す範囲を半分ずつ狭める方法', 'データが整列されている必要があるが、線形探索より速い。', 'romaji', 2, '情報I > アルゴリズムとプログラミング', 77),
  ('10257e31-149c-56dc-a3ca-5b8c4884a551', '10b6be06-5066-5395-ac1b-d8c27426fc29', '整列', 'せいれつ', 'データを決められた順序に並べ替えること', 'ソート。選択ソート・バブルソートなどの方法がある。', 'romaji', 1, '情報I > アルゴリズムとプログラミング', 78),
  ('794b708d-5fb9-5f5c-b4b7-499070a8edfe', '10b6be06-5066-5395-ac1b-d8c27426fc29', 'フローチャート', 'ふろーちゃーと', '処理の流れを記号と矢印で表した図', '流れ図ともいう。', 'romaji', 2, '情報I > アルゴリズムとプログラミング', 79),
  ('fe2d26c1-aef5-5e84-a7d6-957f88bef691', '10b6be06-5066-5395-ac1b-d8c27426fc29', 'デバッグ', 'でばっぐ', 'プログラムの誤りを見つけて直すこと', 'プログラムの誤りのことをバグという。', 'romaji', 1, '情報I > アルゴリズムとプログラミング', 80),
  ('283eccee-3c4c-5d28-89a2-1fac4a055207', '10b6be06-5066-5395-ac1b-d8c27426fc29', 'モデル', 'もでる', '対象の本質的な部分を取り出して、単純化して表したもの', '物理モデル・図的モデル・数式モデルなどがある。', 'romaji', 1, '情報I > モデル化とシミュレーション', 81),
  ('55a2bd28-e6de-539b-b075-34bfe538f03c', '10b6be06-5066-5395-ac1b-d8c27426fc29', '確定的モデル', 'かくていてきもでる', '不確定な要素を含まず、条件が決まれば結果が一通りに決まるモデル', '預金の利息の計算など。', 'romaji', 3, '情報I > モデル化とシミュレーション', 82),
  ('accd92ae-be4c-5f56-8655-a9e8fa585258', '10b6be06-5066-5395-ac1b-d8c27426fc29', '確率的モデル', 'かくりつてきもでる', '偶然に左右される要素を含むモデル', 'サイコロの目や、店のレジの待ち行列など。乱数を使って再現する。', 'romaji', 3, '情報I > モデル化とシミュレーション', 83),
  ('3c8f17a4-62ad-53e4-9013-499330def2ed', '10b6be06-5066-5395-ac1b-d8c27426fc29', '乱数', 'らんすう', '規則性がなく、次に出る値を予測できない数', 'Python では random モジュールで発生させる。', 'romaji', 1, '情報I > モデル化とシミュレーション', 84)
on conflict (id) do update set set_id = excluded.set_id, display_text = excluded.display_text,
  reading_kana = excluded.reading_kana, prompt_hint = excluded.prompt_hint, explanation = excluded.explanation,
  input_type = excluded.input_type, difficulty = excluded.difficulty, unit = excluded.unit, sort_order = excluded.sort_order;
delete from public.questions where set_id = '10b6be06-5066-5395-ac1b-d8c27426fc29' and id not in ('d2319079-1205-5f52-8b6d-0b0465cc9f2f', '321e9cb2-2ced-564f-b3db-2a796f229e92', '3e99b33d-0451-5401-9822-01bb1da14328', '5cbea284-08f9-5113-b9b4-4be9b8787a7a', '6a9f279e-e526-5f62-a68a-5c75ee0462af', 'f0de2a7d-9320-5584-848a-7de44bd81c54', '0721f04a-b4b3-5f75-bf21-35ba1491cb16', '19cc4e3f-c6fc-5fe4-b34f-f4929eb8686e', '3fb63409-6274-535a-8cbe-6ebcb2386f92', '5489ef6f-62a9-5232-8d5a-191f09b6bb4a', '0062d3e2-618f-575c-812a-be2330b18b22', '11790a76-5110-54da-8f67-12282bf9d90b', 'a97ffa66-9dde-574d-9563-9f6812d170b4', 'e9408b16-3f97-5ade-a32d-c41bc487f2a5', 'a20fb3a7-094e-5668-9ffe-003fb447bcb7', '23ccf252-4514-54a1-85ba-8fd9e0c75507', '117231ca-11d5-5540-9665-97ec5051f8db', '68ea90a8-4b9b-5028-8eb8-a17c0854683c', 'c3ddd217-26b7-5835-bd78-c49c81bafd24', '3e98f28b-fa05-5809-917b-84b3f6ada92e', '39762c7b-8162-54d1-a083-2b16356fa5cf', '022664c2-c83f-5acb-a3be-bc521947da85', 'f65d36ca-5291-51fd-9de1-26a36c92360f', 'f235de0c-abbb-5953-8b8c-0ae2813a617e', '91aa3c77-3fcb-5060-a31b-1a702a6f5b91', '57c45588-946c-5794-b36c-957f18715bdb', '8894a0a0-160c-5fdd-9a22-3407ba0a2956', 'd441b5df-6f9a-54cf-99d2-7612787d27ca', '2fc0a861-ef3d-50d7-9e1a-eb6ef775bc00', 'be535491-df72-5ced-9c76-fa1622498cdd', '03759ecf-b923-53d1-a53f-15d645c9d9c1', '2c80eab0-cfbd-5583-998f-1c0cf039548f', '10c0d56e-a1dc-5431-8b0d-d3656caf4f1e', '00548293-1195-5267-89cc-3043cc2408a5', 'c882c5d6-78fc-55db-a751-b0eac674cfc7', '0c219ed8-e198-52f8-a8f3-b046ae2b9544', '167805ff-c4b8-5e77-ab21-387e3d280d30', '77ed916b-3f38-50bb-9e8b-24188314a300', '277d601f-4ff6-5af7-a26a-f26b8cc6d0ef', '229370bf-35e7-5320-949e-ee9ca0ba0a86', '1f583769-85ab-57ae-8cf2-e9f951d25db0', '995bfb6f-5595-5b9d-a3d5-7c59502dcb66', '33e9aa3f-b289-557c-b391-8db173dcec92', 'fd43d74e-8eaf-596e-afe4-fa526964eccc', '88a8b75c-34ac-5712-8ec1-5c9d9d155de4', '80a96aee-d35f-5659-a28a-dff4afe07747', '744c0357-d7bf-5fea-9135-bfe156fc2d43', 'be57ff2a-0a66-5213-bd04-7a5d82ebe9e1', '98e11a4d-5b71-540d-a4b3-1e046aa80d75', '3b61e715-3022-50cc-a15e-104f05d23070', '7239f9a7-f29f-5682-9b1e-67b3d5e29035', '70bec1a6-8dc3-5dba-9bfb-ab93a981f8f4', '0d8da646-3320-5f42-a394-77dc54e2adeb', '4f7d4342-235b-50fa-a968-51e36207831b', '705f8d6c-a64e-53ac-9a57-f3774e46e134', 'bbe8337f-24a6-5e72-b56c-2618c21bc6f0', '0818721b-29ae-5d15-ac86-6fb71a8de16f', '71dd1799-7d9d-5845-8858-007927545aee', 'efeb904d-831e-5db5-b2d2-8d8e85003613', '00524656-ea23-5a21-93a7-39f3b3a84262', '13810a52-bc19-559b-9cd9-6f975fbefbf6', '4ce748a6-7cc9-5dd7-900e-7ccd2a526060', 'def7464a-59ff-586b-8795-7786530fb017', '711927ff-b74b-55d0-9cae-9cbdae943989', '00ba952a-d3c6-57c2-90b8-9b38118b74b9', '5aeebf93-19ef-5e2e-9d93-6d291352ba8d', '90e12d06-1e9a-5db0-af83-ce309fec0cae', 'fe8daffb-cbed-5597-855f-b803149f6fa7', '9a07d89f-9ed1-5b1e-af1f-f86d9398f338', 'e3f9147a-71df-54d3-84c3-8c1910a30cb7', 'afb52318-7ff8-50b3-bc58-d20007d1dfe8', 'a75ab09b-2f69-5408-bbd8-5bd1ffea7b44', 'f309bee0-de08-594a-a473-5a0faead833a', 'eb1121b2-b376-5bbf-a01b-5dc5ce7f0cb6', '3963950c-033f-5748-86d1-d076a81f10dd', 'aea013ad-cb29-59b5-bd57-97a848d6ca64', '9595d44a-84e4-5104-a14a-15e00fd2ab7d', 'a0f36bfb-0fb3-5091-b2db-7fc55f1c881e', '10257e31-149c-56dc-a3ca-5b8c4884a551', '794b708d-5fb9-5f5c-b4b7-499070a8edfe', 'fe2d26c1-aef5-5e84-a7d6-957f88bef691', '283eccee-3c4c-5d28-89a2-1fac4a055207', '55a2bd28-e6de-539b-b075-34bfe538f03c', 'accd92ae-be4c-5f56-8655-a9e8fa585258', '3c8f17a4-62ad-53e4-9013-499330def2ed');

-- 情報I 用語（情報デザイン・ネットワーク・データ活用）（29問）
insert into public.question_sets (id, subject, title, description, is_public, is_official_test_pool, created_by)
values ('f706cbea-8ec9-55c3-b7cb-0bf1a232fe7f', 'info', '情報I 用語（情報デザイン・ネットワーク・データ活用）', '情報Iの重要用語。カタカナ語は読みのとおりローマ字で入力します（ー はハイフンキー）。', true, false, null)
on conflict (id) do update set subject = excluded.subject, title = excluded.title, description = excluded.description,
  is_public = excluded.is_public, is_official_test_pool = excluded.is_official_test_pool;
insert into public.questions (id, set_id, display_text, reading_kana, prompt_hint, explanation, input_type, difficulty, unit, sort_order) values
  ('39553fd3-3598-51ed-91ee-783ee509083d', 'f706cbea-8ec9-55c3-b7cb-0bf1a232fe7f', 'アルゴリズム', 'あるごりずむ', '問題を解決するための手順を明確に定めたもの', '順次・分岐・反復の3つの基本構造で表せる。', 'romaji', 2, '情報I > アルゴリズムとプログラミング', 0),
  ('5e6d355b-446f-5b49-b175-eeecd3ab8588', 'f706cbea-8ec9-55c3-b7cb-0bf1a232fe7f', 'プログラミング', 'ぷろぐらみんぐ', 'コンピュータへの指示（プログラム）を作成すること', '情報Iでは Python などで学ぶ。', 'romaji', 2, '情報I > アルゴリズムとプログラミング', 1),
  ('d20b4318-af3f-547d-9ef6-536b27383284', 'f706cbea-8ec9-55c3-b7cb-0bf1a232fe7f', '二進法', 'にしんほう', '0 と 1 の2種類の数字で数を表す方法', '例: 10進数の 5 は 2進数で 101。', 'romaji', 2, '情報I > 情報のデジタル化', 2),
  ('8b228107-6c91-50d5-8bc8-a7589aeadc08', 'f706cbea-8ec9-55c3-b7cb-0bf1a232fe7f', 'ビット', 'びっと', '情報量の最小単位（0 か 1）', 'n ビットで 2ⁿ 通りの情報を表せる。', 'romaji', 1, '情報I > 情報のデジタル化', 3),
  ('e2ac2be1-3741-5b76-87cf-64df374439f5', 'f706cbea-8ec9-55c3-b7cb-0bf1a232fe7f', 'バイト', 'ばいと', '8 ビットをまとめた単位', '1 バイトで 256 通りを表せる。', 'romaji', 1, '情報I > 情報のデジタル化', 4),
  ('d44e5382-25f1-512a-9fa7-00e1e1edaf2b', 'f706cbea-8ec9-55c3-b7cb-0bf1a232fe7f', '文字コード', 'もじこーど', '文字に割り当てた番号の体系', 'ASCII、Shift_JIS、Unicode（UTF-8）など。', 'romaji', 2, '情報I > 情報のデジタル化', 5),
  ('d0fe2a36-dc5a-55a9-afee-efd73f2b654a', 'f706cbea-8ec9-55c3-b7cb-0bf1a232fe7f', '圧縮', 'あっしゅく', 'データの量を小さくすること', '元に戻せる可逆圧縮（ZIP、PNG）と戻せない非可逆圧縮（JPEG、MP3）がある。', 'romaji', 2, '情報I > 情報のデジタル化', 6),
  ('395e4ae7-d0bc-5cb2-bf64-233459d692d0', 'f706cbea-8ec9-55c3-b7cb-0bf1a232fe7f', '解像度', 'かいぞうど', '画像をどれだけ細かい画素で表すか', '解像度が高いほど精細になるが、データ量は大きくなる。', 'romaji', 2, '情報I > 情報のデジタル化', 7),
  ('f8da48da-fa58-5170-901f-bd8fdb60131e', 'f706cbea-8ec9-55c3-b7cb-0bf1a232fe7f', '標本化', 'ひょうほんか', 'アナログ信号を一定の時間間隔で取り出すこと', 'デジタル化は 標本化 → 量子化 → 符号化 の順。', 'romaji', 2, '情報I > 情報のデジタル化', 8),
  ('29506310-c795-595b-98e9-51c3de5e22b9', 'f706cbea-8ec9-55c3-b7cb-0bf1a232fe7f', '量子化', 'りょうしか', '標本化した値を、段階的な数値に置き換えること', '段階数（量子化ビット数）が多いほど元の信号に近づく。', 'romaji', 2, '情報I > 情報のデジタル化', 9),
  ('f41b1022-1b39-50dd-b34d-0715831d3fd1', 'f706cbea-8ec9-55c3-b7cb-0bf1a232fe7f', 'IPアドレス', 'IPあどれす', 'ネットワーク上の機器を識別する番号', 'IPv4 は 32 ビット、IPv6 は 128 ビット。', 'romaji', 2, '情報I > ネットワークと情報セキュリティ', 10),
  ('2f82653b-fbc6-5b99-83b6-e36c2c4dcf44', 'f706cbea-8ec9-55c3-b7cb-0bf1a232fe7f', 'ドメイン名', 'どめいんめい', 'IP アドレスを人にわかりやすい文字列で表したもの', 'DNS がドメイン名と IP アドレスを対応づける。', 'romaji', 2, '情報I > ネットワークと情報セキュリティ', 11),
  ('22344ba4-c260-589c-8070-83f6a5d4ca02', 'f706cbea-8ec9-55c3-b7cb-0bf1a232fe7f', 'プロトコル', 'ぷろとこる', '通信を行うための約束事', 'TCP/IP、HTTP、SMTP など。', 'romaji', 2, '情報I > ネットワークと情報セキュリティ', 12),
  ('2c64e98b-b4e6-5d35-9aaa-e8273ed34a3c', 'f706cbea-8ec9-55c3-b7cb-0bf1a232fe7f', 'パケット', 'ぱけっと', 'データを小さく分割し、宛先などの情報を付けたもの', '回線を効率よく共有できる（パケット交換方式）。', 'romaji', 1, '情報I > ネットワークと情報セキュリティ', 13),
  ('28cf74a5-3c17-552d-a75c-966084719913', 'f706cbea-8ec9-55c3-b7cb-0bf1a232fe7f', '暗号化', 'あんごうか', '第三者に読まれないよう、データを変換すること', '元に戻すことを復号という。', 'romaji', 2, '情報I > ネットワークと情報セキュリティ', 14),
  ('be13f3b3-b476-59d7-89e0-3910c08416c4', 'f706cbea-8ec9-55c3-b7cb-0bf1a232fe7f', '公開鍵暗号方式', 'こうかいかぎあんごうほうしき', '暗号化と復号に異なる鍵（公開鍵・秘密鍵）を使う方式', '鍵の受け渡しの問題を解決できる。デジタル署名にも使われる。', 'romaji', 4, '情報I > ネットワークと情報セキュリティ', 15),
  ('00b91144-c0cb-521a-ba27-bb7c33ee93b3', 'f706cbea-8ec9-55c3-b7cb-0bf1a232fe7f', 'ファイアウォール', 'ふぁいあうぉーる', '外部からの不正な通信を遮断するしくみ', '「防火壁」の意味。', 'romaji', 2, '情報I > ネットワークと情報セキュリティ', 16),
  ('6d735e72-88a8-5725-8099-3c3525c75050', 'f706cbea-8ec9-55c3-b7cb-0bf1a232fe7f', '情報セキュリティ', 'じょうほうせきゅりてぃ', '機密性・完全性・可用性を確保すること', '3要素の頭文字をとって CIA ともいう。', 'romaji', 3, '情報I > ネットワークと情報セキュリティ', 17),
  ('373c7922-0b19-5c55-8e4c-b5d953261a37', 'f706cbea-8ec9-55c3-b7cb-0bf1a232fe7f', '個人情報', 'こじんじょうほう', '特定の個人を識別できる情報', '個人情報保護法で取り扱いが定められている。', 'romaji', 2, '情報I > 情報社会と法', 18),
  ('123db3d1-a685-5749-a848-8ae853b4d82d', 'f706cbea-8ec9-55c3-b7cb-0bf1a232fe7f', '著作権', 'ちょさくけん', '著作物を創作した人がもつ権利', '創作した時点で自動的に発生する（無方式主義）。', 'romaji', 2, '情報I > 情報社会と法', 19),
  ('5acaf5ae-d489-5815-a6e3-d14e1705a1db', 'f706cbea-8ec9-55c3-b7cb-0bf1a232fe7f', 'データベース', 'でーたべーす', '大量のデータを整理し、検索・更新しやすくしたもの', '表形式で管理するものをリレーショナルデータベースという。', 'romaji', 2, '情報I > データの活用', 20),
  ('b903aa44-9aac-5f26-bcad-86401bfdf9e0', 'f706cbea-8ec9-55c3-b7cb-0bf1a232fe7f', '主キー', 'しゅきー', '表の中で各行を一意に識別する項目', '例: 学籍番号。同じ値が重複してはならない。', 'romaji', 1, '情報I > データの活用', 21),
  ('66f70072-c552-5ca3-80d4-765794e68eb7', 'f706cbea-8ec9-55c3-b7cb-0bf1a232fe7f', '平均値', 'へいきんち', 'データの値の合計をデータの個数で割った値', '外れ値の影響を受けやすい。', 'romaji', 2, '情報I > データの活用', 22),
  ('25076f9b-1770-572c-8145-23715c6546f0', 'f706cbea-8ec9-55c3-b7cb-0bf1a232fe7f', '中央値', 'ちゅうおうち', 'データを大きさの順に並べたときの真ん中の値', 'メジアン。外れ値の影響を受けにくい。', 'romaji', 2, '情報I > データの活用', 23),
  ('df900be7-ff8d-5d14-9b7a-5ceb69188233', 'f706cbea-8ec9-55c3-b7cb-0bf1a232fe7f', '相関係数', 'そうかんけいすう', '2つの量の直線的な関係の強さを −1 から 1 で表す値', '相関があっても因果関係があるとは限らない。', 'romaji', 2, '情報I > データの活用', 24),
  ('d9945f38-1152-5ec9-8582-0356bd12c0e3', 'f706cbea-8ec9-55c3-b7cb-0bf1a232fe7f', '散布図', 'さんぷず', '2つの量を縦軸と横軸にとって点で表したグラフ', '相関の有無を視覚的に確かめられる。', 'romaji', 1, '情報I > データの活用', 25),
  ('297cba60-98ce-58f7-8c45-d3b3bb91c3e0', 'f706cbea-8ec9-55c3-b7cb-0bf1a232fe7f', 'モデル化', 'もでるか', '対象の本質的な特徴を取り出して単純化すること', 'モデルを使って試すことをシミュレーションという。', 'romaji', 1, '情報I > モデル化とシミュレーション', 26),
  ('a98655bb-65f9-5517-a22f-704020aac09b', 'f706cbea-8ec9-55c3-b7cb-0bf1a232fe7f', 'シミュレーション', 'しみゅれーしょん', 'モデルを使って現象を模擬的に再現すること', '乱数を使うモンテカルロ法などがある。', 'romaji', 2, '情報I > モデル化とシミュレーション', 27),
  ('aa27bf41-bb82-567f-908d-57904da1e705', 'f706cbea-8ec9-55c3-b7cb-0bf1a232fe7f', 'ユーザインタフェース', 'ゆーざいんたふぇーす', '人と機器・ソフトウェアとの接点', 'UI。使いやすさをユーザビリティという。', 'romaji', 3, '情報I > 情報デザイン', 28)
on conflict (id) do update set set_id = excluded.set_id, display_text = excluded.display_text,
  reading_kana = excluded.reading_kana, prompt_hint = excluded.prompt_hint, explanation = excluded.explanation,
  input_type = excluded.input_type, difficulty = excluded.difficulty, unit = excluded.unit, sort_order = excluded.sort_order;
delete from public.questions where set_id = 'f706cbea-8ec9-55c3-b7cb-0bf1a232fe7f' and id not in ('39553fd3-3598-51ed-91ee-783ee509083d', '5e6d355b-446f-5b49-b175-eeecd3ab8588', 'd20b4318-af3f-547d-9ef6-536b27383284', '8b228107-6c91-50d5-8bc8-a7589aeadc08', 'e2ac2be1-3741-5b76-87cf-64df374439f5', 'd44e5382-25f1-512a-9fa7-00e1e1edaf2b', 'd0fe2a36-dc5a-55a9-afee-efd73f2b654a', '395e4ae7-d0bc-5cb2-bf64-233459d692d0', 'f8da48da-fa58-5170-901f-bd8fdb60131e', '29506310-c795-595b-98e9-51c3de5e22b9', 'f41b1022-1b39-50dd-b34d-0715831d3fd1', '2f82653b-fbc6-5b99-83b6-e36c2c4dcf44', '22344ba4-c260-589c-8070-83f6a5d4ca02', '2c64e98b-b4e6-5d35-9aaa-e8273ed34a3c', '28cf74a5-3c17-552d-a75c-966084719913', 'be13f3b3-b476-59d7-89e0-3910c08416c4', '00b91144-c0cb-521a-ba27-bb7c33ee93b3', '6d735e72-88a8-5725-8099-3c3525c75050', '373c7922-0b19-5c55-8e4c-b5d953261a37', '123db3d1-a685-5749-a848-8ae853b4d82d', '5acaf5ae-d489-5815-a6e3-d14e1705a1db', 'b903aa44-9aac-5f26-bcad-86401bfdf9e0', '66f70072-c552-5ca3-80d4-765794e68eb7', '25076f9b-1770-572c-8145-23715c6546f0', 'df900be7-ff8d-5d14-9b7a-5ceb69188233', 'd9945f38-1152-5ec9-8582-0356bd12c0e3', '297cba60-98ce-58f7-8c45-d3b3bb91c3e0', 'a98655bb-65f9-5517-a22f-704020aac09b', 'aa27bf41-bb82-567f-908d-57904da1e705');

-- 評論語彙（22問）
insert into public.question_sets (id, subject, title, description, is_public, is_official_test_pool, created_by)
values ('d7a8107f-45aa-5de5-a0dd-7fd65550e1b0', 'japanese', '評論語彙', '評論文の読解に欠かせない抽象語。漢字の読みと意味を指で覚えます。', true, false, null)
on conflict (id) do update set subject = excluded.subject, title = excluded.title, description = excluded.description,
  is_public = excluded.is_public, is_official_test_pool = excluded.is_official_test_pool;
insert into public.questions (id, set_id, display_text, reading_kana, prompt_hint, explanation, input_type, difficulty, unit, sort_order) values
  ('5b5a1050-4eb4-51f0-8bb9-a348e20a9acb', 'd7a8107f-45aa-5de5-a0dd-7fd65550e1b0', '概念', 'がいねん', '物事の本質をとらえた、一般的な意味内容', '個々の事物から共通する性質を取り出してまとめた考え。', 'romaji', 1, '現代の国語 > 評論語彙', 0),
  ('eee51dc1-1053-5587-82a5-7cb936dbd2e9', 'd7a8107f-45aa-5de5-a0dd-7fd65550e1b0', '抽象', 'ちゅうしょう', '個々の事物から共通の性質を抜き出してとらえること', '対義語は「具体」。', 'romaji', 2, '現代の国語 > 評論語彙', 1),
  ('91ff2fb9-dd78-5aad-90fd-88089a2a6cf4', 'd7a8107f-45aa-5de5-a0dd-7fd65550e1b0', '具体', 'ぐたい', '実際の形や内容を備えていること', '対義語は「抽象」。', 'romaji', 1, '現代の国語 > 評論語彙', 2),
  ('79a1f3bb-15f5-5da3-a5bc-c5ffc4e718d8', 'd7a8107f-45aa-5de5-a0dd-7fd65550e1b0', '普遍', 'ふへん', 'すべてのものに共通して当てはまること', '対義語は「特殊」。', 'romaji', 1, '現代の国語 > 評論語彙', 3),
  ('6a616628-6774-5f51-9248-cb6174dde729', 'd7a8107f-45aa-5de5-a0dd-7fd65550e1b0', '相対', 'そうたい', '他との関係・比較の上で成り立つこと', '対義語は「絶対」。', 'romaji', 1, '現代の国語 > 評論語彙', 4),
  ('9767dce6-a806-57de-8023-27206f5ee94f', 'd7a8107f-45aa-5de5-a0dd-7fd65550e1b0', '主観', 'しゅかん', '自分ひとりの見方・考え方', '対義語は「客観」。', 'romaji', 1, '現代の国語 > 評論語彙', 5),
  ('475949c0-364b-5f5f-b2d3-46c5a17a2b4e', 'd7a8107f-45aa-5de5-a0dd-7fd65550e1b0', '客観', 'きゃっかん', '誰が見てもそうだと認められる見方', '対義語は「主観」。', 'romaji', 2, '現代の国語 > 評論語彙', 6),
  ('f6ff04a6-262b-51f9-8811-92607fa77947', 'd7a8107f-45aa-5de5-a0dd-7fd65550e1b0', '矛盾', 'むじゅん', '二つの事柄のつじつまが合わないこと', '『韓非子』の「矛と盾」の故事から。', 'romaji', 1, '現代の国語 > 評論語彙', 7),
  ('ea4e255f-bf00-511d-bf6c-ade86066ccf2', 'd7a8107f-45aa-5de5-a0dd-7fd65550e1b0', '逆説', 'ぎゃくせつ', '一見真理に反するようで、実は真理を含む説', 'パラドックス。例「急がば回れ」。', 'romaji', 2, '現代の国語 > 評論語彙', 8),
  ('59a6ecb2-5c62-5eec-8d23-e879560c1827', 'd7a8107f-45aa-5de5-a0dd-7fd65550e1b0', '象徴', 'しょうちょう', '抽象的なものを具体的なもので表すこと', 'シンボル。例「鳩は平和の象徴」。', 'romaji', 2, '現代の国語 > 評論語彙', 9),
  ('c1376161-0cbd-548e-a0a9-0266e059fc19', 'd7a8107f-45aa-5de5-a0dd-7fd65550e1b0', '恣意的', 'しいてき', '勝手気ままで、必然性がないさま', '言語学では、記号と意味の結びつきに必然性がないことを「恣意性」という。', 'romaji', 1, '現代の国語 > 評論語彙', 10),
  ('9cf18967-5ebb-5981-b64d-e30f77442c4c', 'd7a8107f-45aa-5de5-a0dd-7fd65550e1b0', '合理', 'ごうり', '道理や論理にかなっていること', '「合理的」「合理主義」の形で多く使われる。', 'romaji', 1, '現代の国語 > 評論語彙', 11),
  ('7df0f1b0-a9e1-5891-83c4-9d4ce7aec2dc', 'd7a8107f-45aa-5de5-a0dd-7fd65550e1b0', '形而上', 'けいじじょう', '形を超えた、抽象的・精神的なもの', '対義語は「形而下」。', 'romaji', 2, '現代の国語 > 評論語彙', 12),
  ('4014d470-ff18-5a67-b349-b4b47abf8e6b', 'd7a8107f-45aa-5de5-a0dd-7fd65550e1b0', '敷衍', 'ふえん', '意味をおし広げて、詳しく説明すること', '「前述の主張を敷衍すると〜」のように用いる。', 'romaji', 1, '現代の国語 > 評論語彙', 13),
  ('87a2fe69-f7de-5d6d-becf-700e576cdb70', 'd7a8107f-45aa-5de5-a0dd-7fd65550e1b0', '止揚', 'しよう', '対立するものを、より高い次元で統一すること', 'ヘーゲル哲学の用語（アウフヘーベン）。', 'romaji', 1, '現代の国語 > 評論語彙', 14),
  ('fec9a9ed-71fe-5d61-a658-76f871336eb0', 'd7a8107f-45aa-5de5-a0dd-7fd65550e1b0', '還元', 'かんげん', '物事を元の状態や単純な要素に戻すこと', '「利益を社会に還元する」のようにも使う。', 'romaji', 1, '現代の国語 > 評論語彙', 15),
  ('795b62c5-03f8-5e7b-9c4c-e6d53b3c9ac8', 'd7a8107f-45aa-5de5-a0dd-7fd65550e1b0', '自明', 'じめい', '証明するまでもなく明らかなこと', '評論では「自明とされてきた前提を疑う」という論じ方が多い。', 'romaji', 1, '現代の国語 > 評論語彙', 16),
  ('33fcb698-76a1-5d95-b121-9a5ce026f20d', 'd7a8107f-45aa-5de5-a0dd-7fd65550e1b0', '両義性', 'りょうぎせい', '一つの事柄が二つの意味をあわせ持つこと', 'アンビバレンス（相反する感情の共存）と関連して論じられる。', 'romaji', 2, '現代の国語 > 評論語彙', 17),
  ('e2755194-303a-5c08-910f-373fc5d4ed58', 'd7a8107f-45aa-5de5-a0dd-7fd65550e1b0', '近代', 'きんだい', '日本では明治維新以降の時代', '評論では、合理主義や個人主義を特徴とする時代として論じられる。', 'romaji', 1, '現代の国語 > 評論語彙', 18),
  ('11e7f465-c0f8-5907-8a1c-fe8c2f0f7cc9', 'd7a8107f-45aa-5de5-a0dd-7fd65550e1b0', '共同体', 'きょうどうたい', '血縁や地縁で結びついた人々の集まり', 'コミュニティ。近代化による共同体の解体がよく論じられる。', 'romaji', 2, '現代の国語 > 評論語彙', 19),
  ('191c367d-4a1f-56ff-bfe3-30a8a41ed89d', 'd7a8107f-45aa-5de5-a0dd-7fd65550e1b0', '疎外', 'そがい', '人間が本来の姿から離れ、よそよそしくなること', 'マルクスの「労働の疎外」が有名。', 'romaji', 1, '現代の国語 > 評論語彙', 20),
  ('0bd95609-8e2b-5be5-bd57-9d545115f614', 'd7a8107f-45aa-5de5-a0dd-7fd65550e1b0', '言説', 'げんせつ', 'ある時代・社会で語られる、ものの言い方や考え方', 'ディスクール。', 'romaji', 1, '現代の国語 > 評論語彙', 21)
on conflict (id) do update set set_id = excluded.set_id, display_text = excluded.display_text,
  reading_kana = excluded.reading_kana, prompt_hint = excluded.prompt_hint, explanation = excluded.explanation,
  input_type = excluded.input_type, difficulty = excluded.difficulty, unit = excluded.unit, sort_order = excluded.sort_order;
delete from public.questions where set_id = 'd7a8107f-45aa-5de5-a0dd-7fd65550e1b0' and id not in ('5b5a1050-4eb4-51f0-8bb9-a348e20a9acb', 'eee51dc1-1053-5587-82a5-7cb936dbd2e9', '91ff2fb9-dd78-5aad-90fd-88089a2a6cf4', '79a1f3bb-15f5-5da3-a5bc-c5ffc4e718d8', '6a616628-6774-5f51-9248-cb6174dde729', '9767dce6-a806-57de-8023-27206f5ee94f', '475949c0-364b-5f5f-b2d3-46c5a17a2b4e', 'f6ff04a6-262b-51f9-8811-92607fa77947', 'ea4e255f-bf00-511d-bf6c-ade86066ccf2', '59a6ecb2-5c62-5eec-8d23-e879560c1827', 'c1376161-0cbd-548e-a0a9-0266e059fc19', '9cf18967-5ebb-5981-b64d-e30f77442c4c', '7df0f1b0-a9e1-5891-83c4-9d4ce7aec2dc', '4014d470-ff18-5a67-b349-b4b47abf8e6b', '87a2fe69-f7de-5d6d-becf-700e576cdb70', 'fec9a9ed-71fe-5d61-a658-76f871336eb0', '795b62c5-03f8-5e7b-9c4c-e6d53b3c9ac8', '33fcb698-76a1-5d95-b121-9a5ce026f20d', 'e2755194-303a-5c08-910f-373fc5d4ed58', '11e7f465-c0f8-5907-8a1c-fe8c2f0f7cc9', '191c367d-4a1f-56ff-bfe3-30a8a41ed89d', '0bd95609-8e2b-5be5-bd57-9d545115f614');

-- 古文単語 基本（24問）
insert into public.question_sets (id, subject, title, description, is_public, is_official_test_pool, created_by)
values ('0c3cbb49-dbfc-5855-aff4-c4559abfe12e', 'japanese', '古文単語 基本', '入試頻出の古文単語。表示は歴史的仮名遣いのまま入力します（例: けふ → kefu）。解説に現代仮名遣いの読みと意味を載せています。', true, false, null)
on conflict (id) do update set subject = excluded.subject, title = excluded.title, description = excluded.description,
  is_public = excluded.is_public, is_official_test_pool = excluded.is_official_test_pool;
insert into public.questions (id, set_id, display_text, reading_kana, prompt_hint, explanation, input_type, difficulty, unit, sort_order) values
  ('bb00ccd1-5982-5ef2-b953-ac01a508de3f', '0c3cbb49-dbfc-5855-aff4-c4559abfe12e', 'をかし', 'をかし', '趣がある・興味深い・かわいらしい', '【現代仮名遣い】おかし。知的な興味を感じさせる明るい趣を表す。『枕草子』の美意識を代表する語。', 'romaji', 1, '言語文化 > 古文単語', 0),
  ('5fba075f-3c37-5f7d-8b9a-abefa378aa9b', '0c3cbb49-dbfc-5855-aff4-c4559abfe12e', 'あはれ', 'あはれ', 'しみじみとした趣・感動', '【現代仮名遣い】あわれ。心が深く動かされるさまを広く表す。『源氏物語』に多い。', 'romaji', 1, '言語文化 > 古文単語', 1),
  ('0ccea7de-9dfd-59b5-abe5-2e98566e988c', '0c3cbb49-dbfc-5855-aff4-c4559abfe12e', 'いと', 'いと', '非常に・たいそう', '【現代仮名遣い】いと。下に打消を伴うと「それほど（〜ない）」の意になる。', 'romaji', 1, '言語文化 > 古文単語', 2),
  ('72c60b25-5dad-5c8a-a4cf-dd8fa4d8ce58', '0c3cbb49-dbfc-5855-aff4-c4559abfe12e', 'けふ（今日）', 'けふ', 'きょう', '【現代仮名遣い】きょう。「ふ」は語中・語尾のハ行なので「う」と読む。', 'romaji', 1, '言語文化 > 古文単語', 3),
  ('25eb36ab-f2ea-59aa-a747-9bb375269d6f', '0c3cbb49-dbfc-5855-aff4-c4559abfe12e', 'てふ（蝶）', 'てふ', 'ちょう（昆虫）', '【現代仮名遣い】ちょう。「てふ」→「てう」→「ちょう」と音が変化した。', 'romaji', 1, '言語文化 > 古文単語', 4),
  ('840d84ca-8806-5092-8157-c8eac98bd8ea', '0c3cbb49-dbfc-5855-aff4-c4559abfe12e', 'あやし', 'あやし', '不思議だ・身分が低い・粗末だ', '【現代仮名遣い】あやし。「怪し」「奇し」と「賤し」の二つの意味系統がある。', 'romaji', 1, '言語文化 > 古文単語', 5),
  ('cb177062-9bb0-583a-8fbd-d06676af557f', '0c3cbb49-dbfc-5855-aff4-c4559abfe12e', 'うつくし', 'うつくし', 'かわいらしい・愛らしい', '【現代仮名遣い】うつくし。現代語の「美しい」とは意味が異なる点に注意。', 'romaji', 1, '言語文化 > 古文単語', 6),
  ('38ce467a-3424-5372-9f2f-3d0603463929', '0c3cbb49-dbfc-5855-aff4-c4559abfe12e', 'ありがたし', 'ありがたし', 'めったにない・めずらしい', '【現代仮名遣い】ありがたし。「有り難し」＝存在することが難しい、が原義。', 'romaji', 2, '言語文化 > 古文単語', 7),
  ('4811fb33-d1e3-5a77-9aba-58fca498d18b', '0c3cbb49-dbfc-5855-aff4-c4559abfe12e', 'いみじ', 'いみじ', '程度がはなはだしい（よくも悪くも）', '【現代仮名遣い】いみじ。文脈で「すばらしい」「ひどい」のどちらかに訳し分ける。', 'romaji', 1, '言語文化 > 古文単語', 8),
  ('ef96ae2a-b022-5bce-87cf-47076e845d64', '0c3cbb49-dbfc-5855-aff4-c4559abfe12e', 'ゆかし', 'ゆかし', '見たい・聞きたい・知りたい', '【現代仮名遣い】ゆかし。動詞「行く」から。心がそちらへ行きたくなる気持ち。', 'romaji', 1, '言語文化 > 古文単語', 9),
  ('05f8ef85-0519-56e9-b6ba-22d64db88fa3', '0c3cbb49-dbfc-5855-aff4-c4559abfe12e', 'めでたし', 'めでたし', 'すばらしい・立派だ', '【現代仮名遣い】めでたし。「愛で甚し」が語源とされる。', 'romaji', 1, '言語文化 > 古文単語', 10),
  ('9033fd3d-8857-5328-b978-d8fe6a56a1e5', '0c3cbb49-dbfc-5855-aff4-c4559abfe12e', 'つれづれなり', 'つれづれなり', 'することがなく退屈だ', '【現代仮名遣い】つれづれなり。『徒然草』の冒頭「つれづれなるままに」で有名。', 'romaji', 2, '言語文化 > 古文単語', 11),
  ('2ad64acc-427c-57fb-b556-1b5b238c5f14', '0c3cbb49-dbfc-5855-aff4-c4559abfe12e', 'ののしる', 'ののしる', '大声で騒ぐ・評判になる', '【現代仮名遣い】ののしる。現代語の「悪口を言う」の意味ではないことが多い。', 'romaji', 1, '言語文化 > 古文単語', 12),
  ('4bac2d16-ee8e-56f5-bf86-0e219da23e3e', '0c3cbb49-dbfc-5855-aff4-c4559abfe12e', 'あさまし', 'あさまし', '驚きあきれる・意外だ', '【現代仮名遣い】あさまし。よい意味にも悪い意味にも使う。', 'romaji', 1, '言語文化 > 古文単語', 13),
  ('3623942d-001a-5d15-a2da-308368db040b', '0c3cbb49-dbfc-5855-aff4-c4559abfe12e', 'おどろく', 'おどろく', 'はっと気づく・目を覚ます', '【現代仮名遣い】おどろく。「びっくりする」以外の意味で出題されやすい。', 'romaji', 1, '言語文化 > 古文単語', 14),
  ('2d4dd5dd-bdc3-5714-8acc-b17991a5f3e5', '0c3cbb49-dbfc-5855-aff4-c4559abfe12e', 'かなし（愛し）', 'かなし', 'いとしい・かわいい', '【現代仮名遣い】かなし。「悲し」と同じ語形で、心が強く動くさまを表す。', 'romaji', 1, '言語文化 > 古文単語', 15),
  ('7d137bea-b664-5352-9835-616e89eb7c5a', '0c3cbb49-dbfc-5855-aff4-c4559abfe12e', 'ゐる（居る）', 'ゐる', '座る・とどまる', '【現代仮名遣い】いる。「ゐ」は wyi で入力する。', 'romaji', 1, '言語文化 > 古文単語', 16),
  ('1d742b2b-9d6c-5857-85b8-d0e2848f5643', '0c3cbb49-dbfc-5855-aff4-c4559abfe12e', 'こゑ（声）', 'こゑ', 'こえ', '【現代仮名遣い】こえ。「ゑ」は wye で入力する。', 'romaji', 1, '言語文化 > 古文単語', 17),
  ('6f1ae473-75cb-5632-b30d-0d9d129a68a6', '0c3cbb49-dbfc-5855-aff4-c4559abfe12e', 'なほ', 'なほ', 'やはり・さらに', '【現代仮名遣い】なお。語中のハ行は「わいうえお」と読む。', 'romaji', 1, '言語文化 > 古文単語', 18),
  ('a10b60ba-1312-5ddb-8617-6c60e3001bb5', '0c3cbb49-dbfc-5855-aff4-c4559abfe12e', 'やうやう', 'やうやう', 'だんだん・しだいに', '【現代仮名遣い】ようよう。『枕草子』「やうやう白くなりゆく山ぎは」。', 'romaji', 1, '言語文化 > 古文単語', 19),
  ('ae040794-3da5-5b66-9a3a-1cf28c430286', '0c3cbb49-dbfc-5855-aff4-c4559abfe12e', 'いふ（言ふ）', 'いふ', '言う', '【現代仮名遣い】いう。ハ行四段活用の動詞。', 'romaji', 1, '言語文化 > 古文単語', 20),
  ('fccecce3-e5eb-5226-9b3e-4aa5a957c172', '0c3cbb49-dbfc-5855-aff4-c4559abfe12e', 'をとこ（男）', 'をとこ', 'おとこ', '【現代仮名遣い】おとこ。「を」は wo で入力する。', 'romaji', 1, '言語文化 > 古文単語', 21),
  ('89be135b-fa88-55eb-97c8-f4d8259ae803', '0c3cbb49-dbfc-5855-aff4-c4559abfe12e', 'ゆゑ（故）', 'ゆゑ', '理由・わけ', '【現代仮名遣い】ゆえ。「〜ゆゑに」で「〜なので」。', 'romaji', 1, '言語文化 > 古文単語', 22),
  ('417dadd4-3e4f-5333-b71f-a05dff4b0818', '0c3cbb49-dbfc-5855-aff4-c4559abfe12e', 'まうす（申す）', 'まうす', '申し上げる（「言ふ」の謙譲語）', '【現代仮名遣い】もうす。「まう」は「もう」と読む。', 'romaji', 1, '言語文化 > 古文単語', 23)
on conflict (id) do update set set_id = excluded.set_id, display_text = excluded.display_text,
  reading_kana = excluded.reading_kana, prompt_hint = excluded.prompt_hint, explanation = excluded.explanation,
  input_type = excluded.input_type, difficulty = excluded.difficulty, unit = excluded.unit, sort_order = excluded.sort_order;
delete from public.questions where set_id = '0c3cbb49-dbfc-5855-aff4-c4559abfe12e' and id not in ('bb00ccd1-5982-5ef2-b953-ac01a508de3f', '5fba075f-3c37-5f7d-8b9a-abefa378aa9b', '0ccea7de-9dfd-59b5-abe5-2e98566e988c', '72c60b25-5dad-5c8a-a4cf-dd8fa4d8ce58', '25eb36ab-f2ea-59aa-a747-9bb375269d6f', '840d84ca-8806-5092-8157-c8eac98bd8ea', 'cb177062-9bb0-583a-8fbd-d06676af557f', '38ce467a-3424-5372-9f2f-3d0603463929', '4811fb33-d1e3-5a77-9aba-58fca498d18b', 'ef96ae2a-b022-5bce-87cf-47076e845d64', '05f8ef85-0519-56e9-b6ba-22d64db88fa3', '9033fd3d-8857-5328-b978-d8fe6a56a1e5', '2ad64acc-427c-57fb-b556-1b5b238c5f14', '4bac2d16-ee8e-56f5-bf86-0e219da23e3e', '3623942d-001a-5d15-a2da-308368db040b', '2d4dd5dd-bdc3-5714-8acc-b17991a5f3e5', '7d137bea-b664-5352-9835-616e89eb7c5a', '1d742b2b-9d6c-5857-85b8-d0e2848f5643', '6f1ae473-75cb-5632-b30d-0d9d129a68a6', 'a10b60ba-1312-5ddb-8617-6c60e3001bb5', 'ae040794-3da5-5b66-9a3a-1cf28c430286', 'fccecce3-e5eb-5226-9b3e-4aa5a957c172', '89be135b-fa88-55eb-97c8-f4d8259ae803', '417dadd4-3e4f-5333-b71f-a05dff4b0818');

-- 数学 用語 2（数学I・A の基本）（31問）
insert into public.question_sets (id, subject, title, description, is_public, is_official_test_pool, created_by)
values ('0afc1268-f084-534b-a3a4-40e54ee6ba16', 'math', '数学 用語 2（数学I・A の基本）', '数学I・Aの単元ごとの基本用語。定義を読んで用語を思い出します。', true, false, null)
on conflict (id) do update set subject = excluded.subject, title = excluded.title, description = excluded.description,
  is_public = excluded.is_public, is_official_test_pool = excluded.is_official_test_pool;
insert into public.questions (id, set_id, display_text, reading_kana, prompt_hint, explanation, input_type, difficulty, unit, sort_order) values
  ('a46f3e17-59c8-5980-a162-ffe4ea4c2f7c', '0afc1268-f084-534b-a3a4-40e54ee6ba16', '展開', 'てんかい', '単項式や多項式の積を計算して、1つの多項式の形にすること', '因数分解はこの逆の変形。', 'romaji', 1, '数学I > 数と式', 0),
  ('7cb987a1-bf7a-56c2-b424-1a507efd465b', '0afc1268-f084-534b-a3a4-40e54ee6ba16', '有理数', 'ゆうりすう', '整数 m と 0 でない整数 n を使って m/n の形で表せる数', '有限小数と循環小数は、この数に含まれる。', 'romaji', 2, '数学I > 数と式', 1),
  ('886a3620-4cc2-56a1-85c1-08d6b986d611', '0afc1268-f084-534b-a3a4-40e54ee6ba16', '無理数', 'むりすう', '分数の形で表すことのできない実数', '√2 や円周率 π など。小数で表すと循環しない無限小数になる。', 'romaji', 1, '数学I > 数と式', 2),
  ('9bdfbbca-321f-502f-8e0b-10eb2c3ddbd0', '0afc1268-f084-534b-a3a4-40e54ee6ba16', '実数', 'じっすう', '有理数と無理数を合わせた数', '数直線上の点と1対1に対応する。', 'romaji', 1, '数学I > 数と式', 3),
  ('7f8aef06-8c45-56dd-a276-74df04476059', '0afc1268-f084-534b-a3a4-40e54ee6ba16', '有理化', 'ゆうりか', '分母に根号を含まない形に変形すること', '分母と分子に同じ数を掛けて変形する。', 'romaji', 1, '数学I > 数と式', 4),
  ('ab5e487a-f951-5a70-b1eb-42fad8869a94', '0afc1268-f084-534b-a3a4-40e54ee6ba16', '一次不等式', 'いちじふとうしき', '移項して整理すると ax + b > 0 などの形になる不等式', '両辺に負の数を掛けたり割ったりすると、不等号の向きが変わる。', 'romaji', 2, '数学I > 数と式', 5),
  ('66dc5abf-582f-5981-896f-c43082ba74da', '0afc1268-f084-534b-a3a4-40e54ee6ba16', '集合', 'しゅうごう', '範囲がはっきりしたものの集まり', '集合をつくる1つ1つのものを要素という。', 'romaji', 2, '数学I > 集合と命題', 6),
  ('e75606b8-4578-59f2-bd87-20d4b8e47c7b', '0afc1268-f084-534b-a3a4-40e54ee6ba16', '共通部分', 'きょうつうぶぶん', '2つの集合 A、B のどちらにも属する要素全体の集合', 'A∩B と書く。', 'romaji', 2, '数学I > 集合と命題', 7),
  ('f0c3a1f7-8fc9-5392-9297-c5c5a2452be6', '0afc1268-f084-534b-a3a4-40e54ee6ba16', '和集合', 'わしゅうごう', '2つの集合 A、B の少なくとも一方に属する要素全体の集合', 'A∪B と書く。', 'romaji', 2, '数学I > 集合と命題', 8),
  ('caf9e5b5-cf3c-58c2-9031-b091b1ee5713', '0afc1268-f084-534b-a3a4-40e54ee6ba16', '背理法', 'はいりほう', '結論が成り立たないと仮定して矛盾を導き、結論が正しいことを示す証明法', '√2 が無理数であることの証明に使われる。', 'romaji', 2, '数学I > 集合と命題', 9),
  ('6ac1ab1e-50be-5da3-a38d-f534762850f8', '0afc1268-f084-534b-a3a4-40e54ee6ba16', '逆', 'ぎゃく', '命題「p ならば q」に対する「q ならば p」', 'もとの命題が真でも、これが真とは限らない。', 'romaji', 1, '数学I > 集合と命題', 10),
  ('a796f2f7-fb17-58d5-9fdb-ee90ddf92e8b', '0afc1268-f084-534b-a3a4-40e54ee6ba16', '裏', 'うら', '命題「p ならば q」に対する「p でないならば q でない」', '対偶は「q でないならば p でない」。', 'romaji', 1, '数学I > 集合と命題', 11),
  ('e7090dce-6969-59ee-83ac-99feefc21de5', '0afc1268-f084-534b-a3a4-40e54ee6ba16', '放物線', 'ほうぶつせん', '二次関数のグラフの形', 'y = ax² + bx + c で a > 0 なら下に凸、a < 0 なら上に凸。', 'romaji', 2, '数学I > 二次関数', 12),
  ('831830b5-01f5-52d8-8af4-00b47bbffd21', '0afc1268-f084-534b-a3a4-40e54ee6ba16', '頂点', 'ちょうてん', '放物線とその軸との交点', 'y = a(x − p)² + q のグラフでは (p, q)。', 'romaji', 2, '数学I > 二次関数', 13),
  ('df290410-806f-5029-b2ba-9a0773cd5712', '0afc1268-f084-534b-a3a4-40e54ee6ba16', '平方完成', 'へいほうかんせい', '二次式を a(x − p)² + q の形に変形すること', 'グラフの頂点や、最大値・最小値を求めるのに使う。', 'romaji', 2, '数学I > 二次関数', 14),
  ('5c05c71e-0f45-56a4-b30b-7b4e16ca35ab', '0afc1268-f084-534b-a3a4-40e54ee6ba16', '正弦', 'せいげん', '直角三角形で、斜辺に対する対辺の比', 'sin で表す。', 'romaji', 1, '数学I > 図形と計量', 15),
  ('b6e0caa1-3b33-5aec-8f19-0e6ed6a3e1d8', '0afc1268-f084-534b-a3a4-40e54ee6ba16', '余弦', 'よげん', '直角三角形で、斜辺に対する底辺（隣辺）の比', 'cos で表す。', 'romaji', 1, '数学I > 図形と計量', 16),
  ('b7f79326-c185-504f-a3bb-7bd9d6345378', '0afc1268-f084-534b-a3a4-40e54ee6ba16', '正接', 'せいせつ', '直角三角形で、底辺（隣辺）に対する対辺の比', 'tan で表す。tan θ = sin θ / cos θ。', 'romaji', 1, '数学I > 図形と計量', 17),
  ('c1633dfe-86a0-5a20-a9fc-d0e8333bfd7a', '0afc1268-f084-534b-a3a4-40e54ee6ba16', '範囲', 'はんい', 'データの最大値と最小値の差', 'レンジともいう。', 'romaji', 1, '数学I > データの分析', 18),
  ('44d88f43-e211-5eb8-a8b6-5575ef8a4e44', '0afc1268-f084-534b-a3a4-40e54ee6ba16', '四分位範囲', 'しぶんいはんい', '第3四分位数から第1四分位数を引いた値', '範囲と比べて、外れ値の影響を受けにくい。', 'romaji', 2, '数学I > データの分析', 19),
  ('c655f13a-9a4a-5040-b164-be1eb95c56ae', '0afc1268-f084-534b-a3a4-40e54ee6ba16', '共分散', 'きょうぶんさん', '2つの変量の偏差の積の平均値', '正なら正の相関、負なら負の相関の傾向がある。', 'romaji', 2, '数学I > データの分析', 20),
  ('ed42ad89-02a1-5ec0-9194-afc484a2877b', '0afc1268-f084-534b-a3a4-40e54ee6ba16', '階乗', 'かいじょう', '1 から n までのすべての自然数の積', 'n! と書く。0! = 1 と定める。', 'romaji', 2, '数学A > 場合の数と確率', 21),
  ('b697a57d-724c-572f-a064-32062709f66d', '0afc1268-f084-534b-a3a4-40e54ee6ba16', '余事象', 'よじしょう', 'ある事象 A に対して、A が起こらないという事象', '「少なくとも1つ」の確率は、これを使うと求めやすい。', 'romaji', 2, '数学A > 場合の数と確率', 22),
  ('6983e3f2-4364-5d0d-b16d-66225c79fcfc', '0afc1268-f084-534b-a3a4-40e54ee6ba16', '排反', 'はいはん', '2つの事象が同時には起こらないこと', 'このとき、どちらかが起こる確率は2つの確率の和になる。', 'romaji', 1, '数学A > 場合の数と確率', 23),
  ('7534359e-59a4-58ff-bab7-695f7383b0ad', '0afc1268-f084-534b-a3a4-40e54ee6ba16', '独立試行', 'どくりつしこう', '互いに他方の結果に影響を与えない2つ以上の試行', 'それぞれの結果が同時に起こる確率は、確率の積になる。', 'romaji', 2, '数学A > 場合の数と確率', 24),
  ('651efeb1-7215-5e5f-a271-963af33422cf', '0afc1268-f084-534b-a3a4-40e54ee6ba16', '条件付き確率', 'じょうけんつきかくりつ', '事象 A が起こったときに、事象 B が起こる確率', 'P_A(B) = P(A∩B) / P(A)。', 'romaji', 3, '数学A > 場合の数と確率', 25),
  ('08c38aee-ef41-55b6-9b7b-ab6c98e845f2', '0afc1268-f084-534b-a3a4-40e54ee6ba16', '外心', 'がいしん', '三角形の3辺の垂直二等分線の交点', '三角形の外接円の中心。', 'romaji', 1, '数学A > 図形の性質', 26),
  ('a730630c-c1b2-55d9-b721-354aab02e224', '0afc1268-f084-534b-a3a4-40e54ee6ba16', '内心', 'ないしん', '三角形の3つの内角の二等分線の交点', '三角形の内接円の中心。', 'romaji', 1, '数学A > 図形の性質', 27),
  ('45b83b3e-3a53-57c6-8a08-6a0c3b941ee0', '0afc1268-f084-534b-a3a4-40e54ee6ba16', '重心', 'じゅうしん', '三角形の3本の中線の交点', 'それぞれの中線を頂点の側から 2:1 に内分する。', 'romaji', 2, '数学A > 図形の性質', 28),
  ('d20bcf13-a313-541c-9df1-ee56d6601e85', '0afc1268-f084-534b-a3a4-40e54ee6ba16', '最大公約数', 'さいだいこうやくすう', '2つ以上の整数に共通する約数のうち、最も大きいもの', '最大公約数が1である2つの整数を「互いに素」という。', 'romaji', 3, '数学A > 数学と人間の活動', 29),
  ('e8de79a8-fcf3-562e-8068-7594105797a2', '0afc1268-f084-534b-a3a4-40e54ee6ba16', 'ユークリッドの互除法', 'ゆーくりっどのごじょほう', '割り算を繰り返して、2つの整数の最大公約数を求める方法', 'a を b で割った余りを r とすると、a と b の最大公約数は b と r の最大公約数に等しい。', 'romaji', 3, '数学A > 数学と人間の活動', 30)
on conflict (id) do update set set_id = excluded.set_id, display_text = excluded.display_text,
  reading_kana = excluded.reading_kana, prompt_hint = excluded.prompt_hint, explanation = excluded.explanation,
  input_type = excluded.input_type, difficulty = excluded.difficulty, unit = excluded.unit, sort_order = excluded.sort_order;
delete from public.questions where set_id = '0afc1268-f084-534b-a3a4-40e54ee6ba16' and id not in ('a46f3e17-59c8-5980-a162-ffe4ea4c2f7c', '7cb987a1-bf7a-56c2-b424-1a507efd465b', '886a3620-4cc2-56a1-85c1-08d6b986d611', '9bdfbbca-321f-502f-8e0b-10eb2c3ddbd0', '7f8aef06-8c45-56dd-a276-74df04476059', 'ab5e487a-f951-5a70-b1eb-42fad8869a94', '66dc5abf-582f-5981-896f-c43082ba74da', 'e75606b8-4578-59f2-bd87-20d4b8e47c7b', 'f0c3a1f7-8fc9-5392-9297-c5c5a2452be6', 'caf9e5b5-cf3c-58c2-9031-b091b1ee5713', '6ac1ab1e-50be-5da3-a38d-f534762850f8', 'a796f2f7-fb17-58d5-9fdb-ee90ddf92e8b', 'e7090dce-6969-59ee-83ac-99feefc21de5', '831830b5-01f5-52d8-8af4-00b47bbffd21', 'df290410-806f-5029-b2ba-9a0773cd5712', '5c05c71e-0f45-56a4-b30b-7b4e16ca35ab', 'b6e0caa1-3b33-5aec-8f19-0e6ed6a3e1d8', 'b7f79326-c185-504f-a3bb-7bd9d6345378', 'c1633dfe-86a0-5a20-a9fc-d0e8333bfd7a', '44d88f43-e211-5eb8-a8b6-5575ef8a4e44', 'c655f13a-9a4a-5040-b164-be1eb95c56ae', 'ed42ad89-02a1-5ec0-9194-afc484a2877b', 'b697a57d-724c-572f-a064-32062709f66d', '6983e3f2-4364-5d0d-b16d-66225c79fcfc', '7534359e-59a4-58ff-bab7-695f7383b0ad', '651efeb1-7215-5e5f-a271-963af33422cf', '08c38aee-ef41-55b6-9b7b-ab6c98e845f2', 'a730630c-c1b2-55d9-b721-354aab02e224', '45b83b3e-3a53-57c6-8a08-6a0c3b941ee0', 'd20bcf13-a313-541c-9df1-ee56d6601e85', 'e8de79a8-fcf3-562e-8068-7594105797a2');

-- 数学 用語・公式名（25問）
insert into public.question_sets (id, subject, title, description, is_public, is_official_test_pool, created_by)
values ('5c5e74cf-6bb3-571c-b2d3-9b28be4a5a65', 'math', '数学 用語・公式名', '数学I・A・II・Bの重要用語と公式名。', true, false, null)
on conflict (id) do update set subject = excluded.subject, title = excluded.title, description = excluded.description,
  is_public = excluded.is_public, is_official_test_pool = excluded.is_official_test_pool;
insert into public.questions (id, set_id, display_text, reading_kana, prompt_hint, explanation, input_type, difficulty, unit, sort_order) values
  ('ef67a225-4552-554c-9f34-a0d3da42ca52', '5c5e74cf-6bb3-571c-b2d3-9b28be4a5a65', '三平方の定理', 'さんへいほうのていり', '直角三角形の斜辺を c とすると a² + b² = c²', 'ピタゴラスの定理ともいう。', 'romaji', 3, '数学I > 図形と計量', 0),
  ('45c78798-19bb-5d2e-aa6d-a18a9e23d937', '5c5e74cf-6bb3-571c-b2d3-9b28be4a5a65', '因数分解', 'いんすうぶんかい', '多項式を積の形に変形すること', '例: x² − 5x + 6 = (x − 2)(x − 3)', 'romaji', 2, '数学I > 数と式', 1),
  ('6d0741ce-da75-5da5-ae43-eae42f7f558f', '5c5e74cf-6bb3-571c-b2d3-9b28be4a5a65', '二次関数', 'にじかんすう', 'y = ax² + bx + c（a ≠ 0）で表される関数', 'グラフは放物線。平方完成で頂点を求める。', 'romaji', 2, '数学I > 二次関数', 2),
  ('5d11b0a4-2101-5a61-be95-ecbb3429aa61', '5c5e74cf-6bb3-571c-b2d3-9b28be4a5a65', '判別式', 'はんべつしき', 'D = b² − 4ac', 'D > 0 で異なる2つの実数解、D = 0 で重解、D < 0 で実数解なし。', 'romaji', 2, '数学I > 二次関数', 3),
  ('73814ba1-b94f-5cbe-90c4-438aa9998257', '5c5e74cf-6bb3-571c-b2d3-9b28be4a5a65', '解の公式', 'かいのこうしき', 'x = (−b ± √(b² − 4ac)) / 2a', '二次方程式 ax² + bx + c = 0 の解。', 'romaji', 2, '数学I > 二次関数', 4),
  ('bf2e404f-f886-5e5c-8a36-e07e3240fc7d', '5c5e74cf-6bb3-571c-b2d3-9b28be4a5a65', '正弦定理', 'せいげんていり', 'a / sinA = b / sinB = c / sinC = 2R', 'R は三角形の外接円の半径。', 'romaji', 2, '数学I > 図形と計量', 5),
  ('85d4ebdf-1853-50c8-8e31-468204143381', '5c5e74cf-6bb3-571c-b2d3-9b28be4a5a65', '余弦定理', 'よげんていり', 'a² = b² + c² − 2bc cosA', '2辺とその間の角から残りの辺を求められる。', 'romaji', 2, '数学I > 図形と計量', 6),
  ('6f828784-213e-5a02-872f-6239b4d71b59', '5c5e74cf-6bb3-571c-b2d3-9b28be4a5a65', '三角比', 'さんかくひ', 'sin・cos・tan', '直角三角形の辺の比で角の大きさを表す。', 'romaji', 2, '数学I > 図形と計量', 7),
  ('8cb60bbe-da53-52fc-9d6e-4b2466640184', '5c5e74cf-6bb3-571c-b2d3-9b28be4a5a65', '絶対値', 'ぜったいち', '数直線上で原点からの距離', '|−3| = 3', 'romaji', 2, '数学I > 数と式', 8),
  ('90109e8c-1003-55ee-99a7-0e772d4b3afb', '5c5e74cf-6bb3-571c-b2d3-9b28be4a5a65', '平方根', 'へいほうこん', '2乗すると a になる数', '正の数 a の平方根は ±√a。', 'romaji', 2, '数学I > 数と式', 9),
  ('dac0dc56-8893-55d4-86c3-8e8b7005ff34', '5c5e74cf-6bb3-571c-b2d3-9b28be4a5a65', '必要十分条件', 'ひつようじゅうぶんじょうけん', 'p ⇒ q と q ⇒ p がともに真', 'このとき p と q は同値であるという。', 'romaji', 4, '数学I > 集合と命題', 10),
  ('032aacd0-1318-5ecf-b51c-9ee348d9f627', '5c5e74cf-6bb3-571c-b2d3-9b28be4a5a65', '対偶', 'たいぐう', '「p ならば q」に対する「q でないならば p でない」', '命題とその対偶の真偽は一致する。', 'romaji', 1, '数学I > 集合と命題', 11),
  ('0c7acbfe-b792-5d1a-a645-2339ec66412a', '5c5e74cf-6bb3-571c-b2d3-9b28be4a5a65', '順列', 'じゅんれつ', '異なる n 個から r 個を取り出して並べる: nPr', 'nPr = n! / (n − r)!', 'romaji', 2, '数学A > 場合の数と確率', 12),
  ('4e7ac396-bc89-50d4-86df-625db20ad460', '5c5e74cf-6bb3-571c-b2d3-9b28be4a5a65', '組合せ', 'くみあわせ', '異なる n 個から r 個を取り出す: nCr', 'nCr = n! / (r!(n − r)!)', 'romaji', 2, '数学A > 場合の数と確率', 13),
  ('8ca4cdd1-6e37-5a46-b8c9-97f00f637d0f', '5c5e74cf-6bb3-571c-b2d3-9b28be4a5a65', '確率', 'かくりつ', 'ある事柄の起こりやすさを 0 以上 1 以下の数で表したもの', '同様に確からしいとき、(その事柄が起こる場合の数) / (全体の場合の数)。', 'romaji', 1, '数学A > 場合の数と確率', 14),
  ('970d4bd4-abfd-556e-834d-e575e462c9f0', '5c5e74cf-6bb3-571c-b2d3-9b28be4a5a65', '期待値', 'きたいち', '（値 × その確率）の総和', 'くじの「平均的な賞金」などを表す。', 'romaji', 1, '数学B > 統計的な推測', 15),
  ('1285555d-b40b-5d24-a4a1-32fb0a48d252', '5c5e74cf-6bb3-571c-b2d3-9b28be4a5a65', '等差数列', 'とうさすうれつ', '隣り合う項の差が一定の数列', '一般項 aₙ = a + (n − 1)d', 'romaji', 2, '数学B > 数列', 16),
  ('96bf2e9b-f55d-5fba-8070-d377ec143e1c', '5c5e74cf-6bb3-571c-b2d3-9b28be4a5a65', '等比数列', 'とうひすうれつ', '隣り合う項の比が一定の数列', '一般項 aₙ = arⁿ⁻¹', 'romaji', 2, '数学B > 数列', 17),
  ('620fcca5-47db-5e1c-bcce-aeb80dba8641', '5c5e74cf-6bb3-571c-b2d3-9b28be4a5a65', '漸化式', 'ぜんかしき', '前の項から次の項を決める関係式', '例: aₙ₊₁ = 2aₙ + 1', 'romaji', 2, '数学B > 数列', 18),
  ('87b400ea-3383-598f-8681-811e41e1f945', '5c5e74cf-6bb3-571c-b2d3-9b28be4a5a65', '微分', 'びぶん', '関数の瞬間の変化の割合（接線の傾き）を求めること', '(xⁿ)'' = nxⁿ⁻¹', 'romaji', 1, '数学II > 微分法と積分法', 19),
  ('a1c70835-5bf9-5430-8b2f-51941dea93e4', '5c5e74cf-6bb3-571c-b2d3-9b28be4a5a65', '積分', 'せきぶん', '微分の逆の演算。面積を求めるのに使う', '∫xⁿ dx = xⁿ⁺¹ / (n + 1) + C', 'romaji', 1, '数学II > 微分法と積分法', 20),
  ('dac15aeb-8be9-5ce2-8c22-a1cd46aac4d6', '5c5e74cf-6bb3-571c-b2d3-9b28be4a5a65', '導関数', 'どうかんすう', 'f(x) を微分して得られる関数 f''(x)', 'f''(x) = lim[h→0] (f(x + h) − f(x)) / h', 'romaji', 2, '数学II > 微分法と積分法', 21),
  ('24eb0598-fbcd-5b44-9503-408426bf45e6', '5c5e74cf-6bb3-571c-b2d3-9b28be4a5a65', '対数', 'たいすう', 'a を何乗すると M になるか: log_a M', 'a^p = M ⇔ p = log_a M', 'romaji', 1, '数学II > 指数関数と対数関数', 22),
  ('6f54f3fc-62a0-5815-9c24-d99095f3bd47', '5c5e74cf-6bb3-571c-b2d3-9b28be4a5a65', 'ベクトル', 'べくとる', '向きと大きさをもつ量', '成分表示 a = (a₁, a₂)。内積 a・b = |a||b|cosθ', 'romaji', 1, '数学C > ベクトル', 23),
  ('c533f05f-57a5-587c-8594-4851d02284cb', '5c5e74cf-6bb3-571c-b2d3-9b28be4a5a65', '標準偏差', 'ひょうじゅんへんさ', '分散の正の平方根', 'データの散らばりの度合いを、元のデータと同じ単位で表す。', 'romaji', 3, '数学I > データの分析', 24)
on conflict (id) do update set set_id = excluded.set_id, display_text = excluded.display_text,
  reading_kana = excluded.reading_kana, prompt_hint = excluded.prompt_hint, explanation = excluded.explanation,
  input_type = excluded.input_type, difficulty = excluded.difficulty, unit = excluded.unit, sort_order = excluded.sort_order;
delete from public.questions where set_id = '5c5e74cf-6bb3-571c-b2d3-9b28be4a5a65' and id not in ('ef67a225-4552-554c-9f34-a0d3da42ca52', '45c78798-19bb-5d2e-aa6d-a18a9e23d937', '6d0741ce-da75-5da5-ae43-eae42f7f558f', '5d11b0a4-2101-5a61-be95-ecbb3429aa61', '73814ba1-b94f-5cbe-90c4-438aa9998257', 'bf2e404f-f886-5e5c-8a36-e07e3240fc7d', '85d4ebdf-1853-50c8-8e31-468204143381', '6f828784-213e-5a02-872f-6239b4d71b59', '8cb60bbe-da53-52fc-9d6e-4b2466640184', '90109e8c-1003-55ee-99a7-0e772d4b3afb', 'dac0dc56-8893-55d4-86c3-8e8b7005ff34', '032aacd0-1318-5ecf-b51c-9ee348d9f627', '0c7acbfe-b792-5d1a-a645-2339ec66412a', '4e7ac396-bc89-50d4-86df-625db20ad460', '8ca4cdd1-6e37-5a46-b8c9-97f00f637d0f', '970d4bd4-abfd-556e-834d-e575e462c9f0', '1285555d-b40b-5d24-a4a1-32fb0a48d252', '96bf2e9b-f55d-5fba-8070-d377ec143e1c', '620fcca5-47db-5e1c-bcce-aeb80dba8641', '87b400ea-3383-598f-8681-811e41e1f945', 'a1c70835-5bf9-5430-8b2f-51941dea93e4', 'dac15aeb-8be9-5ce2-8c22-a1cd46aac4d6', '24eb0598-fbcd-5b44-9503-408426bf45e6', '6f54f3fc-62a0-5815-9c24-d99095f3bd47', 'c533f05f-57a5-587c-8594-4851d02284cb');

-- 理科 基本用語 2（基礎科目）（47問）
insert into public.question_sets (id, subject, title, description, is_public, is_official_test_pool, created_by)
values ('ca305e78-17cb-57b7-ae54-53e579e9242a', 'science', '理科 基本用語 2（基礎科目）', '物理基礎・化学基礎・生物基礎・地学基礎の単元ごとの基本用語。', true, false, null)
on conflict (id) do update set subject = excluded.subject, title = excluded.title, description = excluded.description,
  is_public = excluded.is_public, is_official_test_pool = excluded.is_official_test_pool;
insert into public.questions (id, set_id, display_text, reading_kana, prompt_hint, explanation, input_type, difficulty, unit, sort_order) values
  ('0ce01814-1537-54bf-aa06-1215aa754cdd', 'ca305e78-17cb-57b7-ae54-53e579e9242a', '速度', 'そくど', '単位時間あたりの位置の変化。向きと大きさをもつ量', '単位は m/s。', 'romaji', 1, '物理基礎 > 運動とエネルギー', 0),
  ('4b77cb8f-a942-5d0c-ae8c-12a200c0fae3', 'ca305e78-17cb-57b7-ae54-53e579e9242a', '等加速度直線運動', 'とうかそくどちょくせんうんどう', '一直線上を、加速度が一定のまま進む運動', 'v = v₀ + at、x = v₀t + ½at²。', 'romaji', 4, '物理基礎 > 運動とエネルギー', 1),
  ('733e13c7-5e82-5376-8f62-0186593809b9', 'ca305e78-17cb-57b7-ae54-53e579e9242a', '自由落下', 'じゆうらっか', '静止していた物体が、重力だけを受けて落ちる運動', '加速度は重力加速度 g（約 9.8 m/s²）。', 'romaji', 2, '物理基礎 > 運動とエネルギー', 2),
  ('45c0d115-6693-5b7e-ad88-57cd5b60d034', 'ca305e78-17cb-57b7-ae54-53e579e9242a', '作用反作用の法則', 'さようはんさようのほうそく', '物体Aが物体Bに力を加えると、AはBから同じ大きさで逆向きの力を受けるという法則', '運動の第三法則。', 'romaji', 3, '物理基礎 > 運動とエネルギー', 3),
  ('6cf64a6b-29f4-5303-9ff3-0583692302bc', 'ca305e78-17cb-57b7-ae54-53e579e9242a', '運動方程式', 'うんどうほうていしき', '物体の質量・加速度と、物体が受ける力の関係を表す式', 'ma = F（運動の第二法則）。', 'romaji', 3, '物理基礎 > 運動とエネルギー', 4),
  ('0bedfdf2-4a1a-5a36-a01c-1fd155ae3551', 'ca305e78-17cb-57b7-ae54-53e579e9242a', '位置エネルギー', 'いちえねるぎー', '物体が基準より高い位置にあることでもつエネルギー', '重力による位置エネルギーは mgh。', 'romaji', 2, '物理基礎 > 運動とエネルギー', 5),
  ('f372e526-5fdf-5b2f-9c48-f250faad5bf9', 'ca305e78-17cb-57b7-ae54-53e579e9242a', '力学的エネルギー保存の法則', 'りきがくてきえねるぎーほぞんのほうそく', '重力などの保存力だけが仕事をするとき、運動エネルギーと位置エネルギーの和が一定に保たれること', '摩擦があると、力学的エネルギーの一部は熱に変わる。', 'romaji', 4, '物理基礎 > 運動とエネルギー', 6),
  ('6b84004b-835b-55c9-bdb5-9786a5ad86ef', 'ca305e78-17cb-57b7-ae54-53e579e9242a', '仕事', 'しごと', '物体に加えた力の大きさと、力の向きに動いた距離の積', '単位はジュール（J）。', 'romaji', 1, '物理基礎 > 運動とエネルギー', 7),
  ('97ee7f16-9b18-5bd8-8836-b6245942c2ee', 'ca305e78-17cb-57b7-ae54-53e579e9242a', '比熱', 'ひねつ', '物質 1 g の温度を 1 K 上げるのに必要な熱量', '水の比熱は約 4.2 J/(g·K) で、他の物質と比べて大きい。', 'romaji', 1, '物理基礎 > 熱・波・電気', 8),
  ('06b186c7-30d8-53b2-a0d6-123ec9704461', 'ca305e78-17cb-57b7-ae54-53e579e9242a', '絶対温度', 'ぜったいおんど', '−273 ℃ を 0 とする温度', '単位はケルビン（K）。T = t + 273。', 'romaji', 2, '物理基礎 > 熱・波・電気', 9),
  ('bf237d02-6d21-5d71-a861-a8c404237ac5', 'ca305e78-17cb-57b7-ae54-53e579e9242a', '振動数', 'しんどうすう', '1 秒間に振動する回数', '単位はヘルツ（Hz）。', 'romaji', 2, '物理基礎 > 熱・波・電気', 10),
  ('466cb329-4159-58b8-ab3a-182b955e5c77', 'ca305e78-17cb-57b7-ae54-53e579e9242a', '波長', 'はちょう', '波の山から次の山までの長さ', '波の速さ = 振動数 × 波長。', 'romaji', 1, '物理基礎 > 熱・波・電気', 11),
  ('b211f587-1b54-552b-9deb-b4af1b72216b', 'ca305e78-17cb-57b7-ae54-53e579e9242a', '抵抗', 'ていこう', '電流の流れにくさを表す量', '単位はオーム（Ω）。オームの法則 V = RI。', 'romaji', 1, '物理基礎 > 熱・波・電気', 12),
  ('c48c4158-e211-58d1-a87a-6c6d3aa4f4da', 'ca305e78-17cb-57b7-ae54-53e579e9242a', '電力', 'でんりょく', '電流が単位時間にする仕事', '電圧 × 電流。単位はワット（W）。', 'romaji', 2, '物理基礎 > 熱・波・電気', 13),
  ('ed327d83-97fa-55f4-8cf4-4ed5d0ed0542', 'ca305e78-17cb-57b7-ae54-53e579e9242a', '元素', 'げんそ', '物質を構成する基本的な成分', '約 120 種類が知られ、元素記号で表す。', 'romaji', 1, '化学基礎 > 物質の構成', 14),
  ('1b34aa7a-2c04-51b0-9ffb-30d4b60b2bd8', 'ca305e78-17cb-57b7-ae54-53e579e9242a', '単体', 'たんたい', '1 種類の元素だけからなる物質', '酸素 O₂、鉄 Fe など。', 'romaji', 1, '化学基礎 > 物質の構成', 15),
  ('c9253918-3b97-5552-9810-9281711a97df', 'ca305e78-17cb-57b7-ae54-53e579e9242a', '化合物', 'かごうぶつ', '2 種類以上の元素からなる純物質', '水 H₂O、二酸化炭素 CO₂ など。', 'romaji', 2, '化学基礎 > 物質の構成', 16),
  ('fee6140a-aea6-522a-9a35-b8a4c09e247f', 'ca305e78-17cb-57b7-ae54-53e579e9242a', '同素体', 'どうそたい', '同じ元素からなる単体で、性質が異なるもの', 'ダイヤモンドと黒鉛、酸素とオゾンなど。', 'romaji', 2, '化学基礎 > 物質の構成', 17),
  ('9bdb7fbf-c805-5b75-8bdb-10af6e2f35ab', 'ca305e78-17cb-57b7-ae54-53e579e9242a', '電子', 'でんし', '原子核のまわりに存在する、負の電荷をもつ粒子', '最も外側の電子殻にある電子を最外殻電子という。', 'romaji', 1, '化学基礎 > 物質の構成', 18),
  ('d9619545-72df-56e7-ad32-d02d18bb5dfa', 'ca305e78-17cb-57b7-ae54-53e579e9242a', '陽子', 'ようし', '原子核を構成する、正の電荷をもつ粒子', 'その数が原子番号になる。', 'romaji', 1, '化学基礎 > 物質の構成', 19),
  ('352c9193-5dcb-5946-a0d9-34f51436cd27', 'ca305e78-17cb-57b7-ae54-53e579e9242a', 'イオン結合', 'いおんけつごう', '陽イオンと陰イオンが静電気的な力で引き合う結合', '塩化ナトリウム NaCl など。', 'romaji', 2, '化学基礎 > 物質の構成', 20),
  ('d59cd3f8-6e5b-51ab-b238-90401dca7072', 'ca305e78-17cb-57b7-ae54-53e579e9242a', '金属結合', 'きんぞくけつごう', '自由電子が金属原子どうしを結びつける結合', '金属が電気や熱をよく通すのは自由電子のため。', 'romaji', 2, '化学基礎 > 物質の構成', 21),
  ('9f0e132e-b505-5276-9742-052c9f5890e2', 'ca305e78-17cb-57b7-ae54-53e579e9242a', '周期表', 'しゅうきひょう', '元素を原子番号の順に並べ、性質の似た元素が縦に並ぶようにした表', 'メンデレーエフが原型をつくった。縦の列を族という。', 'romaji', 2, '化学基礎 > 物質の構成', 22),
  ('22db8685-3659-57dd-a40d-ac4f8148272e', 'ca305e78-17cb-57b7-ae54-53e579e9242a', 'アボガドロ定数', 'あぼがどろていすう', '物質 1 mol あたりに含まれる粒子の数', '約 6.0 × 10²³ /mol。', 'romaji', 3, '化学基礎 > 物質の変化', 23),
  ('57203bee-efdd-54bd-8a31-f38cff12bc9d', 'ca305e78-17cb-57b7-ae54-53e579e9242a', 'モル濃度', 'もるのうど', '溶液 1 L あたりに溶けている溶質の物質量', '単位は mol/L。', 'romaji', 2, '化学基礎 > 物質の変化', 24),
  ('f447d4b9-a12e-5f6f-a468-5f9f373fab57', 'ca305e78-17cb-57b7-ae54-53e579e9242a', '酸化数', 'さんかすう', '原子がどの程度酸化されているかを表す数', '単体の原子は 0。反応で増えれば酸化、減れば還元。', 'romaji', 2, '化学基礎 > 物質の変化', 25),
  ('0cfe9014-a02c-5092-a5c8-4d4cbab45ef8', 'ca305e78-17cb-57b7-ae54-53e579e9242a', '電池', 'でんち', '酸化還元反応を利用して、電気エネルギーを取り出す装置', '負極で酸化反応、正極で還元反応が起こる。', 'romaji', 1, '化学基礎 > 物質の変化', 26),
  ('c3a16f00-36bd-52ea-8ecf-bf0a37f4e54d', 'ca305e78-17cb-57b7-ae54-53e579e9242a', '代謝', 'たいしゃ', '生体内で起こる化学反応全体', '単純な物質から複雑な物質をつくる同化と、その逆の異化がある。', 'romaji', 1, '生物基礎 > 生物の特徴', 27),
  ('d2d94842-a743-5a50-9642-158591d00a4e', 'ca305e78-17cb-57b7-ae54-53e579e9242a', '呼吸', 'こきゅう', '酸素を使って有機物を分解し、エネルギーを取り出すはたらき', '主にミトコンドリアで行われ、ATP がつくられる。', 'romaji', 1, '生物基礎 > 生物の特徴', 28),
  ('a58015b4-7928-5882-a7b0-c676204fad61', 'ca305e78-17cb-57b7-ae54-53e579e9242a', 'ATP', 'ATP', '生命活動に使うエネルギーのやり取りを仲立ちする物質', 'アデノシン三リン酸。リン酸どうしの結合にエネルギーを蓄える。', 'romaji', 1, '生物基礎 > 生物の特徴', 29),
  ('b5356c46-f2a9-51ec-b663-c7a2c2e1772b', 'ca305e78-17cb-57b7-ae54-53e579e9242a', 'DNA', 'DNA', '遺伝情報を担う物質', '二重らせん構造をもつ。塩基は A・T・G・C の4種類。', 'romaji', 1, '生物基礎 > 遺伝子とその働き', 30),
  ('fdfadfee-6782-5fa3-b1f6-e4cfe2e43714', 'ca305e78-17cb-57b7-ae54-53e579e9242a', '細胞分裂', 'さいぼうぶんれつ', '1 つの細胞が 2 つの細胞に分かれること', '分裂の前に DNA が複製され、同じ遺伝情報が受け継がれる。', 'romaji', 2, '生物基礎 > 遺伝子とその働き', 31),
  ('c2c23597-3adb-5448-b4f1-6115580cdfa5', 'ca305e78-17cb-57b7-ae54-53e579e9242a', '転写', 'てんしゃ', 'DNA の遺伝情報が RNA に写し取られること', 'タンパク質の合成の最初の段階。', 'romaji', 1, '生物基礎 > 遺伝子とその働き', 32),
  ('52ef7adc-d42d-5223-b81a-fae13457f4ff', 'ca305e78-17cb-57b7-ae54-53e579e9242a', '翻訳', 'ほんやく', 'mRNA の塩基配列をもとに、タンパク質が合成されること', '3 つの塩基の並びが 1 つのアミノ酸を指定する。', 'romaji', 1, '生物基礎 > 遺伝子とその働き', 33),
  ('6e89020e-a136-570b-93fb-42917ddf6705', 'ca305e78-17cb-57b7-ae54-53e579e9242a', '自律神経', 'じりつしんけい', '自分の意思とは関係なく、内臓などのはたらきを調節する神経', '交感神経と副交感神経からなる。', 'romaji', 2, '生物基礎 > ヒトの体の調節', 34),
  ('8e8cbf71-40de-508b-b23d-83789251d4e5', 'ca305e78-17cb-57b7-ae54-53e579e9242a', 'ホルモン', 'ほるもん', '内分泌腺から血液中に分泌され、特定の器官にはたらく物質', '血糖濃度を下げるインスリンなど。', 'romaji', 1, '生物基礎 > ヒトの体の調節', 35),
  ('03d81c29-2ed2-54eb-90db-b44dcb665309', 'ca305e78-17cb-57b7-ae54-53e579e9242a', '免疫', 'めんえき', '体内に入った異物を排除して、体を守るしくみ', '自然免疫と獲得免疫がある。', 'romaji', 1, '生物基礎 > ヒトの体の調節', 36),
  ('83723749-b45e-5c99-9339-40fcb77d74cf', 'ca305e78-17cb-57b7-ae54-53e579e9242a', '抗体', 'こうたい', '特定の抗原と結合して、そのはたらきを抑えるタンパク質', 'B 細胞から分化した形質細胞がつくる。', 'romaji', 1, '生物基礎 > ヒトの体の調節', 37),
  ('85936794-897f-530f-996b-e10e9407eec3', 'ca305e78-17cb-57b7-ae54-53e579e9242a', '植生', 'しょくせい', 'ある地域に生育している植物の集まり', 'その地域の気温や降水量の影響を受ける。', 'romaji', 2, '生物基礎 > 生物の多様性と生態系', 38),
  ('a31d3cb3-c6c0-59b7-aa5b-b766707f7a98', 'ca305e78-17cb-57b7-ae54-53e579e9242a', '遷移', 'せんい', '植生が長い時間をかけて移り変わっていくこと', '最終的に安定した状態を極相という。', 'romaji', 1, '生物基礎 > 生物の多様性と生態系', 39),
  ('c5eed307-c650-5f6a-b4f6-c38b4c3939c4', 'ca305e78-17cb-57b7-ae54-53e579e9242a', 'バイオーム', 'ばいおーむ', '気候に応じて成り立つ植生と、そこにすむ動物などを含めたまとまり', '熱帯多雨林、砂漠、ツンドラなど。', 'romaji', 2, '生物基礎 > 生物の多様性と生態系', 40),
  ('6c197617-c887-5cf9-a966-fe89a8d45a0f', 'ca305e78-17cb-57b7-ae54-53e579e9242a', '地殻', 'ちかく', '地球の最も外側をおおう岩石の層', '大陸地殻と海洋地殻がある。', 'romaji', 1, '地学基礎 > 活動する地球', 41),
  ('9ca2f37a-da90-5823-91d5-a06c8f1578d5', 'ca305e78-17cb-57b7-ae54-53e579e9242a', 'マントル', 'まんとる', '地殻と核の間にある、岩石からなる層', '主にかんらん岩からなる。', 'romaji', 1, '地学基礎 > 活動する地球', 42),
  ('80e16b06-6c9f-551f-b976-5b68df15ed13', 'ca305e78-17cb-57b7-ae54-53e579e9242a', 'マグニチュード', 'まぐにちゅーど', '地震そのものの規模を表す尺度', '1 大きくなると、放出されるエネルギーは約 32 倍になる。', 'romaji', 2, '地学基礎 > 活動する地球', 43),
  ('c3945823-b346-57ba-a0bf-0fd3318b7f1f', 'ca305e78-17cb-57b7-ae54-53e579e9242a', '震度', 'しんど', 'ある地点での地震の揺れの強さ', '日本では 0〜7 の10階級（5と6は強・弱に分ける）。', 'romaji', 1, '地学基礎 > 活動する地球', 44),
  ('d8b2c3af-6c43-5837-bd8c-6e664c5f794d', 'ca305e78-17cb-57b7-ae54-53e579e9242a', '化石', 'かせき', '地層に残された、昔の生物の体や生活の跡', '地層の時代を知る示準化石と、当時の環境を知る示相化石がある。', 'romaji', 1, '地学基礎 > 移り変わる地球・大気と海洋', 45),
  ('2372dc16-5b77-5e52-8f10-99e9ffbcdcc6', 'ca305e78-17cb-57b7-ae54-53e579e9242a', '温室効果', 'おんしつこうか', '大気中の二酸化炭素などが地表から出る赤外線を吸収し、地表付近を暖めるはたらき', '温室効果ガスの増加が地球温暖化の原因とされる。', 'romaji', 2, '地学基礎 > 移り変わる地球・大気と海洋', 46)
on conflict (id) do update set set_id = excluded.set_id, display_text = excluded.display_text,
  reading_kana = excluded.reading_kana, prompt_hint = excluded.prompt_hint, explanation = excluded.explanation,
  input_type = excluded.input_type, difficulty = excluded.difficulty, unit = excluded.unit, sort_order = excluded.sort_order;
delete from public.questions where set_id = 'ca305e78-17cb-57b7-ae54-53e579e9242a' and id not in ('0ce01814-1537-54bf-aa06-1215aa754cdd', '4b77cb8f-a942-5d0c-ae8c-12a200c0fae3', '733e13c7-5e82-5376-8f62-0186593809b9', '45c0d115-6693-5b7e-ad88-57cd5b60d034', '6cf64a6b-29f4-5303-9ff3-0583692302bc', '0bedfdf2-4a1a-5a36-a01c-1fd155ae3551', 'f372e526-5fdf-5b2f-9c48-f250faad5bf9', '6b84004b-835b-55c9-bdb5-9786a5ad86ef', '97ee7f16-9b18-5bd8-8836-b6245942c2ee', '06b186c7-30d8-53b2-a0d6-123ec9704461', 'bf237d02-6d21-5d71-a861-a8c404237ac5', '466cb329-4159-58b8-ab3a-182b955e5c77', 'b211f587-1b54-552b-9deb-b4af1b72216b', 'c48c4158-e211-58d1-a87a-6c6d3aa4f4da', 'ed327d83-97fa-55f4-8cf4-4ed5d0ed0542', '1b34aa7a-2c04-51b0-9ffb-30d4b60b2bd8', 'c9253918-3b97-5552-9810-9281711a97df', 'fee6140a-aea6-522a-9a35-b8a4c09e247f', '9bdb7fbf-c805-5b75-8bdb-10af6e2f35ab', 'd9619545-72df-56e7-ad32-d02d18bb5dfa', '352c9193-5dcb-5946-a0d9-34f51436cd27', 'd59cd3f8-6e5b-51ab-b238-90401dca7072', '9f0e132e-b505-5276-9742-052c9f5890e2', '22db8685-3659-57dd-a40d-ac4f8148272e', '57203bee-efdd-54bd-8a31-f38cff12bc9d', 'f447d4b9-a12e-5f6f-a468-5f9f373fab57', '0cfe9014-a02c-5092-a5c8-4d4cbab45ef8', 'c3a16f00-36bd-52ea-8ecf-bf0a37f4e54d', 'd2d94842-a743-5a50-9642-158591d00a4e', 'a58015b4-7928-5882-a7b0-c676204fad61', 'b5356c46-f2a9-51ec-b663-c7a2c2e1772b', 'fdfadfee-6782-5fa3-b1f6-e4cfe2e43714', 'c2c23597-3adb-5448-b4f1-6115580cdfa5', '52ef7adc-d42d-5223-b81a-fae13457f4ff', '6e89020e-a136-570b-93fb-42917ddf6705', '8e8cbf71-40de-508b-b23d-83789251d4e5', '03d81c29-2ed2-54eb-90db-b44dcb665309', '83723749-b45e-5c99-9339-40fcb77d74cf', '85936794-897f-530f-996b-e10e9407eec3', 'a31d3cb3-c6c0-59b7-aa5b-b766707f7a98', 'c5eed307-c650-5f6a-b4f6-c38b4c3939c4', '6c197617-c887-5cf9-a966-fe89a8d45a0f', '9ca2f37a-da90-5823-91d5-a06c8f1578d5', '80e16b06-6c9f-551f-b976-5b68df15ed13', 'c3945823-b346-57ba-a0bf-0fd3318b7f1f', 'd8b2c3af-6c43-5837-bd8c-6e664c5f794d', '2372dc16-5b77-5e52-8f10-99e9ffbcdcc6');

-- 理科 基本用語（物理・化学・生物・地学）（26問）
insert into public.question_sets (id, subject, title, description, is_public, is_official_test_pool, created_by)
values ('9bb7b37e-4699-5b9a-a22f-a9ccb52ebe90', 'science', '理科 基本用語（物理・化学・生物・地学）', '理科4分野の基本用語。解説の【】に分野を示しています。', true, false, null)
on conflict (id) do update set subject = excluded.subject, title = excluded.title, description = excluded.description,
  is_public = excluded.is_public, is_official_test_pool = excluded.is_official_test_pool;
insert into public.questions (id, set_id, display_text, reading_kana, prompt_hint, explanation, input_type, difficulty, unit, sort_order) values
  ('d44f04fd-2fd9-54d4-a7ef-7b952486fda1', '9bb7b37e-4699-5b9a-a22f-a9ccb52ebe90', '慣性の法則', 'かんせいのほうそく', '力がはたらかなければ、物体は静止または等速直線運動を続ける', '【物理】ニュートンの運動の第1法則。', 'romaji', 3, '物理基礎 > 運動とエネルギー', 0),
  ('060128b3-8023-5d10-b0f9-96abe6459643', '9bb7b37e-4699-5b9a-a22f-a9ccb52ebe90', '加速度', 'かそくど', '単位時間あたりの速度の変化（m/s²）', '【物理】運動方程式 ma = F。', 'romaji', 1, '物理基礎 > 運動とエネルギー', 1),
  ('a049fcff-7895-5b31-9f69-82b291fc465f', '9bb7b37e-4699-5b9a-a22f-a9ccb52ebe90', '運動エネルギー', 'うんどうえねるぎー', '運動している物体がもつエネルギー: ½mv²', '【物理】位置エネルギーとの和を力学的エネルギーという。', 'romaji', 3, '物理基礎 > 運動とエネルギー', 2),
  ('6957e574-a768-59bb-a192-f0acad4705a4', '9bb7b37e-4699-5b9a-a22f-a9ccb52ebe90', '万有引力', 'ばんゆういんりょく', '質量をもつすべての物体の間にはたらく引き合う力', '【物理】F = G·Mm / r²', 'romaji', 3, '物理 > 力と運動', 3),
  ('228ab70c-625f-506f-a61b-f2a7866f7bfe', '9bb7b37e-4699-5b9a-a22f-a9ccb52ebe90', '屈折', 'くっせつ', '波が異なる媒質に進むとき、進行方向が変わる現象', '【物理】光がプリズムで分かれるのも屈折による。', 'romaji', 1, '物理 > 波', 4),
  ('f9f2ec70-b831-5326-902a-703839e80487', '9bb7b37e-4699-5b9a-a22f-a9ccb52ebe90', 'オームの法則', 'おーむのほうそく', 'V = RI', '【物理】電圧 V は電流 I と抵抗 R の積に等しい。', 'romaji', 2, '物理基礎 > 電気', 5),
  ('098d812b-fad4-5335-a9b3-bc4f732b3181', '9bb7b37e-4699-5b9a-a22f-a9ccb52ebe90', '原子番号', 'げんしばんごう', '原子核に含まれる陽子の数', '【化学】元素の種類を決める。', 'romaji', 2, '化学基礎 > 物質の構成', 6),
  ('e8a4c4ca-fc40-51dd-a77f-c5bf658d7a6a', '9bb7b37e-4699-5b9a-a22f-a9ccb52ebe90', '同位体', 'どういたい', '陽子の数が同じで、中性子の数が異なる原子どうし', '【化学】例: ¹H と ²H（重水素）。アイソトープ。', 'romaji', 2, '化学基礎 > 物質の構成', 7),
  ('c15d2409-b5e6-5296-832e-2d5552e887e6', '9bb7b37e-4699-5b9a-a22f-a9ccb52ebe90', '共有結合', 'きょうゆうけつごう', '原子どうしが価電子を出し合い、電子対を共有する結合', '【化学】H₂O、CO₂ などの分子をつくる。', 'romaji', 3, '化学基礎 > 物質の構成', 8),
  ('a2d18413-e9c0-53b0-99c3-0d16a1a464a2', '9bb7b37e-4699-5b9a-a22f-a9ccb52ebe90', '物質量', 'ぶっしつりょう', 'アボガドロ定数個の粒子の集まりを 1 mol とする量', '【化学】アボガドロ定数 6.02 × 10²³ /mol。', 'romaji', 2, '化学基礎 > 物質の変化', 9),
  ('c0ee1f65-3137-5955-a22c-21a1c06b4ffc', '9bb7b37e-4699-5b9a-a22f-a9ccb52ebe90', '中和', 'ちゅうわ', '酸と塩基が反応して、互いの性質を打ち消し合うこと', '【化学】H⁺ + OH⁻ → H₂O', 'romaji', 1, '化学基礎 > 物質の変化', 10),
  ('dea21ff6-cb38-5e49-9e28-5d1e2bb329de', '9bb7b37e-4699-5b9a-a22f-a9ccb52ebe90', '酸化還元反応', 'さんかかんげんはんのう', '電子の受け渡しをともなう反応', '【化学】電子を失うのが酸化、受け取るのが還元。', 'romaji', 3, '化学基礎 > 物質の変化', 11),
  ('453a9345-fab9-5a7b-80e8-ebede3caec7d', '9bb7b37e-4699-5b9a-a22f-a9ccb52ebe90', '触媒', 'しょくばい', '自身は変化せず、反応の速さを変える物質', '【化学】活性化エネルギーを下げる。生体内では酵素がはたらく。', 'romaji', 2, '化学 > 反応速度と化学平衡', 12),
  ('c2101096-af44-5cff-8ee5-d87fdeed9020', '9bb7b37e-4699-5b9a-a22f-a9ccb52ebe90', '光合成', 'こうごうせい', '光エネルギーを用いて二酸化炭素と水から有機物をつくるはたらき', '【生物】葉緑体で行われ、酸素が発生する。', 'romaji', 2, '生物基礎 > 生物の特徴', 13),
  ('816975c8-ebb3-5500-9ce8-37708743ceec', '9bb7b37e-4699-5b9a-a22f-a9ccb52ebe90', '細胞膜', 'さいぼうまく', '細胞の内外を仕切る膜', '【生物】リン脂質の二重層にタンパク質が埋め込まれている。', 'romaji', 2, '生物基礎 > 生物の特徴', 14),
  ('62536d91-951e-5811-b658-2354b195651d', '9bb7b37e-4699-5b9a-a22f-a9ccb52ebe90', '遺伝子', 'いでんし', '形質を決める遺伝情報の単位', '【生物】本体は DNA の塩基配列。', 'romaji', 1, '生物基礎 > 遺伝子とその働き', 15),
  ('b7159fa4-2d1c-5b96-ba84-7e9ddaddee83', '9bb7b37e-4699-5b9a-a22f-a9ccb52ebe90', '恒常性', 'こうじょうせい', '体内環境を一定の範囲に保とうとする性質', '【生物】ホメオスタシス。体温や血糖濃度の調節など。', 'romaji', 2, '生物基礎 > ヒトの体の調節', 16),
  ('b8dab350-3ebe-521e-a7ca-588c4d89f7d5', '9bb7b37e-4699-5b9a-a22f-a9ccb52ebe90', '酵素', 'こうそ', '生体内の化学反応を促進するタンパク質', '【生物】特定の物質（基質）にだけはたらく（基質特異性）。', 'romaji', 1, '生物基礎 > 生物の特徴', 17),
  ('05a38650-7c86-586e-80d8-f38669707a42', '9bb7b37e-4699-5b9a-a22f-a9ccb52ebe90', '生態系', 'せいたいけい', '生物とそれを取り巻く環境をひとまとまりとしてとらえたもの', '【生物】生産者・消費者・分解者からなる。', 'romaji', 2, '生物基礎 > 生物の多様性と生態系', 18),
  ('7081c6a3-1756-5119-97b8-4d518e9817b6', '9bb7b37e-4699-5b9a-a22f-a9ccb52ebe90', 'ミトコンドリア', 'みとこんどりあ', '呼吸によってエネルギー（ATP）を取り出す細胞小器官', '【生物】独自の DNA をもつ。', 'romaji', 2, '生物基礎 > 生物の特徴', 19),
  ('f0d348f5-9e15-509e-9284-e6690d8c7aeb', '9bb7b37e-4699-5b9a-a22f-a9ccb52ebe90', 'プレート', 'ぷれーと', '地球の表面をおおう、厚さ数十〜百数十 km の岩盤', '【地学】プレートの運動で地震や火山活動が起こる。', 'romaji', 1, '地学基礎 > 活動する地球', 20),
  ('c0ee6218-683e-51d9-8327-6c77fdd45e99', '9bb7b37e-4699-5b9a-a22f-a9ccb52ebe90', '震源', 'しんげん', '地震が発生した地下の場所', '【地学】その真上の地表の点を震央という。', 'romaji', 1, '地学基礎 > 活動する地球', 21),
  ('00ed4073-747b-5c1d-92e6-171f4fdd9eff', '9bb7b37e-4699-5b9a-a22f-a9ccb52ebe90', '偏西風', 'へんせいふう', '中緯度の上空を西から東へ吹く風', '【地学】日本の天気が西から変わる原因。', 'romaji', 2, '地学基礎 > 大気と海洋', 22),
  ('9dee6474-cb87-5fa1-8927-468b3ef357fd', '9bb7b37e-4699-5b9a-a22f-a9ccb52ebe90', '火成岩', 'かせいがん', 'マグマが冷えて固まった岩石', '【地学】火山岩（急冷）と深成岩（徐冷）に分けられる。', 'romaji', 2, '地学基礎 > 活動する地球', 23),
  ('3d5fccb9-0e06-52a6-a914-03506bb4c5b1', '9bb7b37e-4699-5b9a-a22f-a9ccb52ebe90', '地層累重の法則', 'ちそうるいじゅうのほうそく', '地層は下にあるものほど古い', '【地学】地層が逆転していない場合に成り立つ。', 'romaji', 3, '地学基礎 > 移り変わる地球', 24),
  ('d7f13998-b918-59c5-b974-9bb47213e355', '9bb7b37e-4699-5b9a-a22f-a9ccb52ebe90', '黒点', 'こくてん', '太陽の表面に見える、周囲より温度の低い部分', '【地学】約 4000 ℃。数の増減は約 11 年周期。', 'romaji', 1, '地学基礎 > 宇宙の構成', 25)
on conflict (id) do update set set_id = excluded.set_id, display_text = excluded.display_text,
  reading_kana = excluded.reading_kana, prompt_hint = excluded.prompt_hint, explanation = excluded.explanation,
  input_type = excluded.input_type, difficulty = excluded.difficulty, unit = excluded.unit, sort_order = excluded.sort_order;
delete from public.questions where set_id = '9bb7b37e-4699-5b9a-a22f-a9ccb52ebe90' and id not in ('d44f04fd-2fd9-54d4-a7ef-7b952486fda1', '060128b3-8023-5d10-b0f9-96abe6459643', 'a049fcff-7895-5b31-9f69-82b291fc465f', '6957e574-a768-59bb-a192-f0acad4705a4', '228ab70c-625f-506f-a61b-f2a7866f7bfe', 'f9f2ec70-b831-5326-902a-703839e80487', '098d812b-fad4-5335-a9b3-bc4f732b3181', 'e8a4c4ca-fc40-51dd-a77f-c5bf658d7a6a', 'c15d2409-b5e6-5296-832e-2d5552e887e6', 'a2d18413-e9c0-53b0-99c3-0d16a1a464a2', 'c0ee1f65-3137-5955-a22c-21a1c06b4ffc', 'dea21ff6-cb38-5e49-9e28-5d1e2bb329de', '453a9345-fab9-5a7b-80e8-ebede3caec7d', 'c2101096-af44-5cff-8ee5-d87fdeed9020', '816975c8-ebb3-5500-9ce8-37708743ceec', '62536d91-951e-5811-b658-2354b195651d', 'b7159fa4-2d1c-5b96-ba84-7e9ddaddee83', 'b8dab350-3ebe-521e-a7ca-588c4d89f7d5', '05a38650-7c86-586e-80d8-f38669707a42', '7081c6a3-1756-5119-97b8-4d518e9817b6', 'f0d348f5-9e15-509e-9284-e6690d8c7aeb', 'c0ee6218-683e-51d9-8327-6c77fdd45e99', '00ed4073-747b-5c1d-92e6-171f4fdd9eff', '9dee6474-cb87-5fa1-8927-468b3ef357fd', '3d5fccb9-0e06-52a6-a914-03506bb4c5b1', 'd7f13998-b918-59c5-b974-9bb47213e355');

-- 政治・経済 基本用語（14問）
insert into public.question_sets (id, subject, title, description, is_public, is_official_test_pool, created_by)
values ('6776c1d3-151b-5ee6-9009-311f1a9e1eaf', 'social', '政治・経済 基本用語', '公共・政治経済の基本用語。', true, false, null)
on conflict (id) do update set subject = excluded.subject, title = excluded.title, description = excluded.description,
  is_public = excluded.is_public, is_official_test_pool = excluded.is_official_test_pool;
insert into public.questions (id, set_id, display_text, reading_kana, prompt_hint, explanation, input_type, difficulty, unit, sort_order) values
  ('ed52849b-4598-502b-83db-99185c0406a3', '6776c1d3-151b-5ee6-9009-311f1a9e1eaf', '三権分立', 'さんけんぶんりつ', '立法・行政・司法の権力を分け、互いに抑制させるしくみ', 'モンテスキューが『法の精神』で説いた。', 'romaji', 2, '政治・経済 > 民主政治と日本国憲法', 0),
  ('d502539a-86b6-5d3d-a57c-ea5f6647fdb5', '6776c1d3-151b-5ee6-9009-311f1a9e1eaf', '国民主権', 'こくみんしゅけん', '国の政治のあり方を最終的に決める力が国民にあること', '日本国憲法の三大原則の一つ。', 'romaji', 2, '政治・経済 > 民主政治と日本国憲法', 1),
  ('d5313da2-9239-5bbe-b9de-9cb08ed64497', '6776c1d3-151b-5ee6-9009-311f1a9e1eaf', '基本的人権', 'きほんてきじんけん', '人が生まれながらにもつ、侵すことのできない権利', '自由権・平等権・社会権・参政権・請求権など。', 'romaji', 3, '政治・経済 > 民主政治と日本国憲法', 2),
  ('dceff76b-da4e-5c85-877b-1cd5434d3071', '6776c1d3-151b-5ee6-9009-311f1a9e1eaf', '立憲主義', 'りっけんしゅぎ', '憲法によって国家権力を制限し、人権を守る考え方', '「法の支配」と深く結びつく。', 'romaji', 2, '政治・経済 > 民主政治と日本国憲法', 3),
  ('d776a161-c6d3-5a39-85c6-e567db140c2f', '6776c1d3-151b-5ee6-9009-311f1a9e1eaf', '違憲審査権', 'いけんしんさけん', '法律などが憲法に違反していないかを判断する権限', 'すべての裁判所がもつ。最高裁判所は「憲法の番人」と呼ばれる。', 'romaji', 2, '政治・経済 > 民主政治と日本国憲法', 4),
  ('ceca7a38-fad2-5fa1-a775-d8885d717882', '6776c1d3-151b-5ee6-9009-311f1a9e1eaf', '内閣不信任決議', 'ないかくふしんにんけつぎ', '衆議院が内閣を信任しないと議決すること', '可決されると、内閣は10日以内に衆議院を解散するか総辞職する。', 'romaji', 3, '政治・経済 > 民主政治と日本国憲法', 5),
  ('88ba0438-9f44-5f2a-809b-31dba938364c', '6776c1d3-151b-5ee6-9009-311f1a9e1eaf', '地方自治', 'ちほうじち', '地域の政治を住民の意思に基づいて行うこと', '「民主主義の学校」と呼ばれる（ブライス）。', 'romaji', 2, '政治・経済 > 民主政治と日本国憲法', 6),
  ('849ca515-cede-5587-bf29-9e9026aeb070', '6776c1d3-151b-5ee6-9009-311f1a9e1eaf', '選挙権', 'せんきょけん', '選挙で投票する権利', '2016年から18歳以上に引き下げられた。', 'romaji', 2, '政治・経済 > 民主政治と日本国憲法', 7),
  ('1704ca9f-9d24-57d1-9006-15abae04adbe', '6776c1d3-151b-5ee6-9009-311f1a9e1eaf', '公共の福祉', 'こうきょうのふくし', '社会全体の利益。人権どうしの衝突を調整する原理', '人権が制限される根拠として憲法に定められている。', 'romaji', 3, '政治・経済 > 民主政治と日本国憲法', 8),
  ('64de0ae1-dd67-5b9f-a6c8-cd58bfd0ecc6', '6776c1d3-151b-5ee6-9009-311f1a9e1eaf', '需要と供給', 'じゅようときょうきゅう', '買いたい量と売りたい量。その一致で価格が決まる', '需要曲線と供給曲線の交点が均衡価格。', 'romaji', 3, '政治・経済 > 経済のしくみ', 9),
  ('7a94f775-1d0c-5ca4-b5ae-9eef0ac8f2aa', '6776c1d3-151b-5ee6-9009-311f1a9e1eaf', '国内総生産', 'こくないそうせいさん', '一定期間に国内で生み出された付加価値の合計（GDP）', '経済規模の代表的な指標。', 'romaji', 3, '政治・経済 > 経済のしくみ', 10),
  ('72d7dc5a-3eed-54ec-9120-ee743ebb7bc1', '6776c1d3-151b-5ee6-9009-311f1a9e1eaf', '累進課税', 'るいしんかぜい', '所得が高いほど税率が高くなるしくみ', '所得の再分配の機能をもつ。', 'romaji', 2, '政治・経済 > 経済のしくみ', 11),
  ('cdcd2620-a4a7-50cc-8d5b-fd7b60711f51', '6776c1d3-151b-5ee6-9009-311f1a9e1eaf', '社会保障', 'しゃかいほしょう', '病気・老齢・失業などの生活上の困難を社会全体で支える制度', '社会保険・公的扶助・社会福祉・公衆衛生の4つが柱。', 'romaji', 2, '政治・経済 > 経済のしくみ', 12),
  ('0fff06b8-c2ba-571b-a9b6-f57327d36f05', '6776c1d3-151b-5ee6-9009-311f1a9e1eaf', '為替相場', 'かわせそうば', '異なる通貨を交換するときの比率', '1ドル=100円が120円になるのは円安。', 'romaji', 2, '政治・経済 > 経済のしくみ', 13)
on conflict (id) do update set set_id = excluded.set_id, display_text = excluded.display_text,
  reading_kana = excluded.reading_kana, prompt_hint = excluded.prompt_hint, explanation = excluded.explanation,
  input_type = excluded.input_type, difficulty = excluded.difficulty, unit = excluded.unit, sort_order = excluded.sort_order;
delete from public.questions where set_id = '6776c1d3-151b-5ee6-9009-311f1a9e1eaf' and id not in ('ed52849b-4598-502b-83db-99185c0406a3', 'd502539a-86b6-5d3d-a57c-ea5f6647fdb5', 'd5313da2-9239-5bbe-b9de-9cb08ed64497', 'dceff76b-da4e-5c85-877b-1cd5434d3071', 'd776a161-c6d3-5a39-85c6-e567db140c2f', 'ceca7a38-fad2-5fa1-a775-d8885d717882', '88ba0438-9f44-5f2a-809b-31dba938364c', '849ca515-cede-5587-bf29-9e9026aeb070', '1704ca9f-9d24-57d1-9006-15abae04adbe', '64de0ae1-dd67-5b9f-a6c8-cd58bfd0ecc6', '7a94f775-1d0c-5ca4-b5ae-9eef0ac8f2aa', '72d7dc5a-3eed-54ec-9120-ee743ebb7bc1', 'cdcd2620-a4a7-50cc-8d5b-fd7b60711f51', '0fff06b8-c2ba-571b-a9b6-f57327d36f05');

-- 日本史 用語・年号（18問）
insert into public.question_sets (id, subject, title, description, is_public, is_official_test_pool, created_by)
values ('59759b98-e646-582b-86e4-bc2a6b535e1c', 'social', '日本史 用語・年号', '日本史の重要用語と年号。年号は数字キーで入力します。', true, false, null)
on conflict (id) do update set subject = excluded.subject, title = excluded.title, description = excluded.description,
  is_public = excluded.is_public, is_official_test_pool = excluded.is_official_test_pool;
insert into public.questions (id, set_id, display_text, reading_kana, prompt_hint, explanation, input_type, difficulty, unit, sort_order) values
  ('b790b634-d107-5a50-8e02-b30ec8f8ec32', '59759b98-e646-582b-86e4-bc2a6b535e1c', '大化の改新', 'たいかのかいしん', '645年、中大兄皇子と中臣鎌足が始めた政治改革', '蘇我氏を倒し（乙巳の変）、天皇中心の国家づくりを進めた。', 'romaji', 2, '日本史探究 > 古代', 0),
  ('27c263da-9fc2-5e8d-aba0-cd8b1fe97d82', '59759b98-e646-582b-86e4-bc2a6b535e1c', '墾田永年私財法', 'こんでんえいねんしざいほう', '743年、開墾した土地の永久私有を認めた法', '荘園が生まれるきっかけとなった。', 'romaji', 3, '日本史探究 > 古代', 1),
  ('8d245d1f-ea4b-528c-a2ee-fc98719450aa', '59759b98-e646-582b-86e4-bc2a6b535e1c', '摂関政治', 'せっかんせいじ', '藤原氏が摂政・関白として行った政治', '11世紀前半の藤原道長・頼通のときに全盛となった。', 'romaji', 2, '日本史探究 > 古代', 2),
  ('60ea1816-222c-5ed6-a0ff-49d63919e192', '59759b98-e646-582b-86e4-bc2a6b535e1c', '御成敗式目', 'ごせいばいしきもく', '1232年、北条泰時が定めた武家の法', '貞永式目ともいう。最初の武家法。', 'romaji', 3, '日本史探究 > 中世', 3),
  ('90eb9c31-ea41-58a8-a9ac-6c4d4295dbf6', '59759b98-e646-582b-86e4-bc2a6b535e1c', '応仁の乱', 'おうにんのらん', '1467年に始まった、京都を中心とする大乱', '将軍のあとつぎ問題などが原因。戦国時代の始まりとされる。', 'romaji', 2, '日本史探究 > 中世', 4),
  ('dc0286e1-b520-5ba7-81ee-72cabcb38733', '59759b98-e646-582b-86e4-bc2a6b535e1c', '楽市楽座', 'らくいちらくざ', '市場の税を免除し、座の特権を廃止した政策', '織田信長が安土城下などで行った。', 'romaji', 2, '日本史探究 > 近世', 5),
  ('e8db968c-b7f1-5309-a565-296d6daefd5b', '59759b98-e646-582b-86e4-bc2a6b535e1c', '関ヶ原の戦い', 'せきがはらのたたかい', '1600年、徳川家康が石田三成らを破った戦い', '「天下分け目の戦い」と呼ばれる。', 'romaji', 3, '日本史探究 > 近世', 6),
  ('d330cf44-ec62-5d22-a9b3-926056d56342', '59759b98-e646-582b-86e4-bc2a6b535e1c', '参勤交代', 'さんきんこうたい', '大名に江戸と領地を1年おきに往復させた制度', '1635年、徳川家光が武家諸法度で制度化した。', 'romaji', 2, '日本史探究 > 近世', 7),
  ('e2808153-7b09-5fe3-92ed-ad8b4acba08d', '59759b98-e646-582b-86e4-bc2a6b535e1c', '明治維新', 'めいじいしん', '江戸幕府の滅亡から始まる近代国家形成の改革', '廃藩置県・学制・徴兵令・地租改正などが行われた。', 'romaji', 2, '日本史探究 > 近現代', 8),
  ('c021cfca-222d-523e-a30e-fad8dccc95dd', '59759b98-e646-582b-86e4-bc2a6b535e1c', '大日本帝国憲法', 'だいにほんていこくけんぽう', '1889年に発布された、天皇が定めた欽定憲法', '伊藤博文らがドイツ（プロイセン）の憲法を参考に起草した。', 'romaji', 3, '日本史探究 > 近現代', 9),
  ('1fba039f-8f6f-5b0d-a266-122971a23e82', '59759b98-e646-582b-86e4-bc2a6b535e1c', '産業革命', 'さんぎょうかくめい', '機械の発明による生産と社会の大きな変化', '18世紀後半のイギリスで始まった。', 'romaji', 3, '日本史探究 > 近現代', 10),
  ('4704e472-731f-53d2-a286-644f8c4d8418', '59759b98-e646-582b-86e4-bc2a6b535e1c', '第一次世界大戦', 'だいいちじせかいたいせん', '1914年に始まった世界規模の戦争', 'サラエボ事件をきっかけに始まった。', 'romaji', 3, '日本史探究 > 近現代', 11),
  ('f6b72076-be37-5c4c-9e9a-14b90fa86a58', '59759b98-e646-582b-86e4-bc2a6b535e1c', 'ポツダム宣言', 'ぽつだむせんげん', '1945年、日本に無条件降伏を求めた宣言', '日本は1945年8月14日に受諾を決定した。', 'romaji', 2, '日本史探究 > 近現代', 12),
  ('5eca6dcc-3e44-561f-b619-eff2de899b55', '59759b98-e646-582b-86e4-bc2a6b535e1c', '日本国憲法', 'にほんこくけんぽう', '1946年11月3日公布、1947年5月3日施行', '国民主権・基本的人権の尊重・平和主義が三大原則。', 'romaji', 3, '日本史探究 > 近現代', 13),
  ('29253957-4a9d-5f34-9c1c-72410ee2c1b6', '59759b98-e646-582b-86e4-bc2a6b535e1c', '1543年 鉄砲伝来', '1543ねんてっぽうでんらい', '種子島に漂着したポルトガル人が鉄砲を伝えた', '戦い方や城のつくりを大きく変えた。', 'romaji', 4, '日本史探究 > 年号', 14),
  ('7291d434-933d-50aa-83c9-baf4a77eb415', '59759b98-e646-582b-86e4-bc2a6b535e1c', '1603年 江戸幕府の成立', '1603ねんえどばくふのせいりつ', '徳川家康が征夷大将軍に任じられた', '以後、約260年続いた。', 'romaji', 4, '日本史探究 > 年号', 15),
  ('6048fc55-487d-5284-803d-8d6395524f36', '59759b98-e646-582b-86e4-bc2a6b535e1c', '1853年 ペリー来航', '1853ねんぺりーらいこう', 'アメリカの使節が浦賀に来航し、開国を求めた', '翌1854年に日米和親条約が結ばれた。', 'romaji', 3, '日本史探究 > 年号', 16),
  ('e596f99c-fe48-54aa-9121-3b2e148f800b', '59759b98-e646-582b-86e4-bc2a6b535e1c', '1951年 サンフランシスコ平和条約', '1951ねんさんふらんしすこへいわじょうやく', '日本が独立を回復した条約', '同日、日米安全保障条約も結ばれた。条約の発効は1952年。', 'romaji', 5, '日本史探究 > 年号', 17)
on conflict (id) do update set set_id = excluded.set_id, display_text = excluded.display_text,
  reading_kana = excluded.reading_kana, prompt_hint = excluded.prompt_hint, explanation = excluded.explanation,
  input_type = excluded.input_type, difficulty = excluded.difficulty, unit = excluded.unit, sort_order = excluded.sort_order;
delete from public.questions where set_id = '59759b98-e646-582b-86e4-bc2a6b535e1c' and id not in ('b790b634-d107-5a50-8e02-b30ec8f8ec32', '27c263da-9fc2-5e8d-aba0-cd8b1fe97d82', '8d245d1f-ea4b-528c-a2ee-fc98719450aa', '60ea1816-222c-5ed6-a0ff-49d63919e192', '90eb9c31-ea41-58a8-a9ac-6c4d4295dbf6', 'dc0286e1-b520-5ba7-81ee-72cabcb38733', 'e8db968c-b7f1-5309-a565-296d6daefd5b', 'd330cf44-ec62-5d22-a9b3-926056d56342', 'e2808153-7b09-5fe3-92ed-ad8b4acba08d', 'c021cfca-222d-523e-a30e-fad8dccc95dd', '1fba039f-8f6f-5b0d-a266-122971a23e82', '4704e472-731f-53d2-a286-644f8c4d8418', 'f6b72076-be37-5c4c-9e9a-14b90fa86a58', '5eca6dcc-3e44-561f-b619-eff2de899b55', '29253957-4a9d-5f34-9c1c-72410ee2c1b6', '7291d434-933d-50aa-83c9-baf4a77eb415', '6048fc55-487d-5284-803d-8d6395524f36', 'e596f99c-fe48-54aa-9121-3b2e148f800b');

-- 評価テスト出題プール（英語）（20問）
insert into public.question_sets (id, subject, title, description, is_public, is_official_test_pool, created_by)
values ('e65e9c9b-c939-5b0a-832d-f9e5a30ca5b2', 'english', '評価テスト出題プール（英語）', '評価テスト専用。受験ごとに難易度・入力種別が均等になるよう抽出して出題します。', false, true, null)
on conflict (id) do update set subject = excluded.subject, title = excluded.title, description = excluded.description,
  is_public = excluded.is_public, is_official_test_pool = excluded.is_official_test_pool;
insert into public.questions (id, set_id, display_text, reading_kana, prompt_hint, explanation, input_type, difficulty, unit, sort_order) values
  ('e801bd26-d6cc-561d-ac92-f8b7804178a7', 'e65e9c9b-c939-5b0a-832d-f9e5a30ca5b2', 'book', null, null, null, 'english', 1, null, 0),
  ('7a56612a-5526-55ac-87f7-1ebee0dde329', 'e65e9c9b-c939-5b0a-832d-f9e5a30ca5b2', 'school', null, null, null, 'english', 1, null, 1),
  ('cbcd1203-ea93-5969-8212-bb3e6695f9ec', 'e65e9c9b-c939-5b0a-832d-f9e5a30ca5b2', 'library', null, null, null, 'english', 1, null, 2),
  ('75800007-4227-5fec-ae9c-8adbdffe1e61', 'e65e9c9b-c939-5b0a-832d-f9e5a30ca5b2', 'environment', null, null, null, 'english', 2, null, 3),
  ('5c2c823d-97d8-59e2-a7ae-d0a88df8eecf', 'e65e9c9b-c939-5b0a-832d-f9e5a30ca5b2', 'I am a student.', null, null, null, 'english', 2, null, 4),
  ('18c13334-ee03-5fa2-9cf4-1062676f7494', 'e65e9c9b-c939-5b0a-832d-f9e5a30ca5b2', 'She plays the piano.', null, null, null, 'english', 3, null, 5),
  ('08cf5df5-b308-5524-9582-a4e0c09446fb', 'e65e9c9b-c939-5b0a-832d-f9e5a30ca5b2', 'How are you today?', null, null, null, 'english', 3, null, 6),
  ('37559088-bc98-5662-b2fe-a5e69d16be7f', 'e65e9c9b-c939-5b0a-832d-f9e5a30ca5b2', 'I have been to Kyoto twice.', null, null, null, 'english', 4, null, 7),
  ('ea47d55a-17dc-5a4f-b221-158ea129d100', 'e65e9c9b-c939-5b0a-832d-f9e5a30ca5b2', 'English is spoken in many countries.', null, null, null, 'english', 4, null, 8),
  ('acd27c08-b68c-5bf6-a5e1-98f2da5400e4', 'e65e9c9b-c939-5b0a-832d-f9e5a30ca5b2', 'What do you want to be in the future?', null, null, null, 'english', 4, null, 9),
  ('fe5ada5d-8f74-5a86-b696-2b89a450fe25', 'e65e9c9b-c939-5b0a-832d-f9e5a30ca5b2', 'If it rains tomorrow, I will stay home.', null, null, null, 'english', 4, null, 10),
  ('aad8e2fd-3a01-588e-85a8-194106429e6a', 'e65e9c9b-c939-5b0a-832d-f9e5a30ca5b2', 'The man who is talking with Ken is my father.', null, null, null, 'english', 5, null, 11),
  ('e12bc3c5-65e8-5bc0-9a5b-0dd2bc640d73', 'e65e9c9b-c939-5b0a-832d-f9e5a30ca5b2', 'I wish I could speak French as well as you.', null, null, null, 'english', 5, null, 12),
  ('43d6e5d6-f8f6-50ce-b60f-5f194d116927', 'e65e9c9b-c939-5b0a-832d-f9e5a30ca5b2', 'It is important for us to protect the environment.', null, null, null, 'english', 5, null, 13),
  ('4d7f2e46-6fc1-5363-a51d-de8d630aff32', 'e65e9c9b-c939-5b0a-832d-f9e5a30ca5b2', 'She has been studying English since she was ten years old.', null, null, null, 'english', 5, null, 14),
  ('4372808d-98b8-58b6-a9ff-aa9b59ecfa83', 'e65e9c9b-c939-5b0a-832d-f9e5a30ca5b2', '単語', 'たんご', null, null, 'romaji', 1, null, 15),
  ('e2b05c45-ca12-5763-a9aa-746c62d9cee3', 'e65e9c9b-c939-5b0a-832d-f9e5a30ca5b2', '関係代名詞', 'かんけいだいめいし', null, null, 'romaji', 3, null, 16),
  ('104860e2-dfaf-51c5-8d7d-7cf12167bec0', 'e65e9c9b-c939-5b0a-832d-f9e5a30ca5b2', '現在完了形', 'げんざいかんりょうけい', null, null, 'romaji', 3, null, 17),
  ('26a7a685-3718-5129-b443-9c455c7a837c', 'e65e9c9b-c939-5b0a-832d-f9e5a30ca5b2', '受動態は過去分詞を使う。', 'じゅどうたいはかこぶんしをつかう。', null, null, 'romaji', 4, null, 18),
  ('9dac32fc-825e-5be9-8d5b-6cceb968b82b', 'e65e9c9b-c939-5b0a-832d-f9e5a30ca5b2', '英文を読むときは主語と動詞を探す。', 'えいぶんをよむときはしゅごとどうしをさがす。', null, null, 'romaji', 5, null, 19)
on conflict (id) do update set set_id = excluded.set_id, display_text = excluded.display_text,
  reading_kana = excluded.reading_kana, prompt_hint = excluded.prompt_hint, explanation = excluded.explanation,
  input_type = excluded.input_type, difficulty = excluded.difficulty, unit = excluded.unit, sort_order = excluded.sort_order;
delete from public.questions where set_id = 'e65e9c9b-c939-5b0a-832d-f9e5a30ca5b2' and id not in ('e801bd26-d6cc-561d-ac92-f8b7804178a7', '7a56612a-5526-55ac-87f7-1ebee0dde329', 'cbcd1203-ea93-5969-8212-bb3e6695f9ec', '75800007-4227-5fec-ae9c-8adbdffe1e61', '5c2c823d-97d8-59e2-a7ae-d0a88df8eecf', '18c13334-ee03-5fa2-9cf4-1062676f7494', '08cf5df5-b308-5524-9582-a4e0c09446fb', '37559088-bc98-5662-b2fe-a5e69d16be7f', 'ea47d55a-17dc-5a4f-b221-158ea129d100', 'acd27c08-b68c-5bf6-a5e1-98f2da5400e4', 'fe5ada5d-8f74-5a86-b696-2b89a450fe25', 'aad8e2fd-3a01-588e-85a8-194106429e6a', 'e12bc3c5-65e8-5bc0-9a5b-0dd2bc640d73', '43d6e5d6-f8f6-50ce-b60f-5f194d116927', '4d7f2e46-6fc1-5363-a51d-de8d630aff32', '4372808d-98b8-58b6-a9ff-aa9b59ecfa83', 'e2b05c45-ca12-5763-a9aa-746c62d9cee3', '104860e2-dfaf-51c5-8d7d-7cf12167bec0', '26a7a685-3718-5129-b443-9c455c7a837c', '9dac32fc-825e-5be9-8d5b-6cceb968b82b');

-- 評価テスト出題プール（情報）（20問）
insert into public.question_sets (id, subject, title, description, is_public, is_official_test_pool, created_by)
values ('443166d6-6135-5e51-b5c3-01c6f92615f9', 'info', '評価テスト出題プール（情報）', '評価テスト専用。受験ごとに難易度・入力種別が均等になるよう抽出して出題します。', false, true, null)
on conflict (id) do update set subject = excluded.subject, title = excluded.title, description = excluded.description,
  is_public = excluded.is_public, is_official_test_pool = excluded.is_official_test_pool;
insert into public.questions (id, set_id, display_text, reading_kana, prompt_hint, explanation, input_type, difficulty, unit, sort_order) values
  ('59f73dcd-ccb6-5aca-8077-2e7de51ffac0', '443166d6-6135-5e51-b5c3-01c6f92615f9', '情報', 'じょうほう', null, null, 'romaji', 2, null, 0),
  ('76ff9409-3c7e-5ca1-a90b-6daf4a465c53', '443166d6-6135-5e51-b5c3-01c6f92615f9', '暗号化', 'あんごうか', null, null, 'romaji', 2, null, 1),
  ('c3ce962b-830f-5af8-b93d-edb68abf99a5', '443166d6-6135-5e51-b5c3-01c6f92615f9', '二進法', 'にしんほう', null, null, 'romaji', 2, null, 2),
  ('2be3ccb4-a502-54b8-b68d-34252134bb83', '443166d6-6135-5e51-b5c3-01c6f92615f9', '著作権', 'ちょさくけん', null, null, 'romaji', 2, null, 3),
  ('78c91dbb-ca2e-5072-9b0e-e0533b845f6f', '443166d6-6135-5e51-b5c3-01c6f92615f9', '個人情報', 'こじんじょうほう', null, null, 'romaji', 2, null, 4),
  ('4c60397f-70c6-5bdd-863a-c28cb51e3cef', '443166d6-6135-5e51-b5c3-01c6f92615f9', '情報モラル', 'じょうほうもらる', null, null, 'romaji', 2, null, 5),
  ('7ea3a4d7-c767-5cdc-98aa-2d91501d05f8', '443166d6-6135-5e51-b5c3-01c6f92615f9', '変数に値を代入する。', 'へんすうにあたいをだいにゅうする。', null, null, 'romaji', 4, null, 6),
  ('1cc8bd1e-bceb-5144-b7a7-ba782d84a2b1', '443166d6-6135-5e51-b5c3-01c6f92615f9', 'パスワードは他人に教えない。', 'ぱすわーどはたにんにおしえない。', null, null, 'romaji', 4, null, 7),
  ('16cdc3af-6509-5b26-905d-ba276dc7a4ea', '443166d6-6135-5e51-b5c3-01c6f92615f9', 'アルゴリズムは問題を解く手順である。', 'あるごりずむはもんだいをとくてじゅんである。', null, null, 'romaji', 5, null, 8),
  ('6b6df14a-2ac0-5ca4-9420-1c25e8c0df0d', '443166d6-6135-5e51-b5c3-01c6f92615f9', 'データを可視化すると傾向がわかりやすい。', 'でーたをかしかするとけいこうがわかりやすい。', null, null, 'romaji', 5, null, 9),
  ('c944264e-6e71-5f69-a4df-3ad02131caa9', '443166d6-6135-5e51-b5c3-01c6f92615f9', '情報セキュリティの三要素は機密性・完全性・可用性である。', 'じょうほうせきゅりてぃのさんようそはきみつせい・かんぜんせい・かようせいである。', null, null, 'romaji', 5, null, 10),
  ('60b71d04-8c98-53be-9e59-ea89dff2cddc', '443166d6-6135-5e51-b5c3-01c6f92615f9', 'CPU', null, null, null, 'english', 1, null, 11),
  ('ed724092-9816-5cc2-8793-5d6d2dc254e7', '443166d6-6135-5e51-b5c3-01c6f92615f9', 'HTTP', null, null, null, 'english', 1, null, 12),
  ('22467200-764c-5137-9564-87afdc5eecde', '443166d6-6135-5e51-b5c3-01c6f92615f9', 'binary', null, null, null, 'english', 1, null, 13),
  ('648f3b47-d53f-539c-aaf7-019f5bb5c7e3', '443166d6-6135-5e51-b5c3-01c6f92615f9', 'algorithm', null, null, null, 'english', 2, null, 14),
  ('3b8bebb3-7fab-5e2f-9601-da8572d78b27', '443166d6-6135-5e51-b5c3-01c6f92615f9', 'x = x + 1', null, null, null, 'english', 2, null, 15),
  ('20a8dd74-9e49-56d3-b01c-91f72c2e537a', '443166d6-6135-5e51-b5c3-01c6f92615f9', 'print("Hello")', null, null, null, 'english', 2, null, 16),
  ('50244573-8288-547f-8e25-e7a04d6e7c87', '443166d6-6135-5e51-b5c3-01c6f92615f9', 'for i in range(10):', null, null, null, 'english', 3, null, 17),
  ('bd32959a-b777-5aa1-9185-4e8f6d574068', '443166d6-6135-5e51-b5c3-01c6f92615f9', 'https://example.com/index.html', null, null, null, 'english', 4, null, 18),
  ('5823f738-b45c-599e-843e-5ba8f9513918', '443166d6-6135-5e51-b5c3-01c6f92615f9', 'The Internet connects computers around the world.', null, null, null, 'english', 5, null, 19)
on conflict (id) do update set set_id = excluded.set_id, display_text = excluded.display_text,
  reading_kana = excluded.reading_kana, prompt_hint = excluded.prompt_hint, explanation = excluded.explanation,
  input_type = excluded.input_type, difficulty = excluded.difficulty, unit = excluded.unit, sort_order = excluded.sort_order;
delete from public.questions where set_id = '443166d6-6135-5e51-b5c3-01c6f92615f9' and id not in ('59f73dcd-ccb6-5aca-8077-2e7de51ffac0', '76ff9409-3c7e-5ca1-a90b-6daf4a465c53', 'c3ce962b-830f-5af8-b93d-edb68abf99a5', '2be3ccb4-a502-54b8-b68d-34252134bb83', '78c91dbb-ca2e-5072-9b0e-e0533b845f6f', '4c60397f-70c6-5bdd-863a-c28cb51e3cef', '7ea3a4d7-c767-5cdc-98aa-2d91501d05f8', '1cc8bd1e-bceb-5144-b7a7-ba782d84a2b1', '16cdc3af-6509-5b26-905d-ba276dc7a4ea', '6b6df14a-2ac0-5ca4-9420-1c25e8c0df0d', 'c944264e-6e71-5f69-a4df-3ad02131caa9', '60b71d04-8c98-53be-9e59-ea89dff2cddc', 'ed724092-9816-5cc2-8793-5d6d2dc254e7', '22467200-764c-5137-9564-87afdc5eecde', '648f3b47-d53f-539c-aaf7-019f5bb5c7e3', '3b8bebb3-7fab-5e2f-9601-da8572d78b27', '20a8dd74-9e49-56d3-b01c-91f72c2e537a', '50244573-8288-547f-8e25-e7a04d6e7c87', 'bd32959a-b777-5aa1-9185-4e8f6d574068', '5823f738-b45c-599e-843e-5ba8f9513918');

-- 評価テスト出題プール（国語）（20問）
insert into public.question_sets (id, subject, title, description, is_public, is_official_test_pool, created_by)
values ('ab1a38ac-78fd-5f25-8e67-ff093c613569', 'japanese', '評価テスト出題プール（国語）', '評価テスト専用。受験ごとに難易度・入力種別が均等になるよう抽出して出題します。', false, true, null)
on conflict (id) do update set subject = excluded.subject, title = excluded.title, description = excluded.description,
  is_public = excluded.is_public, is_official_test_pool = excluded.is_official_test_pool;
insert into public.questions (id, set_id, display_text, reading_kana, prompt_hint, explanation, input_type, difficulty, unit, sort_order) values
  ('75b268db-010e-5826-ac90-f8dff226334e', 'ab1a38ac-78fd-5f25-8e67-ff093c613569', '推敲', 'すいこう', null, null, 'romaji', 1, null, 0),
  ('190e5bb3-f04d-5415-9a87-093b37dc41ac', 'ab1a38ac-78fd-5f25-8e67-ff093c613569', '矛盾', 'むじゅん', null, null, 'romaji', 1, null, 1),
  ('584b61e5-b990-5d6b-a68d-72670beb9cb4', 'ab1a38ac-78fd-5f25-8e67-ff093c613569', '比喩', 'ひゆ', null, null, 'romaji', 1, null, 2),
  ('4612e864-5ebc-519a-8f8b-34d172ebcc84', 'ab1a38ac-78fd-5f25-8e67-ff093c613569', '逆説', 'ぎゃくせつ', null, null, 'romaji', 2, null, 3),
  ('5bf3c625-ee3b-586b-ba9e-2ac5a17c988d', 'ab1a38ac-78fd-5f25-8e67-ff093c613569', '擬人法', 'ぎじんほう', null, null, 'romaji', 2, null, 4),
  ('c96e6f76-8d55-5c88-82cc-cb3abb73c4ad', 'ab1a38ac-78fd-5f25-8e67-ff093c613569', '体言止め', 'たいげんどめ', null, null, 'romaji', 2, null, 5),
  ('c4fa69b6-3e81-57a3-90df-fa37017b790d', 'ab1a38ac-78fd-5f25-8e67-ff093c613569', '枕草子', 'まくらのそうし', null, null, 'romaji', 2, null, 6),
  ('f20454b6-e244-57ee-8b16-2577b5cd0958', 'ab1a38ac-78fd-5f25-8e67-ff093c613569', '羅生門', 'らしょうもん', null, null, 'romaji', 2, null, 7),
  ('cbad2a74-4a2e-5e9f-919c-dfbe7f9295b6', 'ab1a38ac-78fd-5f25-8e67-ff093c613569', '春はあけぼの', 'はるはあけぼの', null, null, 'romaji', 2, null, 8),
  ('f7073447-3ff1-5c54-85a5-7ea09270905f', 'ab1a38ac-78fd-5f25-8e67-ff093c613569', '情けは人のためならず', 'なさけはひとのためならず', null, null, 'romaji', 3, null, 9),
  ('0c3fd2ec-71a5-5411-b085-9e196c32a6ec', 'ab1a38ac-78fd-5f25-8e67-ff093c613569', '今日は雨が降っている。', 'きょうはあめがふっている。', null, null, 'romaji', 3, null, 10),
  ('a6686174-3d25-5af3-a120-dad421e6b021', 'ab1a38ac-78fd-5f25-8e67-ff093c613569', '人は考える葦である。', 'ひとはかんがえるあしである。', null, null, 'romaji', 4, null, 11),
  ('6299ea9a-2ab0-57da-a3ed-51478b8a0ec1', 'ab1a38ac-78fd-5f25-8e67-ff093c613569', '祇園精舎の鐘の声', 'ぎをんしやうじやのかねのこゑ', null, null, 'romaji', 4, null, 12),
  ('4e2ddd0e-b4a9-5770-9ec8-c99520fbd7df', 'ab1a38ac-78fd-5f25-8e67-ff093c613569', '筆者の主張と根拠を区別して読む。', 'ひっしゃのしゅちょうとこんきょをくべつしてよむ。', null, null, 'romaji', 5, null, 13),
  ('cf68f420-8937-5b66-9ae1-a0eb6fc289d0', 'ab1a38ac-78fd-5f25-8e67-ff093c613569', '言葉は思考を形づくる道具である。', 'ことばはしこうをかたちづくるどうぐである。', null, null, 'romaji', 5, null, 14),
  ('5e9c84eb-d70d-5b26-b248-9794da98ccee', 'ab1a38ac-78fd-5f25-8e67-ff093c613569', '近代化は人々の生活を大きく変えた。', 'きんだいかはひとびとのせいかつをおおきくかえた。', null, null, 'romaji', 5, null, 15),
  ('20795874-3607-57e7-a931-61ee42f5733a', 'ab1a38ac-78fd-5f25-8e67-ff093c613569', '今は昔、竹取の翁といふ者ありけり。', 'いまはむかし、たけとりのおきなといふものありけり。', null, null, 'romaji', 5, null, 16),
  ('a51558f3-8d2f-5780-824a-73390355bb5c', 'ab1a38ac-78fd-5f25-8e67-ff093c613569', 'ゆく河の流れは絶えずして、しかももとの水にあらず。', 'ゆくかはのながれはたえずして、しかももとのみづにあらず。', null, null, 'romaji', 5, null, 17),
  ('804cc5cb-c885-5567-b247-7660680c8f4c', 'ab1a38ac-78fd-5f25-8e67-ff093c613569', '文章の要旨を百字以内でまとめなさい。', 'ぶんしょうのようしをひゃくじいないでまとめなさい。', null, null, 'romaji', 5, null, 18),
  ('ba0b8282-dff3-53ab-bf8f-134829ce7f5e', 'ab1a38ac-78fd-5f25-8e67-ff093c613569', '論理的に考える力は、すべての教科の土台になる。', 'ろんりてきにかんがえるちからは、すべてのきょうかのどだいになる。', null, null, 'romaji', 5, null, 19)
on conflict (id) do update set set_id = excluded.set_id, display_text = excluded.display_text,
  reading_kana = excluded.reading_kana, prompt_hint = excluded.prompt_hint, explanation = excluded.explanation,
  input_type = excluded.input_type, difficulty = excluded.difficulty, unit = excluded.unit, sort_order = excluded.sort_order;
delete from public.questions where set_id = 'ab1a38ac-78fd-5f25-8e67-ff093c613569' and id not in ('75b268db-010e-5826-ac90-f8dff226334e', '190e5bb3-f04d-5415-9a87-093b37dc41ac', '584b61e5-b990-5d6b-a68d-72670beb9cb4', '4612e864-5ebc-519a-8f8b-34d172ebcc84', '5bf3c625-ee3b-586b-ba9e-2ac5a17c988d', 'c96e6f76-8d55-5c88-82cc-cb3abb73c4ad', 'c4fa69b6-3e81-57a3-90df-fa37017b790d', 'f20454b6-e244-57ee-8b16-2577b5cd0958', 'cbad2a74-4a2e-5e9f-919c-dfbe7f9295b6', 'f7073447-3ff1-5c54-85a5-7ea09270905f', '0c3fd2ec-71a5-5411-b085-9e196c32a6ec', 'a6686174-3d25-5af3-a120-dad421e6b021', '6299ea9a-2ab0-57da-a3ed-51478b8a0ec1', '4e2ddd0e-b4a9-5770-9ec8-c99520fbd7df', 'cf68f420-8937-5b66-9ae1-a0eb6fc289d0', '5e9c84eb-d70d-5b26-b248-9794da98ccee', '20795874-3607-57e7-a931-61ee42f5733a', 'a51558f3-8d2f-5780-824a-73390355bb5c', '804cc5cb-c885-5567-b247-7660680c8f4c', 'ba0b8282-dff3-53ab-bf8f-134829ce7f5e');

-- 評価テスト出題プール（数学）（21問）
insert into public.question_sets (id, subject, title, description, is_public, is_official_test_pool, created_by)
values ('cdbe59df-bd00-5239-a3a7-406b5701093a', 'math', '評価テスト出題プール（数学）', '評価テスト専用。受験ごとに難易度・入力種別が均等になるよう抽出して出題します。', false, true, null)
on conflict (id) do update set subject = excluded.subject, title = excluded.title, description = excluded.description,
  is_public = excluded.is_public, is_official_test_pool = excluded.is_official_test_pool;
insert into public.questions (id, set_id, display_text, reading_kana, prompt_hint, explanation, input_type, difficulty, unit, sort_order) values
  ('f90ffae7-2778-5a88-b470-7248f10289d8', 'cdbe59df-bd00-5239-a3a7-406b5701093a', '素数', 'そすう', null, null, 'romaji', 1, null, 0),
  ('752a3683-6b35-58e7-b922-3179506c42ed', 'cdbe59df-bd00-5239-a3a7-406b5701093a', '関数', 'かんすう', null, null, 'romaji', 1, null, 1),
  ('c2b06c23-2681-5b27-9268-acb263a97ef5', 'cdbe59df-bd00-5239-a3a7-406b5701093a', '微分', 'びぶん', null, null, 'romaji', 1, null, 2),
  ('6630ac13-3ed8-5a2a-9cb8-0adf177d4e33', 'cdbe59df-bd00-5239-a3a7-406b5701093a', '積分', 'せきぶん', null, null, 'romaji', 1, null, 3),
  ('562c0311-f9c7-528f-b5c8-96db517a0cca', 'cdbe59df-bd00-5239-a3a7-406b5701093a', '余弦定理', 'よげんていり', null, null, 'romaji', 2, null, 4),
  ('18aa3a2f-5c46-57e9-b1ac-ef74d5bad2b3', 'cdbe59df-bd00-5239-a3a7-406b5701093a', '二次方程式', 'にじほうていしき', null, null, 'romaji', 2, null, 5),
  ('2b7189b7-e42d-59fc-84c9-a081ded8ca57', 'cdbe59df-bd00-5239-a3a7-406b5701093a', '等差数列', 'とうさすうれつ', null, null, 'romaji', 2, null, 6),
  ('a2239118-4fdc-584f-851d-c929b06a2417', 'cdbe59df-bd00-5239-a3a7-406b5701093a', '条件付き確率', 'じょうけんつきかくりつ', null, null, 'romaji', 3, null, 7),
  ('8f78c0fd-e700-5129-a172-e7d8f3e551bc', 'cdbe59df-bd00-5239-a3a7-406b5701093a', '三角形の内角の和', 'さんかくけいのないかくのわ', null, null, 'romaji', 3, null, 8),
  ('2f7cc804-7770-5a1c-8d50-af9600d890c1', 'cdbe59df-bd00-5239-a3a7-406b5701093a', '二次関数の頂点を求める。', 'にじかんすうのちょうてんをもとめる。', null, null, 'romaji', 4, null, 9),
  ('46d374ef-637c-51c0-b7e1-264b9bc0c626', 'cdbe59df-bd00-5239-a3a7-406b5701093a', '円周率はおよそ三・一四である。', 'えんしゅうりつはおよそさん・いちよんである。', null, null, 'romaji', 5, null, 10),
  ('a31f0373-1a61-54d1-8abb-68ce9e678122', 'cdbe59df-bd00-5239-a3a7-406b5701093a', '相加平均は相乗平均以上である。', 'そうかへいきんはそうじょうへいきんいじょうである。', null, null, 'romaji', 5, null, 11),
  ('02760514-8883-59e6-bbc9-2239db282774', 'cdbe59df-bd00-5239-a3a7-406b5701093a', '指数関数のグラフは常にx軸より上にある。', 'しすうかんすうのぐらふはつねにえっくすじくよりうえにある。', null, null, 'romaji', 5, null, 12),
  ('e60e6ee2-b91b-5ade-a6da-17d45f8f606c', 'cdbe59df-bd00-5239-a3a7-406b5701093a', '平行四辺形の対角線はそれぞれの中点で交わる。', 'へいこうしへんけいのたいかくせんはそれぞれのちゅうてんでまじわる。', null, null, 'romaji', 5, null, 13),
  ('d87f6237-da10-517e-9d4c-2a5dbbb6cdd0', 'cdbe59df-bd00-5239-a3a7-406b5701093a', 'sin', null, null, null, 'english', 1, null, 14),
  ('975280cc-7760-590e-9e82-8f051cb1141a', 'cdbe59df-bd00-5239-a3a7-406b5701093a', 'vector', null, null, null, 'english', 1, null, 15),
  ('9ce88d79-10e7-5b2f-9560-7342e1197aa0', 'cdbe59df-bd00-5239-a3a7-406b5701093a', 'probability', null, null, null, 'english', 2, null, 16),
  ('46e7c856-9dec-5d22-8453-ae56421a529d', 'cdbe59df-bd00-5239-a3a7-406b5701093a', 'f(x) = 2x + 1', null, null, null, 'english', 2, null, 17),
  ('b131d0c7-39e5-5a20-9685-041274c40213', 'cdbe59df-bd00-5239-a3a7-406b5701093a', 'y = ax^2 + bx + c', null, null, null, 'english', 3, null, 18),
  ('7bf03c6f-81a8-5efa-ba5e-3779c713bfa9', 'cdbe59df-bd00-5239-a3a7-406b5701093a', 'The sum of the angles is 180 degrees.', null, null, null, 'english', 4, null, 19),
  ('e6a9259f-981a-5767-9dc3-5808444a795c', 'cdbe59df-bd00-5239-a3a7-406b5701093a', 'An even number is divisible by two without a remainder.', null, null, null, 'english', 5, null, 20)
on conflict (id) do update set set_id = excluded.set_id, display_text = excluded.display_text,
  reading_kana = excluded.reading_kana, prompt_hint = excluded.prompt_hint, explanation = excluded.explanation,
  input_type = excluded.input_type, difficulty = excluded.difficulty, unit = excluded.unit, sort_order = excluded.sort_order;
delete from public.questions where set_id = 'cdbe59df-bd00-5239-a3a7-406b5701093a' and id not in ('f90ffae7-2778-5a88-b470-7248f10289d8', '752a3683-6b35-58e7-b922-3179506c42ed', 'c2b06c23-2681-5b27-9268-acb263a97ef5', '6630ac13-3ed8-5a2a-9cb8-0adf177d4e33', '562c0311-f9c7-528f-b5c8-96db517a0cca', '18aa3a2f-5c46-57e9-b1ac-ef74d5bad2b3', '2b7189b7-e42d-59fc-84c9-a081ded8ca57', 'a2239118-4fdc-584f-851d-c929b06a2417', '8f78c0fd-e700-5129-a172-e7d8f3e551bc', '2f7cc804-7770-5a1c-8d50-af9600d890c1', '46d374ef-637c-51c0-b7e1-264b9bc0c626', 'a31f0373-1a61-54d1-8abb-68ce9e678122', '02760514-8883-59e6-bbc9-2239db282774', 'e60e6ee2-b91b-5ade-a6da-17d45f8f606c', 'd87f6237-da10-517e-9d4c-2a5dbbb6cdd0', '975280cc-7760-590e-9e82-8f051cb1141a', '9ce88d79-10e7-5b2f-9560-7342e1197aa0', '46e7c856-9dec-5d22-8453-ae56421a529d', 'b131d0c7-39e5-5a20-9685-041274c40213', '7bf03c6f-81a8-5efa-ba5e-3779c713bfa9', 'e6a9259f-981a-5767-9dc3-5808444a795c');

-- 評価テスト出題プール（理科）（21問）
insert into public.question_sets (id, subject, title, description, is_public, is_official_test_pool, created_by)
values ('f778b672-ce5d-5189-a664-be075fcb2124', 'science', '評価テスト出題プール（理科）', '評価テスト専用。受験ごとに難易度・入力種別が均等になるよう抽出して出題します。', false, true, null)
on conflict (id) do update set subject = excluded.subject, title = excluded.title, description = excluded.description,
  is_public = excluded.is_public, is_official_test_pool = excluded.is_official_test_pool;
insert into public.questions (id, set_id, display_text, reading_kana, prompt_hint, explanation, input_type, difficulty, unit, sort_order) values
  ('0853cf83-0277-5eaa-816f-bd15cfeb9804', 'f778b672-ce5d-5189-a664-be075fcb2124', '原子', 'げんし', null, null, 'romaji', 1, null, 0),
  ('eebc6896-13f5-5309-afff-5788a175c7e7', 'f778b672-ce5d-5189-a664-be075fcb2124', '酸化', 'さんか', null, null, 'romaji', 1, null, 1),
  ('68db29b0-e34f-57ea-b23c-b9ea6f800b66', 'f778b672-ce5d-5189-a664-be075fcb2124', '遺伝子', 'いでんし', null, null, 'romaji', 1, null, 2),
  ('e1b5f1f6-9e4a-555a-9343-716fb8caad60', 'f778b672-ce5d-5189-a664-be075fcb2124', '光合成', 'こうごうせい', null, null, 'romaji', 2, null, 3),
  ('a3b3883f-bd64-5d9c-886f-ab5dd5302603', 'f778b672-ce5d-5189-a664-be075fcb2124', '細胞膜', 'さいぼうまく', null, null, 'romaji', 2, null, 4),
  ('763968ab-0b4a-53cd-abc2-ed8eba22bf95', 'f778b672-ce5d-5189-a664-be075fcb2124', '慣性の法則', 'かんせいのほうそく', null, null, 'romaji', 3, null, 5),
  ('8f38564c-024b-562f-a2f1-1d889b28a010', 'f778b672-ce5d-5189-a664-be075fcb2124', '中和反応', 'ちゅうわはんのう', null, null, 'romaji', 2, null, 6),
  ('a36690e6-6897-5bd5-9761-53845f0d7254', 'f778b672-ce5d-5189-a664-be075fcb2124', '運動エネルギー', 'うんどうえねるぎー', null, null, 'romaji', 3, null, 7),
  ('1cb30e2e-17d3-5ad6-a116-1bf5199ff67f', 'f778b672-ce5d-5189-a664-be075fcb2124', '生物は細胞からできている。', 'せいぶつはさいぼうからできている。', null, null, 'romaji', 4, null, 8),
  ('c159c11c-5fdd-5858-86d3-a4ab301f9987', 'f778b672-ce5d-5189-a664-be075fcb2124', '物体は力を受けると加速する。', 'ぶったいはちからをうけるとかそくする。', null, null, 'romaji', 4, null, 9),
  ('18d944f8-aa0d-551d-a1a3-64f8a2c44966', 'f778b672-ce5d-5189-a664-be075fcb2124', '植物は光を使って養分をつくる。', 'しょくぶつはひかりをつかってようぶんをつくる。', null, null, 'romaji', 5, null, 10),
  ('3eff0a74-269d-583f-baad-5dfaa65b24c9', 'f778b672-ce5d-5189-a664-be075fcb2124', '地球の表面はプレートでおおわれている。', 'ちきゅうのひょうめんはぷれーとでおおわれている。', null, null, 'romaji', 5, null, 11),
  ('13e9184b-7654-5f69-9a53-a6296ce8049f', 'f778b672-ce5d-5189-a664-be075fcb2124', '電流の大きさは電圧に比例し、抵抗に反比例する。', 'でんりゅうのおおきさはでんあつにひれいし、ていこうにはんぴれいする。', null, null, 'romaji', 5, null, 12),
  ('577f462d-8b1b-598c-ab7f-7f220a0ddff0', 'f778b672-ce5d-5189-a664-be075fcb2124', '炭酸水素ナトリウムを加熱すると二酸化炭素が発生する。', 'たんさんすいそなとりうむをかねつするとにさんかたんそがはっせいする。', null, null, 'romaji', 5, null, 13),
  ('6e534e74-cae7-557e-b5a9-7a11e91ad405', 'f778b672-ce5d-5189-a664-be075fcb2124', 'H2O', null, null, null, 'english', 1, null, 14),
  ('721059d4-74ac-5662-9a0a-c0db3ee63dfd', 'f778b672-ce5d-5189-a664-be075fcb2124', 'DNA', null, null, null, 'english', 1, null, 15),
  ('cd103073-6a85-59c4-a1cc-8e5f1cedd2a1', 'f778b672-ce5d-5189-a664-be075fcb2124', 'energy', null, null, null, 'english', 1, null, 16),
  ('e5f9d39a-fc1e-5858-8282-245ee35ac034', 'f778b672-ce5d-5189-a664-be075fcb2124', 'photosynthesis', null, null, null, 'english', 2, null, 17),
  ('18e7eb73-948f-57eb-a5b6-2ce19cb497b8', 'f778b672-ce5d-5189-a664-be075fcb2124', 'CO2 + H2O', null, null, null, 'english', 2, null, 18),
  ('7389c127-fdff-5d4b-8d61-9cecc9ecec8b', 'f778b672-ce5d-5189-a664-be075fcb2124', 'Newton''s laws of motion', null, null, null, 'english', 3, null, 19),
  ('115b0b4f-d3b4-583d-88f3-a38b8e005378', 'f778b672-ce5d-5189-a664-be075fcb2124', 'Every action has an equal and opposite reaction.', null, null, null, 'english', 5, null, 20)
on conflict (id) do update set set_id = excluded.set_id, display_text = excluded.display_text,
  reading_kana = excluded.reading_kana, prompt_hint = excluded.prompt_hint, explanation = excluded.explanation,
  input_type = excluded.input_type, difficulty = excluded.difficulty, unit = excluded.unit, sort_order = excluded.sort_order;
delete from public.questions where set_id = 'f778b672-ce5d-5189-a664-be075fcb2124' and id not in ('0853cf83-0277-5eaa-816f-bd15cfeb9804', 'eebc6896-13f5-5309-afff-5788a175c7e7', '68db29b0-e34f-57ea-b23c-b9ea6f800b66', 'e1b5f1f6-9e4a-555a-9343-716fb8caad60', 'a3b3883f-bd64-5d9c-886f-ab5dd5302603', '763968ab-0b4a-53cd-abc2-ed8eba22bf95', '8f38564c-024b-562f-a2f1-1d889b28a010', 'a36690e6-6897-5bd5-9761-53845f0d7254', '1cb30e2e-17d3-5ad6-a116-1bf5199ff67f', 'c159c11c-5fdd-5858-86d3-a4ab301f9987', '18d944f8-aa0d-551d-a1a3-64f8a2c44966', '3eff0a74-269d-583f-baad-5dfaa65b24c9', '13e9184b-7654-5f69-9a53-a6296ce8049f', '577f462d-8b1b-598c-ab7f-7f220a0ddff0', '6e534e74-cae7-557e-b5a9-7a11e91ad405', '721059d4-74ac-5662-9a0a-c0db3ee63dfd', 'cd103073-6a85-59c4-a1cc-8e5f1cedd2a1', 'e5f9d39a-fc1e-5858-8282-245ee35ac034', '18e7eb73-948f-57eb-a5b6-2ce19cb497b8', '7389c127-fdff-5d4b-8d61-9cecc9ecec8b', '115b0b4f-d3b4-583d-88f3-a38b8e005378');

-- 評価テスト出題プール（地歴・公民）（20問）
insert into public.question_sets (id, subject, title, description, is_public, is_official_test_pool, created_by)
values ('6d90800d-268a-539c-8824-a12cbbc8966a', 'social', '評価テスト出題プール（地歴・公民）', '評価テスト専用。受験ごとに難易度・入力種別が均等になるよう抽出して出題します。', false, true, null)
on conflict (id) do update set subject = excluded.subject, title = excluded.title, description = excluded.description,
  is_public = excluded.is_public, is_official_test_pool = excluded.is_official_test_pool;
insert into public.questions (id, set_id, display_text, reading_kana, prompt_hint, explanation, input_type, difficulty, unit, sort_order) values
  ('f5d13f49-14c5-5932-8cda-5b85a6b2a75e', '6d90800d-268a-539c-8824-a12cbbc8966a', '憲法', 'けんぽう', null, null, 'romaji', 1, null, 0),
  ('7e08af04-dc61-5a08-b54d-dd083b2ed714', '6d90800d-268a-539c-8824-a12cbbc8966a', '国会', 'こっかい', null, null, 'romaji', 1, null, 1),
  ('68084f34-2437-5585-8598-741a71c1d9be', '6d90800d-268a-539c-8824-a12cbbc8966a', '明治維新', 'めいじいしん', null, null, 'romaji', 2, null, 2),
  ('6ce9c47e-ee06-5c34-9391-4dfb16752108', '6d90800d-268a-539c-8824-a12cbbc8966a', '鎌倉幕府', 'かまくらばくふ', null, null, 'romaji', 2, null, 3),
  ('8cc83ecb-2c33-57c8-bf5b-55f4ff3ffa0c', '6d90800d-268a-539c-8824-a12cbbc8966a', '三権分立', 'さんけんぶんりつ', null, null, 'romaji', 2, null, 4),
  ('d696c1b6-cc1d-5a88-b283-931ff386028e', '6d90800d-268a-539c-8824-a12cbbc8966a', '産業革命', 'さんぎょうかくめい', null, null, 'romaji', 3, null, 5),
  ('7d081a13-c942-59c6-94a0-1e4559b7aacf', '6d90800d-268a-539c-8824-a12cbbc8966a', '基本的人権', 'きほんてきじんけん', null, null, 'romaji', 3, null, 6),
  ('584fec73-8ad9-5727-ac41-a98f8a621b2a', '6d90800d-268a-539c-8824-a12cbbc8966a', '大化の改新', 'たいかのかいしん', null, null, 'romaji', 2, null, 7),
  ('ec2fa876-b104-5a64-b242-213d9fe3931a', '6d90800d-268a-539c-8824-a12cbbc8966a', '需要と供給で価格が決まる。', 'じゅようときょうきゅうでかかくがきまる。', null, null, 'romaji', 4, null, 8),
  ('4ef58e6e-0cee-5acc-995a-40f23a7fb444', '6d90800d-268a-539c-8824-a12cbbc8966a', '江戸幕府は鎖国政策をとった。', 'えどばくふはさこくせいさくをとった。', null, null, 'romaji', 4, null, 9),
  ('387c3907-c2d4-5ab6-b96d-79f819f21557', '6d90800d-268a-539c-8824-a12cbbc8966a', '選挙は民主主義の基礎である。', 'せんきょはみんしゅしゅぎのきそである。', null, null, 'romaji', 4, null, 10),
  ('b5f0afc9-9be2-5361-a7cb-64fa90c03f26', '6d90800d-268a-539c-8824-a12cbbc8966a', '日本国憲法は国民主権を定めている。', 'にほんこくけんぽうはこくみんしゅけんをさだめている。', null, null, 'romaji', 5, null, 11),
  ('98ca9358-7188-5ca5-8aa5-3b7a7c35b7d7', '6d90800d-268a-539c-8824-a12cbbc8966a', '地球温暖化への対策が国際的に求められている。', 'ちきゅうおんだんかへのたいさくがこくさいてきにもとめられている。', null, null, 'romaji', 5, null, 12),
  ('bdb57580-e2e0-51fc-bb16-11e6ac0988ff', '6d90800d-268a-539c-8824-a12cbbc8966a', '第一次世界大戦の後に国際連盟が設立された。', 'だいいちじせかいたいせんのあとにこくさいれんめいがせつりつされた。', null, null, 'romaji', 5, null, 13),
  ('609aa802-c9df-546b-8166-5cad24c7e856', '6d90800d-268a-539c-8824-a12cbbc8966a', 'GDP', null, null, null, 'english', 1, null, 14),
  ('6a775b43-7752-55a8-8a6b-e1acd39302f5', '6d90800d-268a-539c-8824-a12cbbc8966a', 'democracy', null, null, null, 'english', 2, null, 15),
  ('188b6f15-518b-580f-960a-0bf5109fd6c2', '6d90800d-268a-539c-8824-a12cbbc8966a', 'United Nations', null, null, null, 'english', 2, null, 16),
  ('349ae296-7805-5b52-ad09-e4d19b8b251f', '6d90800d-268a-539c-8824-a12cbbc8966a', 'the Industrial Revolution', null, null, null, 'english', 3, null, 17),
  ('81685b37-6931-5a6e-8c7d-9c65f3da7728', '6d90800d-268a-539c-8824-a12cbbc8966a', 'All people are equal under the law.', null, null, null, 'english', 4, null, 18),
  ('a1debca6-7688-5c1e-86e8-cbfa0b35bc26', '6d90800d-268a-539c-8824-a12cbbc8966a', 'The Constitution guarantees the freedom of expression.', null, null, null, 'english', 5, null, 19)
on conflict (id) do update set set_id = excluded.set_id, display_text = excluded.display_text,
  reading_kana = excluded.reading_kana, prompt_hint = excluded.prompt_hint, explanation = excluded.explanation,
  input_type = excluded.input_type, difficulty = excluded.difficulty, unit = excluded.unit, sort_order = excluded.sort_order;
delete from public.questions where set_id = '6d90800d-268a-539c-8824-a12cbbc8966a' and id not in ('f5d13f49-14c5-5932-8cda-5b85a6b2a75e', '7e08af04-dc61-5a08-b54d-dd083b2ed714', '68084f34-2437-5585-8598-741a71c1d9be', '6ce9c47e-ee06-5c34-9391-4dfb16752108', '8cc83ecb-2c33-57c8-bf5b-55f4ff3ffa0c', 'd696c1b6-cc1d-5a88-b283-931ff386028e', '7d081a13-c942-59c6-94a0-1e4559b7aacf', '584fec73-8ad9-5727-ac41-a98f8a621b2a', 'ec2fa876-b104-5a64-b242-213d9fe3931a', '4ef58e6e-0cee-5acc-995a-40f23a7fb444', '387c3907-c2d4-5ab6-b96d-79f819f21557', 'b5f0afc9-9be2-5361-a7cb-64fa90c03f26', '98ca9358-7188-5ca5-8aa5-3b7a7c35b7d7', 'bdb57580-e2e0-51fc-bb16-11e6ac0988ff', '609aa802-c9df-546b-8166-5cad24c7e856', '6a775b43-7752-55a8-8a6b-e1acd39302f5', '188b6f15-518b-580f-960a-0bf5109fd6c2', '349ae296-7805-5b52-ad09-e4d19b8b251f', '81685b37-6931-5a6e-8c7d-9c65f3da7728', 'a1debca6-7688-5c1e-86e8-cbfa0b35bc26');

commit;
