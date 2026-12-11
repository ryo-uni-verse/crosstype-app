/**
 * Supabase Auth のエラーを利用者向けの日本語メッセージに変換する。
 * 「そのメールアドレスは登録済みか」を推測できる文言は出さない。
 */
export function authErrorMessage(error: { code?: string; status?: number; message?: string }): string {
  switch (error.code) {
    case "invalid_credentials":
      return "ログインID（メールアドレス）またはパスワードが正しくありません。";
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
    case "same_password":
      return "今と同じパスワードは使えません。別のパスワードにしてください。";
    case "reauthentication_needed":
      return "もう一度ログインしてから、パスワードを変更してください。";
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
  expired: "認証リンクの有効期限が切れています。もう一度やり直してください。",
  deleted: "アカウントを削除しました。ご利用ありがとうございました。",
  profile: "プロフィールの読み込みに失敗しました。もう一度ログインしてください。",
};
