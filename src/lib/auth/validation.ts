import { z } from "zod";

const email = z
  .string()
  .trim()
  .min(1, "メールアドレスを入力してください")
  .max(254, "メールアドレスが長すぎます")
  .pipe(z.email("メールアドレスの形式が正しくありません"));

// bcrypt の上限は 72 バイト。日本語は 1 文字 3 バイトなので byte で検査する
const password = z
  .string()
  .min(8, "パスワードは8文字以上にしてください")
  .refine((v) => new TextEncoder().encode(v).length <= 72, "パスワードが長すぎます（72バイトまで）");

export const displayNameSchema = z
  .string()
  .trim()
  .min(1, "表示名を入力してください")
  .max(30, "表示名は30文字以内にしてください");

export const loginSchema = z.object({
  /** ログインID（生徒）またはメールアドレス（教員・管理者） */
  identifier: z.string().trim().min(1, "ログインIDまたはメールアドレスを入力してください").max(254, "長すぎます"),
  password: z.string().min(1, "パスワードを入力してください"),
});

export const forgotPasswordSchema = z.object({ email });

/** 新しいパスワード（英字と数字を両方含む 8 文字以上） */
export const newPasswordSchema = z
  .object({
    password: password.refine(
      (v) => /[A-Za-z]/.test(v) && /[0-9]/.test(v),
      "パスワードには英字と数字を両方含めてください",
    ),
    passwordConfirm: z.string(),
  })
  .refine((v) => v.password === v.passwordConfirm, {
    path: ["passwordConfirm"],
    message: "確認用パスワードが一致しません",
  });

export const profileSchema = z.object({
  displayName: displayNameSchema,
  showInRanking: z.boolean(),
});

export const classNameSchema = z
  .string()
  .trim()
  .min(1, "クラス名を入力してください")
  .max(50, "クラス名は50文字以内にしてください");

export const joinCodeSchema = z
  .string()
  .trim()
  .toUpperCase()
  .regex(/^[0-9A-F]{8}$/, "参加コードは英数字8桁です（例: 3F9A0C12）");

/** 出席番号（クラスごと・1〜999）。全角数字も受け付ける */
export const attendanceNoSchema = z
  .string()
  .transform((v) => v.normalize("NFKC").trim())
  .pipe(
    z
      .string()
      .min(1, "出席番号を入力してください")
      .regex(/^[0-9]{1,3}$/, "出席番号は半角数字で入力してください（例: 7）")
      .transform(Number)
      .pipe(z.number().int().min(1, "出席番号は 1〜999 で入力してください").max(999, "出席番号は 1〜999 で入力してください")),
  );

/** フォームの状態（useActionState 用） */
export type FormState = {
  status: "idle" | "error" | "success";
  message?: string;
  fieldErrors?: Record<string, string>;
  /** 送信値の保持（パスワードは含めない） */
  values?: Record<string, string>;
};

export const initialFormState: FormState = { status: "idle" };

/** zod のエラーを「項目名 → 最初のメッセージ」に変換する */
export function toFieldErrors(error: z.ZodError): Record<string, string> {
  const result: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "_form");
    if (!(key in result)) result[key] = issue.message;
  }
  return result;
}
