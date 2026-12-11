"use client";

import { useActionState, useState } from "react";
import { createExam } from "@/app/(app)/classes/exam-actions";
import { Alert } from "@/components/ui/alert";
import { Field } from "@/components/ui/field";
import { SubmitButton } from "@/components/ui/submit-button";
import { initialFormState } from "@/lib/auth/validation";
import { isoToJstLocal } from "@/lib/evaluation/exams";
import { TEST_TIME_OPTIONS } from "@/lib/evaluation/payload";
import { EVALUATION_SUBJECTS } from "@/lib/subjects";

const selectClass = "block h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-base";

function Select({
  label,
  name,
  defaultValue,
  children,
}: {
  label: string;
  name: string;
  defaultValue: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={`exam-${name}`} className="block text-sm font-semibold text-slate-700">
        {label}
      </label>
      <select id={`exam-${name}`} name={name} defaultValue={defaultValue} className={selectClass}>
        {children}
      </select>
    </div>
  );
}

/** 評価テストの実施回を作る（担任） */
export function ExamForm({ classId }: { classId: string }) {
  const [state, action] = useActionState(createExam.bind(null, classId), initialFormState);
  // 初期値: 今から 1 時間（日本時間）。描画のたびに変わらないよう最初の 1 回だけ計算する
  const [defaults] = useState(() => {
    const now = new Date();
    now.setSeconds(0, 0);
    return { open: isoToJstLocal(now.toISOString()), close: isoToJstLocal(new Date(now.getTime() + 3600_000).toISOString()) };
  });
  const v = state.values ?? {};
  const err = state.fieldErrors ?? {};

  return (
    <form action={action} className="space-y-3" noValidate key={state.status === "success" ? state.message : "form"}>
      {state.message && <Alert tone={state.status === "success" ? "success" : "error"}>{state.message}</Alert>}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="sm:col-span-2">
          <Field label="名前" name="title" placeholder="例: 2学期 期末タイピング" defaultValue={v.title} error={err.title} id={`exam-title-${classId}`} />
        </div>
        <Select label="教科" name="subject" defaultValue={v.subject ?? "all"}>
          <option value="all">全教科</option>
          {EVALUATION_SUBJECTS.map((s) => (
            <option key={s.code} value={s.code}>
              {s.name}
            </option>
          ))}
        </Select>
        <Select label="制限時間" name="timeLimitSec" defaultValue={v.timeLimitSec ?? "180"}>
          {TEST_TIME_OPTIONS.map((t) => (
            <option key={t} value={t}>
              {t / 60} 分
            </option>
          ))}
        </Select>
        <Field label="受験開始（日本時間）" name="opensAt" type="datetime-local" defaultValue={v.opensAt ?? defaults.open} error={err.opensAt} id={`exam-open-${classId}`} />
        <Field label="受験終了（日本時間）" name="closesAt" type="datetime-local" defaultValue={v.closesAt ?? defaults.close} error={err.closesAt} id={`exam-close-${classId}`} />
        <Select label="受験できる回数" name="maxAttempts" defaultValue={v.maxAttempts ?? "1"}>
          <option value="1">1 回</option>
          <option value="2">2 回まで</option>
          <option value="3">3 回まで</option>
        </Select>
        <Select label="評定に使う記録" name="scorePolicy" defaultValue={v.scorePolicy ?? "best"}>
          <option value="best">最高の記録</option>
          <option value="last">最後の記録</option>
        </Select>
      </div>
      <SubmitButton size="sm" pendingLabel="作成中…">
        実施回を作成
      </SubmitButton>
    </form>
  );
}
