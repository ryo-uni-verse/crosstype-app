import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Alert } from "@/components/ui/alert";
import { buttonClass } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { requireAdmin } from "@/lib/auth/dal";
import { ROLE_LABEL, type Role } from "@/lib/auth/roles";
import { getSubjectEditorMap } from "@/lib/data/official-questions";
import { getSubject } from "@/lib/subjects";
import { isAdminConfigured } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { CreateStaffForm, RefreshCacheButton, SubjectEditorsControl, UserRowActions } from "./forms";

export const metadata: Metadata = { title: "管理" };

const PAGE_SIZE = 50;
const ROLES: readonly Role[] = ["student", "teacher", "admin"];
const fmt = (iso: string | null) =>
  iso ? new Intl.DateTimeFormat("ja-JP", { dateStyle: "short", timeStyle: "short", timeZone: "Asia/Tokyo" }).format(new Date(iso)) : "—";

const ACTION_LABEL: Record<string, string> = {
  issue_students: "生徒アカウントの発行",
  reset_password: "仮パスワードの再発行",
  delete_user: "アカウントの削除",
  delete_class_accounts: "クラスの一括削除",
  withdraw: "退会",
  set_role: "ロールの変更",
  invite_teacher: "教員アカウントの作成",
  reset_display_name: "ニックネームの初期化",
  set_display_name: "ニックネームの変更",
  set_attendance_no: "出席番号の変更",
  remove_member: "クラスから外す",
  move_member: "別のクラスへ移動",
  disable_join_code: "参加コードの停止",
  enable_join_code: "参加コードの再開",
  reissue_join_code: "参加コードの再発行",
  review_record: "ランキング記録の確認",
  create_exam: "評価テスト実施回の作成",
  subject_editor_set: "教科担当の設定",
  question_import: "問題の CSV 取り込み",
  question_publish: "問題の公開",
  question_reject: "問題の差し戻し",
  question_suspend: "問題の停止",
  delete_exam: "評価テスト実施回の削除",
};

export default function AdminPage({ searchParams }: PageProps<"/admin">) {
  return (
    <>
      <PageHeader title="管理" description="利用者・教員アカウント・公式問題集・操作記録を管理します（管理者のみ）。" />
      <Suspense fallback={<Skeleton className="h-96 rounded-xl" />}>
        {searchParams.then((sp) => (
          <AdminContent
            q={typeof sp.q === "string" ? sp.q : ""}
            role={ROLES.includes(sp.role as Role) ? (sp.role as Role) : null}
            page={Math.max(1, Number(sp.page) || 1)}
          />
        ))}
      </Suspense>
    </>
  );
}

async function AdminContent({ q, role, page }: { q: string; role: Role | null; page: number }) {
  const me = await requireAdmin();
  const supabase = await createClient();
  const [users, sets, logs, editors] = await Promise.all([
    supabase.rpc("admin_list_users", { p_query: q || undefined, p_role: role ?? undefined, p_limit: PAGE_SIZE, p_offset: (page - 1) * PAGE_SIZE }),
    supabase
      .from("question_sets")
      .select("id, subject, title, is_public, is_official, is_official_test_pool, questions(count)")
      // 公式問題集と、作成した先生のアカウントが削除された問題集（管理者が引き継ぐ）
      .or("is_official.eq.true,created_by.is.null")
      .order("is_official", { ascending: false })
      .order("is_official_test_pool")
      .order("subject")
      .order("title"),
    supabase.from("audit_logs").select("id, actor_label, action, target_count, created_at").order("created_at", { ascending: false }).limit(30),
    getSubjectEditorMap(),
  ]);
  const configured = isAdminConfigured();
  const total = users.data?.[0]?.total_count ?? 0;
  const qs = (patch: Record<string, string | number | null>) => {
    const p = new URLSearchParams();
    const merged = { q: q || null, role, page: null as number | null, ...patch };
    Object.entries(merged).forEach(([k, v]) => v !== null && v !== "" && p.set(k, String(v)));
    const s = p.toString();
    return s ? `/admin?${s}` : "/admin";
  };

  return (
    <div className="space-y-6">
      {!configured && (
        <Alert tone="error" title="サーバーの設定が不足しています">
          アカウントの作成・削除・パスワードの再発行には、サーバーの環境変数 SUPABASE_SECRET_KEY の設定が必要です。
        </Alert>
      )}

      <Card>
        <CardTitle>教員・管理者のアカウントを作成</CardTitle>
        <p className="mt-1 text-sm text-slate-600">
          メールは送りません。表示される仮パスワードを本人に伝えてください（初回ログインで変更されます）。
          パスワードを忘れたときは、ログイン画面の「パスワードの再設定」からメールで再設定できます。
        </p>
        <div className="mt-4">
          <CreateStaffForm disabled={!configured} />
        </div>
      </Card>

      <Card>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <CardTitle>利用者（{total.toLocaleString("ja-JP")} 人）</CardTitle>
          <form className="flex flex-wrap items-center gap-2" action="/admin">
            <input
              name="q"
              defaultValue={q}
              placeholder="ログインID・ニックネーム・メール"
              aria-label="検索"
              className="h-9 w-64 rounded-lg border border-slate-300 px-3 text-sm"
            />
            <select name="role" defaultValue={role ?? ""} aria-label="ロール" className="h-9 rounded-lg border border-slate-300 px-2 text-sm">
              <option value="">すべて</option>
              {ROLES.map((r) => (
                <option key={r} value={r}>
                  {ROLE_LABEL[r]}
                </option>
              ))}
            </select>
            <button type="submit" className={buttonClass("secondary", "sm")}>
              検索
            </button>
          </form>
        </div>
        {users.error && <Alert tone="error" className="mt-3">読み込みに失敗しました。</Alert>}
        {/* 横に長い表はキーボードでもスクロールできるようにする */}
        <div className="mt-3 overflow-x-auto" tabIndex={0} role="region" aria-label="利用者の一覧">
          <table className="w-full min-w-[1040px] text-sm" data-testid="admin-users">
            <thead className="bg-slate-50 text-xs text-slate-600">
              <tr>
                <th className="px-3 py-2 text-left">ログインID / メール</th>
                <th className="px-3 py-2 text-left">ニックネーム</th>
                <th className="px-3 py-2 text-left">ロール</th>
                <th className="px-3 py-2 text-left">クラス</th>
                <th className="px-3 py-2 text-left">担当教科（問題の確認）</th>
                <th className="px-3 py-2 text-left">最終ログイン</th>
                <th className="px-3 py-2" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {(users.data ?? []).map((u) => (
                <tr key={u.user_id} data-testid="admin-user">
                  <td className="px-3 py-2 font-mono text-xs">{u.login_id ?? u.email}</td>
                  <td className="px-3 py-2">{u.display_name}</td>
                  <td className="px-3 py-2">{ROLE_LABEL[u.role]}</td>
                  <td className="px-3 py-2 text-xs text-slate-600">{u.class_names.join("、") || "—"}</td>
                  <td className="px-3 py-2">
                    {u.role === "student" ? (
                      <span className="text-xs text-slate-500">—</span>
                    ) : u.role === "admin" ? (
                      <span className="text-xs text-slate-600">すべて（管理者）</span>
                    ) : (
                      <SubjectEditorsControl userId={u.user_id} name={u.display_name} subjects={editors.get(u.user_id) ?? []} />
                    )}
                  </td>
                  <td className="px-3 py-2 text-xs tabular-nums text-slate-600">{fmt(u.last_sign_in_at)}</td>
                  <td className="px-3 py-2">
                    {u.user_id !== me.id && (
                      <UserRowActions
                        userId={u.user_id}
                        name={u.display_name}
                        role={u.role}
                        isIssued={u.login_id !== null}
                        canAccount={configured}
                      />
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {total > PAGE_SIZE && (
          <div className="mt-3 flex items-center justify-end gap-2 text-sm">
            {page > 1 && <Link className={buttonClass("ghost", "sm")} href={qs({ page: page - 1 })}>← 前へ</Link>}
            <span className="text-slate-500">
              {page} / {Math.ceil(total / PAGE_SIZE)}
            </span>
            {page * PAGE_SIZE < total && <Link className={buttonClass("ghost", "sm")} href={qs({ page: page + 1 })}>次へ →</Link>}
          </div>
        )}
      </Card>

      <Card>
        <CardTitle>公式問題集</CardTitle>
        <p className="mt-1 text-sm text-slate-600">初期データとして入っている問題集です。管理者は内容を編集できます。作成した先生のアカウントが削除された問題集も、ここに「作成者なし」として表示されます（公式にはなりません）。</p>
        <div className="mt-3 rounded-lg bg-slate-50 p-3">
          <p className="mb-2 text-xs text-slate-600">
            科目・単元の一覧と生徒に出す問題は、サーバーに一時保存しています（問題管理での公開・取り込み・停止はすぐ反映）。
            <code className="mx-1">supabase/seed.sql</code>や SQL で直接変えたときは、このボタンで作り直してください（押さなくても最大 1 時間で入れ替わります）。
          </p>
          <RefreshCacheButton />
        </div>
        <ul className="mt-3 divide-y divide-slate-100" data-testid="official-sets">
          {(sets.data ?? []).map((s) => (
            <li key={s.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
              <span className="text-sm">
                <span className="mr-2 text-xs font-semibold text-slate-500">{getSubject(s.subject).name}</span>
                <span className="font-semibold text-slate-800">{s.title}</span>
                <span className="ml-2 text-xs text-slate-500">{s.questions[0]?.count ?? 0} 問</span>
                {!s.is_official && (
                  <span className="ml-2 rounded bg-slate-100 px-1.5 text-[11px] font-bold text-slate-700">作成者なし（非公式）</span>
                )}
                {s.is_official_test_pool && (
                  <span className="ml-2 rounded bg-amber-100 px-1.5 text-[11px] font-bold text-amber-800">評価テスト用</span>
                )}
              </span>
              <Link href={`/sets/${s.id}`} className={buttonClass("secondary", "sm")}>
                編集
              </Link>
            </li>
          ))}
        </ul>
      </Card>

      <Card>
        <CardTitle>操作記録（最新 30 件）</CardTitle>
        <p className="mt-1 text-sm text-slate-600">アカウントの発行・削除・パスワードの再発行・ロールの変更の記録です。</p>
        <table className="mt-3 w-full text-sm" data-testid="audit-logs">
          <tbody className="divide-y divide-slate-100">
            {(logs.data ?? []).map((l) => (
              <tr key={l.id}>
                <td className="py-1.5 pr-3 text-xs tabular-nums text-slate-500">{fmt(l.created_at)}</td>
                <td className="py-1.5 pr-3">{ACTION_LABEL[l.action] ?? l.action}</td>
                <td className="py-1.5 pr-3 text-right tabular-nums">{l.target_count} 件</td>
                <td className="py-1.5 text-xs text-slate-600">{l.actor_label}</td>
              </tr>
            ))}
            {(logs.data ?? []).length === 0 && (
              <tr>
                <td className="py-2 text-slate-500">まだ記録はありません。</td>
              </tr>
            )}
          </tbody>
        </table>
      </Card>
    </div>
  );
}
