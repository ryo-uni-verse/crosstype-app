"use client";

import { useActionState, type ReactNode } from "react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { SubmitButton } from "@/components/ui/submit-button";
import { initialFormState } from "@/lib/auth/validation";
import { createClass, joinClass } from "./actions";

export function CreateClassForm() {
  const [state, formAction] = useActionState(createClass, initialFormState);
  return (
    <form action={formAction} className="space-y-4" noValidate>
      {state.status === "success" && <Alert tone="success">{state.message}</Alert>}
      {state.status === "error" && state.message && <Alert tone="error">{state.message}</Alert>}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
        <div className="flex-1">
          <Field
            label="クラス名"
            name="name"
            placeholder="例: 1年1組 情報I"
            maxLength={50}
            required
            defaultValue={state.status === "success" ? "" : state.values?.name}
            key={state.status === "success" ? state.message : "form"}
            error={state.fieldErrors?.name}
          />
        </div>
        <SubmitButton className="sm:mt-7" pendingLabel="作成中…">
          クラスを作成
        </SubmitButton>
      </div>
    </form>
  );
}

export function JoinClassForm() {
  const [state, formAction] = useActionState(joinClass, initialFormState);
  return (
    <form action={formAction} className="space-y-4" noValidate>
      {state.status === "success" && <Alert tone="success">{state.message}</Alert>}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
        <div className="flex-1">
          <Field
            label="参加コード"
            name="code"
            placeholder="例: 3F9A0C12"
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            maxLength={8}
            className="font-mono uppercase tracking-widest"
            required
            defaultValue={state.status === "success" ? "" : state.values?.code}
            key={state.status === "success" ? "done" : "form"}
            error={state.fieldErrors?.code}
            hint="先生から伝えられた英数字8桁のコードを入力してください。"
          />
        </div>
        <div className="sm:w-40">
          <Field
            label="出席番号"
            name="attendanceNo"
            placeholder="例: 7"
            inputMode="numeric"
            autoComplete="off"
            maxLength={3}
            className="tabular-nums"
            required
            defaultValue={state.status === "success" ? "" : state.values?.attendanceNo}
            key={state.status === "success" ? "done-no" : "form-no"}
            error={state.fieldErrors?.attendanceNo}
            hint="参加後は先生だけが変更できます。"
          />
        </div>
        <SubmitButton className="sm:mt-7" pendingLabel="参加中…">
          参加する
        </SubmitButton>
      </div>
    </form>
  );
}

/** 押下時に確認ダイアログを出す送信ボタン（削除・退出など取り消せない操作用） */
export function ConfirmButton({
  action,
  confirmMessage,
  children,
}: {
  action: () => Promise<void>;
  confirmMessage: string;
  children: ReactNode;
}) {
  return (
    <form
      action={action}
      onSubmit={(e) => {
        if (!window.confirm(confirmMessage)) e.preventDefault();
      }}
    >
      <Button type="submit" variant="danger" size="sm">
        {children}
      </Button>
    </form>
  );
}

/** 確認ダイアログ付きの控えめな送信ボタン（アーカイブなど、元に戻せる操作用） */
export function ConfirmSecondaryButton({
  action,
  confirmMessage,
  children,
}: {
  action: () => Promise<void>;
  confirmMessage: string;
  children: ReactNode;
}) {
  return (
    <form
      action={action}
      onSubmit={(e) => {
        if (!window.confirm(confirmMessage)) e.preventDefault();
      }}
    >
      <Button type="submit" variant="secondary" size="sm">
        {children}
      </Button>
    </form>
  );
}
