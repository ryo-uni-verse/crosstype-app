import type { Metadata } from "next";
import { Suspense } from "react";
import { Alert } from "@/components/ui/alert";
import { Card, CardTitle } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { requireUser, type CurrentUser } from "@/lib/auth/dal";
import { createClient } from "@/lib/supabase/server";
import { deleteClass, removeMember } from "./actions";
import { ConfirmButton, CreateClassForm, JoinClassForm } from "./forms";

export const metadata: Metadata = { title: "クラス" };

const formatDate = (iso: string) =>
  new Intl.DateTimeFormat("ja-JP", { dateStyle: "medium", timeZone: "Asia/Tokyo" }).format(new Date(iso));

export default function ClassesPage() {
  return (
    <>
      <PageHeader
        title="クラス"
        description="教員はクラスを作成して参加コードを配布し、生徒はコードを入力して参加します。"
      />
      <Suspense fallback={<Skeleton className="h-64 rounded-xl" />}>
        <ClassesContent />
      </Suspense>
    </>
  );
}

async function ClassesContent() {
  const user = await requireUser();
  return user.role === "teacher" ? <TeacherView user={user} /> : <StudentView user={user} />;
}

async function TeacherView({ user }: { user: CurrentUser }) {
  const supabase = await createClient();
  const { data: classes, error } = await supabase
    .from("classes")
    .select("id, name, join_code, created_at, class_members(user_id, joined_at, profiles(display_name))")
    .eq("teacher_id", user.id)
    .order("created_at", { ascending: true });

  return (
    <div className="space-y-6">
      <Card>
        <CardTitle>新しいクラスを作成</CardTitle>
        <p className="mt-1 text-sm text-slate-600">
          担当する授業ごとにクラスを作成できます。クラスに参加した生徒の記録だけを閲覧できます。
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

          <details className="mt-4 rounded-lg border border-slate-200">
            <summary className="cursor-pointer px-4 py-2.5 text-sm font-semibold text-slate-700">
              生徒一覧（{c.class_members.length} 人）
            </summary>
            {c.class_members.length === 0 ? (
              <p className="border-t border-slate-200 px-4 py-3 text-sm text-slate-500">まだ参加者はいません。</p>
            ) : (
              <ul className="divide-y divide-slate-200 border-t border-slate-200">
                {c.class_members.map((m) => (
                  <li key={m.user_id} className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm">
                    <span>
                      <span className="font-medium text-slate-800">{m.profiles?.display_name ?? "（不明）"}</span>
                      <span className="ml-2 text-xs text-slate-500">参加 {formatDate(m.joined_at)}</span>
                    </span>
                    <ConfirmButton
                      action={removeMember.bind(null, c.id, m.user_id)}
                      confirmMessage={`${m.profiles?.display_name ?? "この生徒"} さんをクラスから外しますか？`}
                    >
                      外す
                    </ConfirmButton>
                  </li>
                ))}
              </ul>
            )}
          </details>

          <div className="mt-4 flex justify-end">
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
