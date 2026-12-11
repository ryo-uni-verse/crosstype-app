import type { Metadata } from "next";
import { Suspense } from "react";
import { QuestionsTabs } from "@/components/questions/questions-tabs";
import { Alert } from "@/components/ui/alert";
import { PageHeader } from "@/components/ui/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { requireStaff } from "@/lib/auth/dal";
import { getCurriculum, getEditorSubjects } from "@/lib/data/official-questions";
import { SUBJECTS } from "@/lib/subjects";
import { ImportClient } from "./import-client";

export const metadata: Metadata = { title: "問題の CSV 取り込み" };

export default function ImportPage({ searchParams }: PageProps<"/questions/import">) {
  return (
    <>
      <PageHeader title="問題管理" description="科目ごとに CSV で問題を追加・修正します。全件を検証し、差分を確かめてから反映します。" />
      <QuestionsTabs current="/questions/import" />
      <Suspense fallback={<Skeleton className="h-[32rem] rounded-xl" />}>
        <ImportContent searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function ImportContent({ searchParams }: { searchParams: PageProps<"/questions/import">["searchParams"] }) {
  const user = await requireStaff();
  const { course } = await searchParams;
  const [curriculum, subjects] = await Promise.all([getCurriculum(), getEditorSubjects(user)]);
  if (subjects.length === 0) {
    return (
      <Alert tone="info" title="担当教科が設定されていません">
        問題の取り込みは教科担当の先生が行います。管理者に「管理」画面で担当教科を設定してもらってください。
      </Alert>
    );
  }
  const groups = SUBJECTS.filter((s) => subjects.includes(s.code)).map((s) => ({
    label: s.name,
    courses: curriculum.filter((c) => c.subject === s.code).map((c) => ({ id: c.id, name: c.name })),
  }));
  const initial = typeof course === "string" && groups.some((g) => g.courses.some((c) => c.id === course)) ? course : groups[0].courses[0].id;
  return <ImportClient groups={groups} initialCourse={initial} />;
}
