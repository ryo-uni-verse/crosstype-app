import type { Metadata } from "next";
import Link from "next/link";
import { Card } from "@/components/ui/card";
import { ForgotPasswordForm } from "./forgot-password-form";

export const metadata: Metadata = { title: "パスワードの再設定" };

export default function ForgotPasswordPage() {
  return (
    <Card>
      <h1 className="text-xl font-bold text-slate-900">パスワードの再設定（教員・管理者）</h1>
      <p className="mt-1 text-sm text-slate-600">
        登録したメールアドレスに、再設定のリンクを送ります。生徒の方は先生に再発行を依頼してください。
      </p>
      <div className="mt-6">
        <ForgotPasswordForm />
      </div>
      <p className="mt-6 text-center text-sm">
        <Link href="/login" className="font-semibold text-brand hover:underline">
          ログイン画面へ戻る
        </Link>
      </p>
    </Card>
  );
}
