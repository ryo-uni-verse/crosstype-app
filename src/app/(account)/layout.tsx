import { Logo } from "@/components/ui/logo";

/** パスワードの設定など、ナビゲーションを出さない画面（ログイン必須。proxy で保護） */
export default function AccountLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="flex min-h-full flex-1 flex-col items-center justify-center px-4 py-12">
      <div className="mb-8">
        <Logo />
      </div>
      <main className="w-full max-w-md">{children}</main>
    </div>
  );
}
