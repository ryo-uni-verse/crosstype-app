"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import {
  deleteStudentAccount,
  moveMember,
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
  moveTargets = [],
  canAccount,
}: {
  classId: string;
  userId: string;
  name: string;
  /** 出席番号（未設定は null）。undefined なら出席番号の変更を出さない */
  attendanceNo?: number | null;
  /** 移動先にできるクラス（自分の担任で、アーカイブしていないほかのクラス） */
  moveTargets?: { id: string; name: string }[];
  /** アカウントの操作（秘密鍵が設定されているとき） */
  canAccount: boolean;
}) {
  const [pending, start] = useTransition();
  const [notice, setNotice] = useState<Notice>(null);
  const [temp, setTemp] = useState<{ loginId: string | null; password: string } | null>(null);
  const [edit, setEdit] = useState<EditKind | null>(null);
  const [moving, setMoving] = useState(false);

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
            <MenuButton
              disabled={pending}
              onClick={() =>
                run(null, async () => {
                  setMoving(false);
                  setEdit("attendance");
                })
              }
            >
              出席番号を変更
            </MenuButton>
          )}
          <MenuButton
            disabled={pending}
            onClick={() =>
              run(null, async () => {
                setMoving(false);
                setEdit("nickname");
              })
            }
          >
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
          {moveTargets.length > 0 && (
            <MenuButton
              disabled={pending}
              onClick={() =>
                run(null, async () => {
                  setEdit(null);
                  setMoving(true);
                })
              }
            >
              別のクラスへ移動
            </MenuButton>
          )}
          <MenuButton
            disabled={pending}
            onClick={() =>
              run(`${name} さんをクラスから外しますか？\nアカウントと学習記録は残ります（このクラスの名簿・実施回の成績一覧から外れます）。`, async () => {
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
      {moving && (
        <MoveForm
          name={name}
          targets={moveTargets}
          pending={pending}
          onCancel={() => setMoving(false)}
          onMove={(to, no) =>
            new Promise((resolve) =>
              start(async () => {
                const r = await moveMember(classId, to, userId, no);
                resolve(r);
              }),
            )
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

/** 別のクラスへ移動（移動先で出席番号が使われていれば、新しい番号を入れてもらう）。表の外に出すためモーダルで開く */
function MoveForm({
  name,
  targets,
  pending,
  onCancel,
  onMove,
}: {
  name: string;
  targets: { id: string; name: string }[];
  pending: boolean;
  onCancel: () => void;
  onMove: (toClassId: string, attendanceNo: string) => Promise<{ message: string; takenNo?: number } | undefined>;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [to, setTo] = useState(targets[0]?.id ?? "");
  const [no, setNo] = useState("");
  const [needNo, setNeedNo] = useState(false);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    const d = dialog.current;
    if (d && !d.open) d.showModal();
  }, []);
  return (
    <dialog
      ref={dialog}
      onClose={onCancel}
      aria-labelledby="move-title"
      className="m-auto w-[min(26rem,calc(100vw-2rem))] rounded-xl border border-slate-200 p-0 text-left shadow-xl backdrop:bg-slate-900/40"
    >
      <form
        className="space-y-3 p-5"
        data-testid="move-student"
        onSubmit={async (e) => {
          e.preventDefault();
          setError(null);
          const r = await onMove(to, needNo ? no : "");
          if (r) {
            setError(r.message);
            if (r.takenNo !== undefined) setNeedNo(true);
          }
        }}
      >
        <h2 id="move-title" className="text-base font-bold text-slate-900">
          {name} さんを別のクラスへ移動
        </h2>
        <label className="block text-sm">
          <span className="mb-1 block font-semibold text-slate-700">移動先のクラス</span>
          <select
            aria-label={`${name} さんの移動先のクラス`}
            value={to}
            onChange={(e) => {
              setTo(e.target.value);
              setNeedNo(false);
              setError(null);
            }}
            className="w-full rounded-md border border-slate-300 px-2 py-1.5 text-sm focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/30"
          >
            {targets.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
        </label>
        {needNo && (
          <label className="block text-sm">
            <span className="mb-1 block font-semibold text-slate-700">移動先での出席番号</span>
            <input
              aria-label={`移動先での ${name} さんの出席番号`}
              value={no}
              onChange={(e) => setNo(e.target.value)}
              autoFocus
              inputMode="numeric"
              maxLength={3}
              placeholder="例: 15"
              className="w-28 rounded-md border border-slate-300 px-2 py-1.5 text-sm tabular-nums focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/30"
            />
          </label>
        )}
        <p className="text-xs text-slate-500">
          出席番号は移動先で空いていれば引き継ぎます。このクラスの名簿・実施回の成績一覧からは外れますが、学習記録は残ります。
        </p>
        {error && (
          <p className="text-sm text-danger" role="alert">
            {error}
          </p>
        )}
        <div className="flex justify-end gap-2">
          <button type="button" onClick={() => dialog.current?.close()} className="rounded-md px-3 py-1.5 text-sm text-slate-600 hover:bg-slate-100">
            取消
          </button>
          <button type="submit" disabled={pending || !to} className="rounded-md bg-brand px-3 py-1.5 text-sm font-semibold text-white disabled:opacity-50">
            移動
          </button>
        </div>
      </form>
    </dialog>
  );
}
