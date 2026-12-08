"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useActionState } from "react";
import { Alert } from "@/components/ui/alert";
import { Field } from "@/components/ui/field";
import { SubmitButton } from "@/components/ui/submit-button";
import { LOGIN_PAGE_ERRORS } from "@/lib/auth/errors";
import { initialFormState } from "@/lib/auth/validation";
import { login } from "../actions";

export function LoginForm() {
  const searchParams = useSearchParams();
  const next = searchParams.get("next") ?? "";
  const queryError = LOGIN_PAGE_ERRORS[searchParams.get("error") ?? ""];
  const [state, formAction] = useActionState(login, initialFormState);

  return (
    <form action={formAction} className="space-y-5" noValidate>
      <input type="hidden" name="next" value={next} />
      {state.status === "idle" && queryError && <Alert tone="error">{queryError}</Alert>}
      {state.status === "error" && state.message && <Alert tone="error">{state.message}</Alert>}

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
        autoComplete="current-password"
        required
        error={state.fieldErrors?.password}
      />

      <SubmitButton className="w-full" size="lg" pendingLabel="ログイン中…">
        ログイン
      </SubmitButton>

      <p className="text-center text-sm text-slate-600">
        アカウントをお持ちでない方は{" "}
        <Link href="/signup" className="font-semibold text-brand hover:underline">
          新規登録
        </Link>
      </p>
    </form>
  );
}
