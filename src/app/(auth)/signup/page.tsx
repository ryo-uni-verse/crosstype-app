import type { Metadata } from "next";
import { Card } from "@/components/ui/card";
import { SignupForm } from "./signup-form";

export const metadata: Metadata = { title: "新規登録" };

export default function SignupPage() {
  return (
    <Card>
      <h1 className="text-xl font-bold text-slate-900">新規登録</h1>
      <p className="mt-1 text-sm text-slate-600">
        生徒アカウントとして登録されます。教員アカウントは管理者が設定します。
      </p>
      <div className="mt-6">
        <SignupForm />
      </div>
    </Card>
  );
}
