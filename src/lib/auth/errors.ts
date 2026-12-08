/**
 * Supabase Auth のエラーを利用者向けの日本語メッセージに変換する。
 * 「そのメールアドレスは登録済みか」を推測できる文言は出さない。
 */
export function authErrorMessage(error: { code?: string; status?: number; message?: string }): string {
  switch (error.code) {
    case "invalid_credentials":
      return "メールアドレスまたはパスワードが正しくありません。";
    case "email_not_confirmed":
      return "メールアドレスの確認が済んでいません。届いた確認メールのリンクを開いてから、もう一度ログインしてください。";
    case "weak_password":
      return "パスワードが弱すぎます。英字と数字を組み合わせた8文字以上にしてください。";
    case "over_request_rate_limit":
    case "over_email_send_rate_limit":
      return "短時間に操作が集中しました。しばらく待ってから再度お試しください。";
    case "signup_disabled":
    case "email_provider_disabled":
      return "現在、新規登録を受け付けていません。先生に確認してください。";
    case "user_already_exists":
    case "email_exists":
      // 列挙攻撃を避けるため、確認メール送信時と同じ扱いにする（呼び出し側で処理）
      return "確認メールを送信しました。";
    default:
      if (error.status === 429) {
        return "短時間に操作が集中しました。しばらく待ってから再度お試しください。";
      }
      return "処理に失敗しました。時間をおいて再度お試しください。";
  }
}

/** /login?error=... に付けるコードと表示文言 */
export const LOGIN_PAGE_ERRORS: Record<string, string> = {
  callback: "認証リンクの処理に失敗しました。リンクの有効期限が切れている可能性があります。もう一度ログインしてください。",
  expired: "認証リンクの有効期限が切れています。もう一度ログインするか、新規登録をやり直してください。",
  profile: "プロフィールの読み込みに失敗しました。もう一度ログインしてください。",
};
