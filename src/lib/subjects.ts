import type { Enums } from "@/types/database";

export type SubjectCode = Enums<"subject_code">;

export type SubjectMeta = {
  code: SubjectCode;
  name: string;
  /** 出題ジャンルの例 */
  topics: string;
  /** globals.css の --color-subject-* に対応するクラス */
  textClass: string;
  bgSoftClass: string;
  borderClass: string;
  dotClass: string;
  /** 評価テスト（出題プール）がある教科。教科横断は練習だけ */
  evaluation: boolean;
};

export const SUBJECTS: readonly SubjectMeta[] = [
  {
    code: "japanese",
    name: "国語",
    topics: "古文単語・漢字・評論語彙",
    textClass: "text-subject-japanese",
    bgSoftClass: "bg-subject-japanese-soft",
    borderClass: "border-subject-japanese",
    dotClass: "bg-subject-japanese",
    evaluation: true,
  },
  {
    code: "math",
    name: "数学",
    topics: "公式名・数学用語",
    textClass: "text-subject-math",
    bgSoftClass: "bg-subject-math-soft",
    borderClass: "border-subject-math",
    dotClass: "bg-subject-math",
    evaluation: true,
  },
  {
    code: "english",
    name: "英語",
    topics: "英単語・例文",
    textClass: "text-subject-english",
    bgSoftClass: "bg-subject-english-soft",
    borderClass: "border-subject-english",
    dotClass: "bg-subject-english",
    evaluation: true,
  },
  {
    code: "science",
    name: "理科",
    topics: "物理・化学・生物・地学の用語",
    textClass: "text-subject-science",
    bgSoftClass: "bg-subject-science-soft",
    borderClass: "border-subject-science",
    dotClass: "bg-subject-science",
    evaluation: true,
  },
  {
    code: "social",
    name: "地歴公民",
    topics: "歴史用語・年号・政治経済",
    textClass: "text-subject-social",
    bgSoftClass: "bg-subject-social-soft",
    borderClass: "border-subject-social",
    dotClass: "bg-subject-social",
    evaluation: true,
  },
  {
    code: "info",
    name: "情報",
    topics: "IT用語・ネットワーク・データサイエンス・Python",
    textClass: "text-subject-info",
    bgSoftClass: "bg-subject-info-soft",
    borderClass: "border-subject-info",
    dotClass: "bg-subject-info",
    evaluation: true,
  },
  {
    code: "cross",
    name: "教科横断",
    topics: "学習・探究の用語・説明の型（定義・比較・因果など）",
    textClass: "text-subject-cross",
    bgSoftClass: "bg-subject-cross-soft",
    borderClass: "border-subject-cross",
    dotClass: "bg-subject-cross",
    evaluation: false,
  },
] as const;

/** 評価テスト・実施回で選べる教科 */
export const EVALUATION_SUBJECTS: readonly SubjectMeta[] = SUBJECTS.filter((s) => s.evaluation);

export function getSubject(code: SubjectCode): SubjectMeta {
  const subject = SUBJECTS.find((s) => s.code === code);
  if (!subject) throw new Error(`unknown subject: ${code}`);
  return subject;
}
