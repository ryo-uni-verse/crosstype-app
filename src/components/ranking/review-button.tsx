"use client";

import { useState, useTransition } from "react";
import { setRankingStatus } from "@/app/(app)/ranking/actions";
import { cn } from "@/components/ui/cn";

/** ランキングの記録を除外する / 対象に戻す（教員・管理者） */
export function ReviewButton({
  sessionId,
  name,
  to,
  label,
}: {
  sessionId: string;
  name: string;
  to: "ok" | "excluded";
  label: string;
}) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const onClick = () => {
    let note: string | undefined;
    if (to === "excluded") {
      const input = window.prompt(`${name} さんのこの記録をランキングから除外します。理由（任意・200 文字まで）`, "");
      if (input === null) return;
      note = input.slice(0, 200);
    } else if (!window.confirm(`${name} さんのこの記録をランキングの対象にしますか？`)) {
      return;
    }
    start(async () => {
      const r = await setRankingStatus({ sessionId, status: to, note });
      setError(r.ok ? null : r.message);
    });
  };

  return (
    <>
      <button
        type="button"
        disabled={pending}
        onClick={onClick}
        className={cn(
          "rounded-md border px-2 py-1 text-xs font-semibold disabled:opacity-50",
          to === "excluded" ? "border-red-200 text-danger hover:bg-danger-soft" : "border-slate-300 text-slate-700 hover:bg-slate-100",
        )}
      >
        {pending ? "処理中…" : label}
      </button>
      {error && <span className="ml-1 text-xs text-danger">{error}</span>}
    </>
  );
}
