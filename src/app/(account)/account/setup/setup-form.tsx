"use client";

import { useActionState } from "react";
import { Alert } from "@/components/ui/alert";
import { Field } from "@/components/ui/field";
import { SubmitButton } from "@/components/ui/submit-button";
import { initialFormState } from "@/lib/auth/validation";
import { completeSetup } from "../actions";
import { PasswordFields } from "../password-fields";

export function SetupForm({ loginId, displayName }: { loginId: string | null; displayName: string }) {
  const [state, formAction] = useActionState(completeSetup, initialFormState);
  return (
    <form action={formAction} className="space-y-5" noValidate>
      {state.status === "error" && state.message && <Alert tone="error">{state.message}</Alert>}
      {loginId && (
        <p className="rounded-lg bg-slate-50 px-3 py-2 text-sm">
          ログインID: <span className="font-mono font-bold">{loginId}</span>
        </p>
      )}
      <PasswordFields errors={state.fieldErrors} />
      <Field
        label="ニックネーム"
        name="displayName"
        maxLength={30}
        required
        defaultValue={state.values?.displayName ?? displayName}
        hint="ランキングなどに表示されます。本名・出席番号・ログインIDは使わないでください。"
        error={state.fieldErrors?.displayName}
      />
      <SubmitButton className="w-full" size="lg" pendingLabel="設定中…">
        設定してはじめる
      </SubmitButton>
    </form>
  );
}
