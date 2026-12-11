"use client";

import { useActionState } from "react";
import { deleteClassAccounts } from "@/app/(app)/classes/account-actions";
import { Alert } from "@/components/ui/alert";
import { Field } from "@/components/ui/field";
import { SubmitButton } from "@/components/ui/submit-button";
import { initialFormState } from "@/lib/auth/validation";

/** 教員: 年度末にクラスと生徒のアカウントをまとめて削除する */
export function BulkDelete({ classId, className }: { classId: string; className: string }) {
  const [state, action] = useActionState(deleteClassAccounts.bind(null, classId), initialFormState);
  return (
    <details className="rounded-lg border border-red-200">
      <summary className="cursor-pointer px-4 py-2.5 text-sm font-semibold text-danger">年度末の一括削除</summary>
      <form action={action} className="space-y-3 border-t border-red-200 px-4 py-3" noValidate>
        <p className="text-xs text-slate-600">
          このクラスと、このクラスにだけ所属している生徒のアカウント・学習記録をすべて削除します。
          ほかの先生のクラスにも所属している生徒は、このクラスから外すだけにします。元に戻せません。
        </p>
        {state.message && <Alert tone={state.status === "success" ? "success" : "error"}>{state.message}</Alert>}
        <div className="max-w-xs">
          <Field
            label={`確認のためクラス名「${className}」を入力`}
            name="confirmName"
            autoComplete="off"
            error={state.fieldErrors?.confirmName}
          />
        </div>
        <SubmitButton variant="danger" size="sm" pendingLabel="削除中…">
          クラスと生徒のアカウントを削除
        </SubmitButton>
      </form>
    </details>
  );
}
