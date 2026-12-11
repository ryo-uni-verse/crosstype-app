import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { getCurrentUser } from "@/lib/auth/dal";
import { SetupForm } from "./setup-form";

export const metadata: Metadata = { title: "はじめの設定" };

export default function SetupPage() {
  return (
    <Card>
      <h1 className="text-xl font-bold text-slate-900">はじめの設定</h1>
      <p className="mt-1 text-sm text-slate-600">
        仮パスワードを自分だけが知っているパスワードに変え、ランキングなどに表示されるニックネームを決めてください。
      </p>
      <div className="mt-6">
        <Suspense fallback={<Skeleton className="h-72" />}>
          <SetupContent />
        </Suspense>
      </div>
    </Card>
  );
}

async function SetupContent() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (!user.mustChangePassword) redirect("/home");
  return <SetupForm loginId={user.loginId} displayName={user.displayName} />;
}
