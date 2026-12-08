"use client";

import Link from "next/link";
import { useActionState } from "react";
import { Alert } from "@/components/ui/alert";
import { Field } from "@/components/ui/field";
import { SubmitButton } from "@/components/ui/submit-button";
import { initialFormState } from "@/lib/auth/validation";
import { signup } from "../actions";

export function SignupForm() {
  const [state, formAction] = useActionState(signup, initialFormState);

  if (state.status === "success") {
    return (
      <div className="space-y-5">
        <Alert tone="success" title="確認メールを送信しました">
          {state.message}
          <br />
          メールが届かない場合は、迷惑メールフォルダも確認してください。
        </Alert>
        <p className="text-center text-sm">
          <Link href="/login" className="font-semibold text-brand hover:underline">
            ログイン画面へ
          </Link>
        </p>
      </div>
    );
  }

  return (
    <form action={formAction} className="space-y-5" noValidate>
      {state.status === "error" && state.message && <Alert tone="error">{state.message}</Alert>}

      <Field
        label="表示名"
        name="displayName"
        autoComplete="nickname"
        required
        maxLength={30}
        hint="ランキングなどに表示されます（30文字以内）。本名でなくてもかまいません。"
        defaultValue={state.values?.displayName}
        error={state.fieldErrors?.displayName}
      />
      <Field
        label="メールアドレス"
        name="email"
        type="email"
        autoComplete="email"
        inputMode="email"
        required
        defaultValue={state.values?.email}
        error={state.fieldErrors?.email}
      />
      <Field
        label="パスワード"
        name="password"
        type="password"
        autoComplete="new-password"
        required
        hint="英字と数字を含む8文字以上"
        error={state.fieldErrors?.password}
      />
      <Field
        label="パスワード（確認）"
        name="passwordConfirm"
        type="password"
        autoComplete="new-password"
        required
        error={state.fieldErrors?.passwordConfirm}
      />

      <SubmitButton className="w-full" size="lg" pendingLabel="登録中…">
        登録する
      </SubmitButton>

      <p className="text-center text-sm text-slate-600">
        すでにアカウントをお持ちの方は{" "}
        <Link href="/login" className="font-semibold text-brand hover:underline">
          ログイン
        </Link>
      </p>
    </form>
  );
}
