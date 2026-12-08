import type { Metadata } from "next";
import { PhasePlaceholder } from "@/components/layout/phase-placeholder";
import { PageHeader } from "@/components/ui/page-header";

export const metadata: Metadata = { title: "ランキング" };

const FEATURES = [
  "実効WPMの自己ベストで順位付け（評価テストは対象外）",
  "週間／総合の切り替え、教科での絞り込み",
  "プロフィール設定でランキングへの掲載をオフにできます",
] as const;

export default function Page() {
  return (
    <>
      <PageHeader title="ランキング" description="モード別・教科別・期間別のリーダーボードです。" />
      <PhasePlaceholder phase={5} features={FEATURES} />
    </>
  );
}
