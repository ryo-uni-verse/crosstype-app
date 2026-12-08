import { Card } from "@/components/ui/card";

/** 後続フェーズで実装する画面の案内 */
export function PhasePlaceholder({ phase, features }: { phase: number; features: readonly string[] }) {
  return (
    <Card className="border-dashed">
      <p className="inline-flex rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-bold text-slate-600">
        Phase {phase} で実装予定
      </p>
      <ul className="mt-4 list-disc space-y-1.5 pl-5 text-sm text-slate-700">
        {features.map((f) => (
          <li key={f}>{f}</li>
        ))}
      </ul>
    </Card>
  );
}
