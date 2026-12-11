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
      {state.status === "idle" && queryError && (
        <Alert tone={searchParams.get("error") === "deleted" ? "success" : "error"}>{queryError}</Alert>
      )}
      {state.status === "error" && state.message && <Alert tone="error">{state.message}</Alert>}

      <Field
        label="ログインID（教員はメールアドレス）"
        name="identifier"
        type="text"
        autoComplete="username"
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        placeholder="例: 26-1a-07"
        required
        defaultValue={state.values?.identifier}
        error={state.fieldErrors?.identifier}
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

      <div className="space-y-1 text-center text-sm text-slate-600">
        <p>
          パスワードを忘れた生徒は、先生に再発行を依頼してください。
        </p>
        <p>
          教員の方は{" "}
          <Link href="/forgot-password" className="font-semibold text-brand hover:underline">
            パスワードの再設定
          </Link>
          ・
          <Link href="/signup" className="font-semibold text-brand hover:underline">
            アカウントについて
          </Link>
        </p>
      </div>
    </form>
  );
}
