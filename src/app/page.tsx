import { ButtonLink } from "@/components/ui/button";
import { Logo } from "@/components/ui/logo";
import { SUBJECTS } from "@/lib/subjects";

const FEATURES = [
  {
    title: "打ちながら覚える",
    body: "学習モードは用語・読み・解説を見ながら入力。クイズモードは定義から答えを思い出して入力します。",
  },
  {
    title: "自分のデータを分析する",
    body: "10秒ごとの速度、キーごとのミス率や反応時間を記録。グラフとヒートマップで自分の癖が見えます。",
  },
  {
    title: "授業の評価にも使える",
    body: "毎回ちがう問題が出る評価テストで、実効WPMと正確率からS〜Dのランクを判定。レポートを印刷できます。",
  },
] as const;

export default function LandingPage() {
  return (
    <div className="flex min-h-full flex-col">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Logo />
          <nav className="flex items-center gap-2">
            <ButtonLink href="/login" variant="ghost">
              ログイン
            </ButtonLink>
            <ButtonLink href="/signup">新規登録</ButtonLink>
          </nav>
        </div>
      </header>

      <main className="flex-1">
        <section className="border-b border-slate-200 bg-white">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
            <p className="text-sm font-semibold text-brand">高校 教科横断 × データ活用型タイピング学習</p>
            <h1 className="mt-3 max-w-3xl text-3xl font-bold leading-tight tracking-tight text-slate-900 sm:text-5xl">
              指で覚えて、
              <br className="sm:hidden" />
              データで伸ばす。
            </h1>
            <p className="mt-5 max-w-2xl text-base text-slate-600 sm:text-lg">
              国語・数学・英語・理科・地歴公民・情報の用語をタイピングで定着。
              自分の打鍵データを集めて分析し、次の学びにつなげます。
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <ButtonLink href="/signup" size="lg">
                無料ではじめる
              </ButtonLink>
              <ButtonLink href="/login" size="lg" variant="secondary">
                ログイン
              </ButtonLink>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
          <h2 className="text-lg font-bold text-slate-900">対応教科</h2>
          <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {SUBJECTS.map((s) => (
              <li key={s.code} className="rounded-xl border border-slate-200 bg-white p-4">
                <p className={`flex items-center gap-2 font-bold ${s.textClass}`}>
                  <span aria-hidden className={`size-2.5 rounded-full ${s.dotClass}`} />
                  {s.name}
                </p>
                <p className="mt-1 text-sm text-slate-600">{s.topics}</p>
              </li>
            ))}
          </ul>

          <h2 className="mt-12 text-lg font-bold text-slate-900">CrossType でできること</h2>
          <ul className="mt-4 grid gap-4 md:grid-cols-3">
            {FEATURES.map((f) => (
              <li key={f.title} className="rounded-xl border border-slate-200 bg-white p-5">
                <p className="font-bold text-slate-900">{f.title}</p>
                <p className="mt-2 text-sm text-slate-600">{f.body}</p>
              </li>
            ))}
          </ul>
        </section>
      </main>

      <footer className="border-t border-slate-200 bg-white py-6 text-center text-xs text-slate-500">
        CrossType
      </footer>
    </div>
  );
}
