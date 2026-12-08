import type { Metadata } from "next";
import { PhasePlaceholder } from "@/components/layout/phase-placeholder";
import { PageHeader } from "@/components/ui/page-header";

export const metadata: Metadata = { title: "問題集" };

const FEATURES = [
  "オリジナル問題集の作成・編集（公開/非公開）",
  "CSV / JSON での一括インポート・エクスポート",
  "教員による評価テスト用プールの作成",
] as const;

export default function Page() {
  return (
    <>
      <PageHeader title="問題集" description="公式問題集とオリジナル問題集を管理します。" />
      <PhasePlaceholder phase={5} features={FEATURES} />
    </>
  );
}
