import type { Metadata } from "next";
import { PhasePlaceholder } from "@/components/layout/phase-placeholder";
import { PageHeader } from "@/components/ui/page-header";

export const metadata: Metadata = { title: "分析ダッシュボード" };

const FEATURES = [
  "1プレイ内の10秒ごとのWPM推移（立ち上がり・安定性・疲労度）",
  "日次・週次の成長グラフ、前回比・初回比の上昇率、移動平均線",
  "速度・正確性・持久力・教科別習熟度のレーダーチャート",
  "キー別のミス率・平均反応時間ヒートマップ、授業用の生データCSV出力",
] as const;

export default function Page() {
  return (
    <>
      <PageHeader title="分析ダッシュボード" description="自分の打鍵データを集め、分析し、次の学びに活かします。" />
      <PhasePlaceholder phase={5} features={FEATURES} />
    </>
  );
}
