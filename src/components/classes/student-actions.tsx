"use client";

import { useRef, useState, useTransition } from "react";
import {
  deleteStudentAccount,
  resetNickname,
  resetStudentPassword,
  setAttendanceNo,
  setStudentNickname,
} from "@/app/(app)/classes/account-actions";
import { removeMember } from "@/app/(app)/classes/actions";
import { cn } from "@/components/ui/cn";

type Notice = { tone: "ok" | "error"; text: string } | null;

type EditKind = "attendance" | "nickname";

/** 教員: 生徒 1 人ぶんの操作（出席番号・ニックネームの変更、仮パスワードの再発行、クラスから外す・削除など） */
export function StudentActions({
  classId,
  userId,
  name,
  attendanceNo,
  canAccount,
}: {
  classId: string;
  userId: string;
  name: string;
  /** 出席番号（未設定は null）。undefined なら出席番号の変更を出さない */
  attendanceNo?: number | null;
  /** アカウントの操作（秘密鍵が設定されているとき） */
  canAccount: boolean;
}) {
  const [pending, start] = useTransition();
  const [notice, setNotice] = useState<Notice>(null);
  const [temp, setTemp] = useState<{ loginId: string | null; password: string } | null>(null);
  const [edit, setEdit] = useState<EditKind | null>(null);

  const menu = useRef<HTMLDetailsElement>(null);

  const run = (confirmText: string | null, fn: () => Promise<void>) => {
    if (menu.current) menu.current.open = false;
    if (confirmText && !window.confirm(confirmText)) return;
    setNotice(null);
    start(fn);
  };

  return (
    <div className="text-right">
      <details ref={menu} className="relative inline-block text-left">
        <summary className="cursor-pointer list-none rounded-md border border-slate-300 px-2 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100">
          操作 ▾
        </summary>
        <div className="absolute right-0 z-10 mt-1 w-48 rounded-lg border border-slate-200 bg-white p-1 shadow-lg">
          {attendanceNo !== undefined && (
            <MenuButton disabled={pending} onClick={() => run(null, async () => setEdit("attendance"))}>
              出席番号を変更
            </MenuButton>
          )}
          <MenuButton disabled={pending} onClick={() => run(null, async () => setEdit("nickname"))}>
            ニックネームを変更
          </MenuButton>
          {canAccount && (
            <MenuButton
              disabled={pending}
              onClick={() =>
                run(`${name} さんの仮パスワードを再発行しますか？今のパスワードは使えなくなります。`, async () => {
                  const r = await resetStudentPassword(userId);
                  if (r.ok) setTemp({ loginId: r.loginId, password: r.password });
                  else setNotice({ tone: "error", text: r.message });
                })
              }
            >
              仮パスワードを再発行
            </MenuButton>
          )}
          <MenuButton
            disabled={pending}
            onClick={() =>
              run(`${name} さんのニックネームを初期化しますか？`, async () => {
                const r = await resetNickname(userId);
                setNotice({ tone: r.ok ? "ok" : "error", text: r.message });
              })
            }
          >
            ニックネームを初期化
          </MenuButton>
          <MenuButton
            disabled={pending}
            onClick={() =>
              run(`${name} さんをクラスから外しますか？（アカウントと記録は残ります）`, async () => {
                await removeMember(classId, userId);
              })
            }
          >
            クラスから外す
          </MenuButton>
          {canAccount && (
            <MenuButton
              danger
              disabled={pending}
              onClick={() =>
                run(`${name} さんのアカウントと学習記録をすべて削除しますか？元に戻せません。`, async () => {
                  const r = await deleteStudentAccount(userId);
                  setNotice({ tone: r.ok ? "ok" : "error", text: r.message });
                })
              }
            >
              アカウントを削除
            </MenuButton>
          )}
        </div>
      </details>
      {edit && (
        <EditForm
          key={edit}
          kind={edit}
          name={name}
          initial={edit === "attendance" ? (attendanceNo == null ? "" : String(attendanceNo)) : name}
          pending={pending}
          onCancel={() => setEdit(null)}
          onSave={(value) =>
            start(async () => {
              const r = edit === "attendance" ? await setAttendanceNo(classId, userId, value) : await setStudentNickname(userId, value);
              setNotice({ tone: r.ok ? "ok" : "error", text: r.message });
              if (r.ok) setEdit(null);
            })
          }
        />
      )}
      {temp && (
        <p className="mt-1 rounded bg-amber-50 px-2 py-1 text-left text-xs text-amber-900" data-testid="temp-password">
          新しい仮パスワード: <span className="font-mono font-bold">{temp.password}</span>
          <br />
          本人に伝えてください（この表示は再読み込みで消えます）。
        </p>
      )}
      {notice && <p className={cn("mt-1 text-xs", notice.tone === "ok" ? "text-success" : "text-danger")}>{notice.text}</p>}
    </div>
  );
}

function MenuButton({ danger, ...props }: React.ComponentProps<"button"> & { danger?: boolean }) {
  return (
    <button
      type="button"
      className={cn(
        "block w-full rounded px-2.5 py-1.5 text-left text-sm hover:bg-slate-100 disabled:opacity-50",
        danger ? "text-danger" : "text-slate-700",
      )}
      {...props}
    />
  );
}

/** 出席番号・ニックネームの変更欄（表の行の中に出す） */
function EditForm({
  kind,
  name,
  initial,
  pending,
  onCancel,
  onSave,
}: {
  kind: EditKind;
  name: string;
  initial: string;
  pending: boolean;
  onCancel: () => void;
  onSave: (value: string) => void;
}) {
  const [value, setValue] = useState(initial);
  const label = kind === "attendance" ? `${name} さんの出席番号` : `${name} さんのニックネーム`;
  return (
    <form
      className="mt-1 flex flex-wrap items-center justify-end gap-1.5"
      data-testid={kind === "attendance" ? "edit-attendance" : "edit-nickname"}
      onSubmit={(e) => {
        e.preventDefault();
        onSave(value);
      }}
    >
      <input
        aria-label={label}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        autoFocus
        inputMode={kind === "attendance" ? "numeric" : undefined}
        maxLength={kind === "attendance" ? 3 : 30}
        placeholder={kind === "attendance" ? "空欄で未設定" : undefined}
        className={cn(
          "rounded-md border border-slate-300 px-2 py-1 text-sm focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/30",
          kind === "attendance" ? "w-28 tabular-nums" : "w-40",
        )}
      />
      <button type="submit" disabled={pending} className="rounded-md bg-brand px-2 py-1 text-xs font-semibold text-white disabled:opacity-50">
        保存
      </button>
      <button type="button" onClick={onCancel} className="rounded-md px-2 py-1 text-xs text-slate-600 hover:bg-slate-100">
        取消
      </button>
    </form>
  );
}
