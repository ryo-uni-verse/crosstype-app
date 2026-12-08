/**
 * かな → ローマ字候補表（MS-IME / Google 日本語入力で一般的に変換できる綴り）。
 * 各配列の先頭が「既定の表示」。既定は打鍵数の少ない訓令式寄り（si, ti, tu, hu, zi …）で、
 * 利用者が別の綴りを使うとその綴りを学習して表示を切り替える（guide 側）。
 *
 * 「ん」と「っ」は次の文字に依存するため、ここには単独で打つ場合の綴りだけを置き、
 * 文脈依存の綴り（n 1 打・子音の重ね打ち）は graph.ts で合成する。
 */
const t: Record<string, readonly string[]> = {};

const add = (kana: string, ...romaji: string[]) => {
  t[kana] = romaji;
};

// ---- 清音 ----
add("あ", "a"); add("い", "i", "yi"); add("う", "u", "wu", "whu"); add("え", "e"); add("お", "o");
add("か", "ka", "ca"); add("き", "ki"); add("く", "ku", "cu", "qu"); add("け", "ke"); add("こ", "ko", "co");
add("さ", "sa"); add("し", "si", "shi", "ci"); add("す", "su"); add("せ", "se", "ce"); add("そ", "so");
add("た", "ta"); add("ち", "ti", "chi"); add("つ", "tu", "tsu"); add("て", "te"); add("と", "to");
add("な", "na"); add("に", "ni"); add("ぬ", "nu"); add("ね", "ne"); add("の", "no");
add("は", "ha"); add("ひ", "hi"); add("ふ", "hu", "fu"); add("へ", "he"); add("ほ", "ho");
add("ま", "ma"); add("み", "mi"); add("む", "mu"); add("め", "me"); add("も", "mo");
add("や", "ya"); add("ゆ", "yu"); add("よ", "yo");
add("ら", "ra"); add("り", "ri"); add("る", "ru"); add("れ", "re"); add("ろ", "ro");
add("わ", "wa"); add("ゐ", "wyi"); add("ゑ", "wye"); add("を", "wo");
add("ん", "nn", "xn", "n'");

// ---- 濁音・半濁音 ----
add("が", "ga"); add("ぎ", "gi"); add("ぐ", "gu"); add("げ", "ge"); add("ご", "go");
add("ざ", "za"); add("じ", "zi", "ji"); add("ず", "zu"); add("ぜ", "ze"); add("ぞ", "zo");
add("だ", "da"); add("ぢ", "di"); add("づ", "du"); add("で", "de"); add("ど", "do");
add("ば", "ba"); add("び", "bi"); add("ぶ", "bu"); add("べ", "be"); add("ぼ", "bo");
add("ぱ", "pa"); add("ぴ", "pi"); add("ぷ", "pu"); add("ぺ", "pe"); add("ぽ", "po");
add("ゔ", "vu");

// ---- 小書き文字 ----
add("ぁ", "la", "xa"); add("ぃ", "li", "xi", "lyi", "xyi"); add("ぅ", "lu", "xu");
add("ぇ", "le", "xe", "lye", "xye"); add("ぉ", "lo", "xo");
add("ゃ", "lya", "xya"); add("ゅ", "lyu", "xyu"); add("ょ", "lyo", "xyo");
add("ゎ", "lwa", "xwa"); add("っ", "ltu", "xtu", "ltsu", "xtsu");
add("ゕ", "lka", "xka"); add("ゖ", "lke", "xke");

// ---- 拗音（子音 + y + 母音）----
const YOUON_ROWS: Record<string, string> = {
  き: "k", ぎ: "g", に: "n", ひ: "h", び: "b", ぴ: "p", み: "m", り: "r",
};
const SMALL_Y: Array<[string, string]> = [["ゃ", "a"], ["ぃ", "i"], ["ゅ", "u"], ["ぇ", "e"], ["ょ", "o"]];
for (const [base, c] of Object.entries(YOUON_ROWS)) {
  for (const [small, v] of SMALL_Y) add(base + small, `${c}y${v}`);
}

add("しゃ", "sya", "sha"); add("しぃ", "syi"); add("しゅ", "syu", "shu"); add("しぇ", "sye", "she"); add("しょ", "syo", "sho");
add("じゃ", "ja", "zya", "jya"); add("じぃ", "zyi", "jyi"); add("じゅ", "ju", "zyu", "jyu");
add("じぇ", "je", "zye", "jye"); add("じょ", "jo", "zyo", "jyo");
add("ちゃ", "tya", "cha", "cya"); add("ちぃ", "tyi", "cyi"); add("ちゅ", "tyu", "chu", "cyu");
add("ちぇ", "tye", "che", "cye"); add("ちょ", "tyo", "cho", "cyo");
add("ぢゃ", "dya"); add("ぢぃ", "dyi"); add("ぢゅ", "dyu"); add("ぢぇ", "dye"); add("ぢょ", "dyo");

// ---- 外来音 ----
add("てゃ", "tha"); add("てぃ", "thi"); add("てゅ", "thu"); add("てぇ", "the"); add("てょ", "tho");
add("でゃ", "dha"); add("でぃ", "dhi"); add("でゅ", "dhu"); add("でぇ", "dhe"); add("でょ", "dho");
add("とぁ", "twa"); add("とぃ", "twi"); add("とぅ", "twu"); add("とぇ", "twe"); add("とぉ", "two");
add("どぁ", "dwa"); add("どぃ", "dwi"); add("どぅ", "dwu"); add("どぇ", "dwe"); add("どぉ", "dwo");
add("ふぁ", "fa", "fwa"); add("ふぃ", "fi", "fwi", "fyi"); add("ふぅ", "fwu"); add("ふぇ", "fe", "fwe", "fye");
add("ふぉ", "fo", "fwo"); add("ふゃ", "fya"); add("ふゅ", "fyu"); add("ふょ", "fyo");
add("ゔぁ", "va"); add("ゔぃ", "vi", "vyi"); add("ゔぇ", "ve", "vye"); add("ゔぉ", "vo");
add("ゔゃ", "vya"); add("ゔゅ", "vyu"); add("ゔょ", "vyo");
add("うぁ", "wha"); add("うぃ", "wi", "whi"); add("うぇ", "we", "whe"); add("うぉ", "who");
add("くぁ", "qa", "kwa", "qwa"); add("くぃ", "qi", "qwi", "qyi"); add("くぅ", "qwu");
add("くぇ", "qe", "qwe", "qye"); add("くぉ", "qo", "qwo");
add("くゃ", "qya"); add("くゅ", "qyu"); add("くょ", "qyo");
add("ぐぁ", "gwa"); add("ぐぃ", "gwi"); add("ぐぅ", "gwu"); add("ぐぇ", "gwe"); add("ぐぉ", "gwo");
add("すぁ", "swa"); add("すぃ", "swi"); add("すぅ", "swu"); add("すぇ", "swe"); add("すぉ", "swo");
add("つぁ", "tsa"); add("つぃ", "tsi"); add("つぇ", "tse"); add("つぉ", "tso");
add("いぇ", "ye");

// ---- 記号（日本語入力で対応する半角キー）----
add("ー", "-"); add("、", ","); add("。", "."); add("・", "/");
add("「", "["); add("」", "]");

export const KANA_TABLE: Readonly<Record<string, readonly string[]>> = t;

/** 表に載っている最長のかな単位の文字数 */
export const MAX_UNIT_LENGTH = 2;

/** そのまま 1 文字で打つ文字（半角英数字・記号・空白） */
export function isLiteralChar(ch: string): boolean {
  return /^[ -~]$/.test(ch);
}
