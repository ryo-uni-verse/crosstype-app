"use client";

import { useActionState } from "react";
import { Alert } from "@/components/ui/alert";
import { SubmitButton } from "@/components/ui/submit-button";
import { equipTitle, type TitleState } from "./actions";

const initialState: TitleState = { status: "idle" };

/** 獲得済みの称号から 1 つを装備する */
export function TitleForm({ titles, current }: { titles: Array<{ code: string; name: string }>; current: string | null }) {
  const [state, formAction] = useActionState(equipTitle, initialState);

  if (titles.length === 0) {
    return <p className="text-sm text-slate-500">まだ称号を獲得していません。下の実績のうち「称号」と書かれたものを達成すると装備できます。</p>;
  }

  return (
    <form action={formAction} className="space-y-3">
      {state.status === "success" && <Alert tone="success">{state.message}</Alert>}
      {state.status === "error" && <Alert tone="error">{state.message}</Alert>}
      <div className="flex flex-wrap items-end gap-3">
        <label className="flex-1">
          <span className="block text-sm font-semibold text-slate-800">装備する称号</span>
          <select
            name="title"
            defaultValue={current ?? ""}
            className="mt-1 h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm"
          >
            <option value="">（なし）</option>
            {titles.map((t) => (
              <option key={t.code} value={t.code}>
                {t.name}
              </option>
            ))}
          </select>
        </label>
        <SubmitButton pendingLabel="保存中…">装備する</SubmitButton>
      </div>
      <p className="text-xs text-slate-500">装備した称号は、ヘッダーとランキングに表示されます。</p>
    </form>
  );
}
