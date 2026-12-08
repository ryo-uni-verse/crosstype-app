import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ReportSheet } from "@/components/evaluation/report-sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { requireUser } from "@/lib/auth/dal";
import { getEvaluationReport } from "@/lib/data/evaluation";

export const metadata: Metadata = { title: "評価レポート" };

export default function Page({ params }: PageProps<"/test/result/[attemptId]">) {
  return (
    <Suspense fallback={<Skeleton className="mx-auto h-[40rem] max-w-[800px] rounded-xl" />}>
      {params.then(({ attemptId }) => (
        <Report attemptId={attemptId} />
      ))}
    </Suspense>
  );
}

async function Report({ attemptId }: { attemptId: string }) {
  await requireUser();
  const report = await getEvaluationReport(attemptId);
  if (!report) notFound();
  return <ReportSheet report={report} />;
}
