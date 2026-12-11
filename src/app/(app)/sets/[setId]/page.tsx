import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { SetEditor } from "@/components/sets/set-editor";
import { Skeleton } from "@/components/ui/skeleton";
import { requireUser } from "@/lib/auth/dal";
import { getEditableSet } from "@/lib/data/my-sets";
import { isStaff } from "@/lib/auth/roles";

export const metadata: Metadata = { title: "問題集の編集" };

export default function Page({ params }: PageProps<"/sets/[setId]">) {
  return (
    <div className="space-y-4">
      <Link href="/sets" className="text-sm text-slate-500 hover:text-slate-800">
        ← 問題集の一覧へ
      </Link>
      <Suspense fallback={<Skeleton className="h-[40rem] rounded-xl" />}>
        {params.then(({ setId }) => (
          <Editor setId={setId} />
        ))}
      </Suspense>
    </div>
  );
}

async function Editor({ setId }: { setId: string }) {
  const [user, set] = await Promise.all([requireUser(), getEditableSet(setId)]);
  if (!set) notFound();
  return <SetEditor set={set} isTeacher={isStaff(user.role)} />;
}
