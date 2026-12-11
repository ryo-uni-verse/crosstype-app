import type { Metadata } from "next";
import Link from "next/link";
import { Card } from "@/components/ui/card";

export const metadata: Metadata = { title: "はじめて使う方へ" };

/** 個人情報を集めないため、利用者が自分で登録する画面は置かない */
export default function SignupInfoPage() {
  return (
    <Card>
      <h1 className="text-xl font-bold text-slate-900">はじめて使う方へ</h1>
      <div className="mt-4 space-y-4 text-sm leading-relaxed text-slate-700">
        <section>
          <h2 className="font-bold text-slate-900">生徒の方</h2>
          <p className="mt-1">
            アカウントは先生が発行します。配られた「ログインID」と「仮パスワード」でログインし、
            最初にパスワードとニックネームを設定してください。メールアドレスは使いません。
          </p>
        </section>
        <section>
          <h2 className="font-bold text-slate-900">教員の方</h2>
          <p className="mt-1">
            学校の管理者から招待メールが届きます。メールのリンクを開いてパスワードを設定してください。
          </p>
        </section>
        <section className="rounded-lg bg-slate-50 p-3 text-xs text-slate-600">
          CrossType に保存されるのは、ログインID・ニックネーム・学習の記録だけです（生徒）。
          本名や出席番号はニックネームに使わないでください。
        </section>
      </div>
      <p className="mt-6 text-center text-sm">
        <Link href="/login" className="font-semibold text-brand hover:underline">
          ログイン画面へ
        </Link>
      </p>
    </Card>
  );
}
