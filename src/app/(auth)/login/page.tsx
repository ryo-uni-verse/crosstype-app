import type { Metadata } from "next";
import { Suspense } from "react";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "ログイン" };

export default function LoginPage() {
  return (
    <Card>
      <h1 className="text-xl font-bold text-slate-900">ログイン</h1>
      <p className="mt-1 text-sm text-slate-600">先生から配られたログインIDとパスワードを入力してください。</p>
      <div className="mt-6">
        {/* ?next= と ?error= を読むため Suspense の内側に置く */}
        <Suspense fallback={<FormSkeleton />}>
          <LoginForm />
        </Suspense>
      </div>
    </Card>
  );
}

function FormSkeleton() {
  return (
    <div className="space-y-5">
      <Skeleton className="h-16" />
      <Skeleton className="h-16" />
      <Skeleton className="h-12" />
    </div>
  );
}
