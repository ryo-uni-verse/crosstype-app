import { ButtonLink } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-4 px-4 py-24 text-center">
      <p className="font-mono text-5xl font-bold text-slate-300">404</p>
      <h1 className="text-xl font-bold text-slate-900">ページが見つかりません</h1>
      <p className="text-sm text-slate-600">URL が間違っているか、ページが移動した可能性があります。</p>
      <ButtonLink href="/" variant="secondary">
        トップへ戻る
      </ButtonLink>
    </main>
  );
}
