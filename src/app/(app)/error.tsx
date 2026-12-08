"use client";

import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";

export default function AppError({ error, retry }: { error: Error & { digest?: string }; retry: () => void }) {
  return (
    <div className="space-y-4">
      <Alert tone="error" title="画面の読み込みに失敗しました">
        通信状況を確認して、もう一度お試しください。
        {error.digest && <span className="mt-1 block font-mono text-xs">エラーID: {error.digest}</span>}
      </Alert>
      <Button variant="secondary" onClick={retry}>
        再読み込み
      </Button>
    </div>
  );
}
