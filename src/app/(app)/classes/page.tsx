import type { Metadata } from "next";
import { Suspense } from "react";
import { Alert } from "@/components/ui/alert";
import { Card, CardTitle } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { requireUser, type CurrentUser } from "@/lib/auth/dal";
import { createClient } from "@/lib/supabase/server";
import { ClassOverviewTable } from "@/components/analytics/class-overview";
import { getClassOverview } from "@/lib/data/class-overview";
import { getClassRetention } from "@/lib/data/retention";
import { classMasteredRate } from "@/lib/game/srs";
import { getSubject } from "@/lib/subjects";
import { BulkDelete } from "@/components/classes/bulk-delete";
import { IssuePanel } from "@/components/classes/issue-panel";
import { ExamPanel } from "@/components/classes/exam-panel";
import { isStaff } from "@/lib/auth/roles";
import { isAdminConfigured } from "@/lib/supabase/admin";
import { deleteClass, removeMember } from "./actions";
import { ConfirmButton, CreateClassForm, JoinClassForm } from "./forms";

export const metadata: Metadata = { title: "クラス" };

const formatDate = (iso: string) =>
  new Intl.DateTimeFormat("ja-JP", { dateStyle: "medium", timeZone: "Asia/Tokyo" }).format(new Date(iso));

type Search = { deleted?: string; n?: string; kept?: string };

export default function ClassesPage({ searchParams }: PageProps<"/classes">) {
  return (
    <>
      <PageHeader
        title="クラス"
        description="教員はクラスを作成して参加コードを配布し、生徒はコードを入力して参加します。"
      />
      <Suspense fallback={<Skeleton className="h-64 rounded-xl" />}>
        <ClassesContent searchParams={searchParams.then((p) => p as Search)} />
      </Suspense>
    </>
  );
}

async function ClassesContent({ searchParams }: { searchParams: Promise<Search> }) {
  const user = await requireUser();
  return isStaff(user.role) ? <TeacherView user={user} search={await searchParams} /> : <StudentView user={user} />;
}

/** 年度末の一括削除のあと（カードごと消えるので、結果をページ上部に出す） */
function deletedMessage({ deleted, n, kept }: Search): string | null {
  if (typeof deleted !== "string" || !deleted) return null;
  const k = Number(kept) || 0;
  return `「${deleted}」と生徒 ${Number(n) || 0} 人のアカウントを削除しました。${k ? `ほかのクラスにも所属している ${k} 人は、このクラスから外しました。` : ""}`;
}

async function TeacherView({ user, search }: { user: CurrentUser; search: Search }) {
  const deleted = deletedMessage(search);
  const canAccount = isAdminConfigured();
  const supabase = await createClient();
  const { data: classes, error } = await supabase
    .from("classes")
    .select("id, name, join_code, login_prefix, created_at, class_members(user_id)")
    .eq("teacher_id", user.id)
    .order("created_at", { ascending: true });

  return (
    <div className="space-y-6">
      {deleted && <Alert tone="success">{deleted}</Alert>}
      <Card>
        <CardTitle>新しいクラスを作成</CardTitle>
        <p className="mt-1 text-sm text-slate-600">
          担当する授業ごとにクラスを作成し、生徒のアカウント（ログインID）を発行します。自分のクラスの生徒の記録だけを閲覧できます。
        </p>
        <div className="mt-4">
          <CreateClassForm />
        </div>
      </Card>

      {error && <Alert tone="error">クラスの読み込みに失敗しました。</Alert>}
      {classes?.length === 0 && <Alert>まだクラスがありません。上のフォームから作成してください。</Alert>}

      {classes?.map((c) => (
        <Card key={c.id}>
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <CardTitle className="text-lg">{c.name}</CardTitle>
              <p className="mt-0.5 text-xs text-slate-500">
                作成日 {formatDate(c.created_at)}・生徒 {c.class_members.length} 人
              </p>
            </div>
            <div className="text-right">
              <p className="text-xs text-slate-500">参加コード</p>
              <p className="font-mono text-2xl font-bold tracking-widest text-brand">{c.join_code}</p>
            </div>
          </div>

          <div className="mt-4 rounded-lg border border-slate-200 p-4">
            <p className="mb-3 text-sm font-semibold text-slate-700">生徒アカウントの発行</p>
            <IssuePanel classId={c.id} prefix={c.login_prefix} enabled={canAccount} />
          </div>

          <div className="mt-4 rounded-lg border border-slate-200 p-4">
            <p className="mb-2 text-sm font-semibold text-slate-700">評価テストの実施回（評定用）</p>
            <Suspense fallback={<Skeleton className="h-12" />}>
              <ExamPanel classId={c.id} />
            </Suspense>
          </div>

          <div className="mt-4 rounded-lg border border-slate-200 p-4">
            <p className="text-sm font-semibold text-slate-700">クラス全体の卒業済み（定着済み）の用語（公式問題集）</p>
            <Suspense fallback={<Skeleton className="mt-2 h-16" />}>
              <ClassRetention classId={c.id} />
            </Suspense>
          </div>

          <div className="mt-4 rounded-lg border border-slate-200">
            <p className="border-b border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700">
              生徒の概況（{c.class_members.length} 人）
              <span className="ml-2 text-xs font-normal text-slate-500">名前を押すとその生徒のダッシュボードを開きます</span>
            </p>
            <Suspense fallback={<Skeleton className="m-3 h-20" />}>
              <ClassOverview classId={c.id} canAccount={canAccount} />
            </Suspense>
          </div>

          <div className="mt-4 flex flex-wrap items-start justify-between gap-3">
            {canAccount ? <BulkDelete classId={c.id} className={c.name} /> : <span />}
            <ConfirmButton
              action={deleteClass.bind(null, c.id)}
              confirmMessage={`クラス「${c.name}」を削除しますか？生徒の参加情報も削除されます（プレイ記録は残ります）。`}
            >
              クラスを削除
            </ConfirmButton>
          </div>
        </Card>
      ))}
    </div>
  );
}

async function ClassRetention({ classId }: { classId: string }) {
  const rows = await getClassRetention(classId);
  if (!rows) return <p className="mt-2 text-sm text-danger">卒業済みの用語の集計を読み込めませんでした。</p>;
  if (rows.length === 0 || rows[0].memberCount === 0) {
    return <p className="mt-2 text-sm text-slate-500">生徒が参加すると、教科ごとの卒業率が表示されます。</p>;
  }
  return (
    <>
      <table className="mt-2 w-full text-sm" data-testid="class-retention">
        <thead>
          <tr className="text-left text-xs text-slate-500">
            <th className="py-1 font-medium">教科</th>
            <th className="py-1 text-right font-medium">卒業率</th>
            <th className="py-1 text-right font-medium">卒業済み（定着済み・延べ）</th>
            <th className="py-1 text-right font-medium">覚えている途中</th>
            <th className="py-1 text-right font-medium">今日の復習待ち</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 font-mono tabular-nums">
          {rows.map((r) => (
            <tr key={r.subject}>
              <td className={`py-1.5 font-sans ${getSubject(r.subject).textClass}`}>{getSubject(r.subject).name}</td>
              <td className="py-1.5 text-right font-bold text-slate-900">{classMasteredRate(r.mastered, r.memberCount, r.totalQuestions)}%</td>
              <td className="py-1.5 text-right text-slate-700">{r.mastered}</td>
              <td className="py-1.5 text-right text-slate-700">{r.learning}</td>
              <td className="py-1.5 text-right text-slate-700">{r.dueToday}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-2 text-xs text-slate-500">
        卒業率 = 卒業済み（定着済み）の用語の延べ数 ÷（生徒 {rows[0].memberCount} 人 × 教科の公式問題数）。卒業 = 復習日にヒントなし・ミスなしで 2 回続けて答えた用語（復習には出なくなります）。生徒ごとの内訳は、名前からダッシュボードを開くと見られます。
      </p>
    </>
  );
}

async function ClassOverview({ classId, canAccount }: { classId: string; canAccount: boolean }) {
  const rows = await getClassOverview(classId);
  if (!rows) return <p className="px-4 py-3 text-sm text-danger">概況の読み込みに失敗しました。</p>;
  return <ClassOverviewTable classId={classId} rows={rows} canAccount={canAccount} />;
}

async function StudentView({ user }: { user: CurrentUser }) {
  const supabase = await createClient();
  const { data: memberships, error } = await supabase
    .from("class_members")
    .select("joined_at, classes(id, name)")
    .eq("user_id", user.id)
    .order("joined_at", { ascending: true });

  return (
    <div className="space-y-6">
      <Card>
        <CardTitle>クラスに参加</CardTitle>
        <p className="mt-1 text-sm text-slate-600">
          参加すると、担当の先生があなたのプレイ記録や評価テストの結果を確認できるようになります。
        </p>
        <div className="mt-4">
          <JoinClassForm />
        </div>
      </Card>

      <Card>
        <CardTitle>参加中のクラス</CardTitle>
        {error && (
          <Alert tone="error" className="mt-4">
            読み込みに失敗しました。
          </Alert>
        )}
        {memberships?.length === 0 && <p className="mt-3 text-sm text-slate-500">まだどのクラスにも参加していません。</p>}
        <ul className="mt-3 divide-y divide-slate-200">
          {memberships?.map((m) =>
            m.classes ? (
              <li key={m.classes.id} className="flex items-center justify-between gap-3 py-3">
                <span>
                  <span className="font-semibold text-slate-800">{m.classes.name}</span>
                  <span className="ml-2 text-xs text-slate-500">参加 {formatDate(m.joined_at)}</span>
                </span>
                <ConfirmButton
                  action={removeMember.bind(null, m.classes.id, user.id)}
                  confirmMessage={`クラス「${m.classes.name}」から退出しますか？`}
                >
                  退出
                </ConfirmButton>
              </li>
            ) : null,
          )}
        </ul>
      </Card>
    </div>
  );
}
