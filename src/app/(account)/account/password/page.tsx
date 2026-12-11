import type { Metadata } from "next";
import Link from "next/link";
import { Card } from "@/components/ui/card";
import { PasswordForm } from "./password-form";

export const metadata: Metadata = { title: "パスワードの変更" };

export default function PasswordPage() {
  return (
    <Card>
      <h1 className="text-xl font-bold text-slate-900">パスワードの変更</h1>
      <p className="mt-1 text-sm text-slate-600">新しいパスワードを入力してください。</p>
      <div className="mt-6">
        <PasswordForm />
      </div>
      <p className="mt-6 text-center text-sm">
        <Link href="/home" className="font-semibold text-brand hover:underline">
          ホームへ戻る
        </Link>
      </p>
    </Card>
  );
}
