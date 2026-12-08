import type { Metadata } from "next";
import { PhasePlaceholder } from "@/components/layout/phase-placeholder";
import { PageHeader } from "@/components/ui/page-header";

export const metadata: Metadata = { title: "評価テスト" };

const FEATURES = [
  "受験ごとにサーバー側でランダム抽出（難易度・文字数・かな/英字比率を均等化）",
  "厳格モード：キーボードガイド非表示・一時停止禁止・タブ離脱の記録",
  "実効WPMと正確率によるS〜Dランク判定と評価根拠の表示",
  "結果CSV・評価レポートの印刷/PDF/PNG保存",
] as const;

export default function Page() {
  return (
    <>
      <PageHeader title="評価テスト" description="授業・成績評価用のタイピングテストです。" />
      <PhasePlaceholder phase={4} features={FEATURES} />
    </>
  );
}
