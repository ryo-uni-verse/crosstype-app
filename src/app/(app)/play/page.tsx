import type { Metadata } from "next";
import { PhasePlaceholder } from "@/components/layout/phase-placeholder";
import { PageHeader } from "@/components/ui/page-header";

export const metadata: Metadata = { title: "プレイ" };

const FEATURES = [
  "学習モード（表示打ち）とクイズモード（想起打ち・段階ヒント）の切り替え",
  "計測・丁寧・RPGバトル・エンドレス正確性・苦手克服の5モード",
  "ローマ字の複数入力判定・仮想キーボードガイド・効果音（Phase 2）",
  "XP・レベルアップ演出・称号と実績バッジ",
] as const;

export default function Page() {
  return (
    <>
      <PageHeader title="プレイ" description="教科・出題形式・モードを選んで練習します。" />
      <PhasePlaceholder phase={3} features={FEATURES} />
    </>
  );
}
