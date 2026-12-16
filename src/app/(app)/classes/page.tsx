import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Alert } from "@/components/ui/alert";
import { buttonClass } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { cn } from "@/components/ui/cn";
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
import { deleteClass, reissueJoinCode, removeMember, setClassArchived, setJoinCodeEnabled } from "./actions";
import { ConfirmButton, ConfirmSecondaryButton, CreateClassForm, JoinClassForm } from "./forms";

export const metadata: Metadata = { title: "クラス" };

const formatDate = (iso: string) =>
  new Intl.DateTimeFormat("ja-JP", { dateStyle: "medium", timeZone: "Asia/Tokyo" }).format(new Date(iso));

type Search = {
  deleted?: string;
  n?: string;
  kept?: string;
  class?: string;
  archived?: string;
  created?: string;
  done?: string;
  /** 生徒を移動した先のクラスと出席番号（done=moved） */
  to?: string;
  no?: string;
};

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

type ClassTab = { id: string; name: string; archived_at: string | null; created_at: string; memberCount: number };

/** タブのリンク先（選んだクラスと「過去のクラスを表示」の状態を URL に残す） */
const tabHref = (classId: string | null, showArchived: boolean) => {
  const q = new URLSearchParams();
  if (classId) q.set("class", classId);
  if (showArchived) q.set("archived", "1");
  const qs = q.toString();
  return qs ? `/classes?${qs}` : "/classes";
};

/**
 * 教員: 上部のタブで 1 クラスずつ切り替える（Step 2-A）。
 * 最初に読むのはタブ用の軽い一覧（名前・人数）だけで、実施回・定着・概況は選んだクラスの分だけ読む。
 * アーカイブしたクラスは「過去のクラスを表示」を選んだときだけタブに出す。
 */
async function TeacherView({ user, search }: { user: CurrentUser; search: Search }) {
  const deleted = deletedMessage(search);
  const canAccount = isAdminConfigured();
  const showArchived = search.archived === "1";
  const supabase = await createClient();
  let { data, error } = await supabase
    .from("classes")
    .select("id, name, archived_at, created_at, class_members(count)")
    .eq("teacher_id", user.id)
    .order("created_at", { ascending: true });
  if (error) {
    // migration（archived_at）の前の DB でも画面を開けるようにする（アーカイブは無いものとして扱う）
    const retry = await supabase
      .from("classes")
      .select("id, name, created_at, class_members(count)")
      .eq("teacher_id", user.id)
      .order("created_at", { ascending: true });
    data = retry.data?.map((c) => ({ ...c, archived_at: null })) ?? null;
    error = retry.error;
  }

  const all: ClassTab[] = (data ?? []).map((c) => ({
    id: c.id,
    name: c.name,
    archived_at: c.archived_at,
    created_at: c.created_at,
    memberCount: c.class_members[0]?.count ?? 0,
  }));
  const archivedCount = all.filter((c) => c.archived_at).length;
  const tabs = showArchived ? all : all.filter((c) => !c.archived_at);
  const selected = tabs.find((c) => c.id === search.class) ?? tabs[0] ?? null;

  return (
    <div className="space-y-4">
      {deleted && <Alert tone="success">{deleted}</Alert>}
      {error && <Alert tone="error">クラスの読み込みに失敗しました。</Alert>}

      {all.length > 0 && (
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm font-semibold text-slate-700">
              {showArchived ? "すべてのクラス" : "使用中のクラス"}（{tabs.length}）
            </p>
            {(archivedCount > 0 || showArchived) && (
              <Link
                href={tabHref(selected && !selected.archived_at ? selected.id : null, !showArchived)}
                className="text-sm text-slate-600 underline-offset-2 hover:text-slate-900 hover:underline"
                data-testid="toggle-archived"
              >
                {showArchived ? "過去のクラスを隠す" : `過去のクラスを表示（${archivedCount}）`}
              </Link>
            )}
          </div>
          {/* クラスが多くても全部見えるよう、横に並べて折り返す（横スクロールで隠さない） */}
          <nav aria-label="クラスの切り替え" className="flex flex-wrap gap-2" data-testid="class-tabs">
            {tabs.map((c) => {
              const current = c.id === selected?.id;
              return (
                <Link
                  key={c.id}
                  href={tabHref(c.id, showArchived)}
                  aria-current={current ? "page" : undefined}
                  className={cn(
                    "rounded-full border px-3.5 py-1.5 text-sm",
                    current
                      ? "border-brand bg-brand text-white font-bold"
                      : "border-slate-300 bg-white text-slate-700 hover:border-slate-400 hover:bg-slate-50",
                  )}
                  data-testid="class-tab"
                >
                  {c.name}
                  <span className={cn("ml-1.5 text-xs font-normal tabular-nums", current ? "text-white/80" : "text-slate-500")}>
                    {c.memberCount}人
                  </span>
                  {c.archived_at && (
                    <span
                      className={cn(
                        "ml-1.5 rounded px-1 py-0.5 text-[10px] font-semibold",
                        current ? "bg-white/20 text-white" : "bg-slate-200 text-slate-600",
                      )}
                    >
                      アーカイブ
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>
        </div>
      )}

      <details className="rounded-xl border border-slate-200 bg-white" open={all.length === 0} data-testid="create-class">
        <summary className="cursor-pointer px-5 py-3 text-sm font-semibold text-brand select-none">＋ 新しいクラスを作成</summary>
        <div className="border-t border-slate-200 px-5 py-4">
          <p className="mb-3 text-sm text-slate-600">
            担当する授業ごとにクラスを作成し、生徒のアカウント（ログインID）を発行します。自分のクラスの生徒の記録だけを閲覧できます。
          </p>
          <CreateClassForm />
        </div>
      </details>

      {all.length === 0 && !error && <Alert>まだクラスがありません。上のフォームから作成してください。</Alert>}
      {all.length > 0 && !selected && (
        <Alert>使用中のクラスはありません。「過去のクラスを表示」からアーカイブしたクラスを開けます。</Alert>
      )}

      {selected && (
        <ClassDetail
          key={selected.id}
          cls={selected}
          canAccount={canAccount}
          moveTargets={all.filter((c) => !c.archived_at && c.id !== selected.id).map((c) => ({ id: c.id, name: c.name }))}
          notice={classNotice(selected, search, all)}
        />
      )}
    </div>
  );
}

/** 選んだクラス 1 つ分。読み込みはこのクラスの分だけ（各枠は別々に読み込む） */
/** クラス画面の上部に出す、直前の操作の結果 */
function classNotice(cls: ClassTab, search: Search, all: ClassTab[]): { tone: "success" | "error"; text: string } | null {
  const ok = (text: string) => ({ tone: "success" as const, text });
  if (search.created === "1") return ok(`「${cls.name}」を作成しました。続けて生徒のアカウントを発行してください。`);
  switch (search.done) {
    case "archived":
      return ok(`「${cls.name}」をアーカイブしました。参加コードでの参加は受け付けません。`);
    case "restored":
      return ok(`「${cls.name}」をアーカイブから戻しました。`);
    case "code_disabled":
      return ok("参加コードの受付を停止しました。このコードでは参加できません。");
    case "code_enabled":
      return ok("参加コードの受付を再開しました。");
    case "code_reissued":
      return ok("新しい参加コードに切り替えました。古いコードでは参加できません。");
    case "code_error":
      return { tone: "error", text: "参加コードを変更できませんでした（データベースの更新がまだの可能性があります）。" };
    case "moved": {
      const to = all.find((c) => c.id === search.to);
      const no = search.no && /^\d{1,3}$/.test(search.no) ? `（出席番号 ${search.no}）` : "";
      return ok(`生徒を「${to?.name ?? "別のクラス"}」へ移動しました${no}。このクラスの名簿・実施回の成績一覧から外れました（学習記録は残ります）。`);
    }
    default:
      return null;
  }
}

async function ClassDetail({
  cls,
  canAccount,
  moveTargets,
  notice,
}: {
  cls: ClassTab;
  canAccount: boolean;
  moveTargets: { id: string; name: string }[];
  notice: { tone: "success" | "error"; text: string } | null;
}) {
  const supabase = await createClient();
  let { data: detail, error } = await supabase
    .from("classes")
    .select("join_code, login_prefix, join_code_disabled_at")
    .eq("id", cls.id)
    .maybeSingle();
  if (error) {
    // migration（join_code_disabled_at）の前の DB でも開けるようにする（受付中として扱う）
    const retry = await supabase.from("classes").select("join_code, login_prefix").eq("id", cls.id).maybeSingle();
    detail = retry.data ? { ...retry.data, join_code_disabled_at: null } : null;
    error = retry.error;
  }
  const archived = cls.archived_at !== null;
  const codeDisabled = !archived && !!detail?.join_code_disabled_at;

  return (
    <Card>
      {notice && (
        <Alert tone={notice.tone} className="mb-4">
          {notice.text}
        </Alert>
      )}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <CardTitle className="text-lg">{cls.name}</CardTitle>
          <p className="mt-0.5 text-xs text-slate-500">
            作成日 {formatDate(cls.created_at)}・生徒 {cls.memberCount} 人
            {archived && `・アーカイブ ${formatDate(cls.archived_at!)}`}
          </p>
        </div>
        <div className="text-right">
          <p className="text-xs text-slate-500">参加コード</p>
          {archived ? (
            <p className="text-sm font-semibold text-slate-500" data-testid="join-code-disabled">
              受付停止中（アーカイブ）
            </p>
          ) : codeDisabled ? (
            <>
              <p className="text-sm font-semibold text-danger" data-testid="join-code-disabled">
                受付停止中
              </p>
              <p className="font-mono text-sm tracking-widest text-slate-400 line-through" aria-label="停止中の参加コード">
                {detail?.join_code}
              </p>
            </>
          ) : (
            <p className="font-mono text-2xl font-bold tracking-widest text-brand" data-testid="join-code">
              {detail?.join_code}
            </p>
          )}
          {!archived && detail && (
            <div className="mt-1.5 flex flex-wrap justify-end gap-1.5" data-testid="join-code-actions">
              {codeDisabled ? (
                <ConfirmSecondaryButton
                  action={setJoinCodeEnabled.bind(null, cls.id, true)}
                  confirmMessage={`「${cls.name}」の参加コード ${detail.join_code} の受付を再開しますか？`}
                >
                  受付を再開
                </ConfirmSecondaryButton>
              ) : (
                <ConfirmSecondaryButton
                  action={setJoinCodeEnabled.bind(null, cls.id, false)}
                  confirmMessage={`「${cls.name}」の参加コード ${detail.join_code} の受付を停止しますか？\n停止中はこのコードで参加できません（参加済みの生徒はそのままです）。`}
                >
                  受付を停止
                </ConfirmSecondaryButton>
              )}
              <ConfirmSecondaryButton
                action={reissueJoinCode.bind(null, cls.id)}
                confirmMessage={`「${cls.name}」の参加コードを新しいものに切り替えますか？\n今のコード ${detail.join_code} は使えなくなります（参加済みの生徒はそのままです）。`}
              >
                コードを再発行
              </ConfirmSecondaryButton>
            </div>
          )}
        </div>
      </div>

      {archived && (
        <Alert className="mt-4" title="アーカイブ済みのクラスです">
          記録の閲覧・CSV の書き出しはそのままできます。参加コードでの参加は受け付けません。アカウントは削除されていません（年度末に削除する場合は下の「年度末の一括削除」）。
        </Alert>
      )}

      {!archived && (
        <div className="mt-4 rounded-lg border border-slate-200 p-4">
          <p className="mb-3 text-sm font-semibold text-slate-700">生徒アカウントの発行</p>
          <IssuePanel classId={cls.id} prefix={detail?.login_prefix ?? null} enabled={canAccount} />
        </div>
      )}

      <div className="mt-4 rounded-lg border border-slate-200 p-4">
        <p className="mb-2 text-sm font-semibold text-slate-700">評価テストの実施回（評定用）</p>
        <Suspense fallback={<Skeleton className="h-12" />}>
          <ExamPanel classId={cls.id} />
        </Suspense>
      </div>

      <div className="mt-4 rounded-lg border border-slate-200 p-4">
        <p className="text-sm font-semibold text-slate-700">クラス全体の卒業済み（定着済み）の用語（公式問題集）</p>
        <Suspense fallback={<Skeleton className="mt-2 h-16" />}>
          <ClassRetention classId={cls.id} />
        </Suspense>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 px-4 py-3">
        <div>
          <p className="text-sm font-semibold text-slate-700">期間の集計</p>
          <p className="text-xs text-slate-500">開始日〜終了日を指定して、打鍵数・学習日数・新しく卒業した問題数・評価テストの最高記録を生徒ごとにまとめます（CSV も）。</p>
        </div>
        <Link href={`/classes/${cls.id}/summary`} className={buttonClass("secondary", "sm")} data-testid="open-period-summary">
          期間を指定して集計
        </Link>
      </div>

      <div className="mt-4 rounded-lg border border-slate-200">
        <p className="border-b border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700">
          生徒の概況（{cls.memberCount} 人）
          <span className="ml-2 text-xs font-normal text-slate-500">名前を押すとその生徒のダッシュボードを開きます</span>
        </p>
        <Suspense fallback={<Skeleton className="m-3 h-20" />}>
          <ClassOverview classId={cls.id} canAccount={canAccount} moveTargets={moveTargets} />
        </Suspense>
      </div>

      <div className="mt-4 flex flex-wrap items-start justify-between gap-3">
        {canAccount ? <BulkDelete classId={cls.id} className={cls.name} /> : <span />}
        <div className="flex flex-wrap items-center gap-2">
          {archived ? (
            <ConfirmSecondaryButton
              action={setClassArchived.bind(null, cls.id, false)}
              confirmMessage={`クラス「${cls.name}」をアーカイブから戻しますか？参加コードでの参加も再び受け付けます。`}
            >
              アーカイブから戻す
            </ConfirmSecondaryButton>
          ) : (
            <ConfirmSecondaryButton
              action={setClassArchived.bind(null, cls.id, true)}
              confirmMessage={`クラス「${cls.name}」をアーカイブしますか？タブの一覧から隠れ、参加コードでの参加を受け付けなくなります。記録とアカウントはそのまま残ります。`}
            >
              アーカイブする
            </ConfirmSecondaryButton>
          )}
          <ConfirmButton
            action={deleteClass.bind(null, cls.id)}
            confirmMessage={`クラス「${cls.name}」を削除しますか？生徒の参加情報も削除されます（プレイ記録は残ります）。`}
          >
            クラスを削除
          </ConfirmButton>
        </div>
      </div>
    </Card>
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

async function ClassOverview({
  classId,
  canAccount,
  moveTargets,
}: {
  classId: string;
  canAccount: boolean;
  moveTargets: { id: string; name: string }[];
}) {
  const rows = await getClassOverview(classId);
  if (!rows) return <p className="px-4 py-3 text-sm text-danger">概況の読み込みに失敗しました。</p>;
  return <ClassOverviewTable classId={classId} rows={rows} canAccount={canAccount} moveTargets={moveTargets} />;
}

async function StudentView({ user }: { user: CurrentUser }) {
  const supabase = await createClient();
  let { data: memberships, error } = await supabase
    .from("class_members")
    .select("joined_at, classes(id, name, archived_at)")
    .eq("user_id", user.id)
    .order("joined_at", { ascending: true });
  if (error) {
    // migration（archived_at）の前の DB
    const retry = await supabase.from("class_members").select("joined_at, classes(id, name)").eq("user_id", user.id).order("joined_at", { ascending: true });
    memberships = (retry.data?.map((m) => ({ ...m, classes: m.classes ? { ...m.classes, archived_at: null } : null })) ?? null) as typeof memberships;
    error = retry.error;
  }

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
                  {m.classes.archived_at && <span className="ml-2 text-xs text-slate-500">（終了したクラス）</span>}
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
