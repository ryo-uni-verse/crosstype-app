"use client";

import { useActionState } from "react";
import { Alert } from "@/components/ui/alert";
import { SubmitButton } from "@/components/ui/submit-button";
import { initialFormState } from "@/lib/auth/validation";
import { updatePassword } from "../actions";
import { PasswordFields } from "../password-fields";

export function PasswordForm() {
  const [state, formAction] = useActionState(updatePassword, initialFormState);
  if (state.status === "success") return <Alert tone="success">{state.message}</Alert>;
  return (
    <form action={formAction} className="space-y-5" noValidate>
      {state.status === "error" && state.message && <Alert tone="error">{state.message}</Alert>}
      <PasswordFields errors={state.fieldErrors} />
      <SubmitButton className="w-full" size="lg" pendingLabel="変更中…">
        パスワードを変更する
      </SubmitButton>
    </form>
  );
}
