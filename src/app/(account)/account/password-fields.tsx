import { Field } from "@/components/ui/field";

/** 新しいパスワードと確認用（共通） */
export function PasswordFields({ errors }: { errors?: Record<string, string> }) {
  return (
    <>
      <Field
        label="新しいパスワード"
        name="password"
        type="password"
        autoComplete="new-password"
        hint="英字と数字を両方含む8文字以上"
        required
        error={errors?.password}
      />
      <Field
        label="新しいパスワード（確認）"
        name="passwordConfirm"
        type="password"
        autoComplete="new-password"
        required
        error={errors?.passwordConfirm}
      />
    </>
  );
}
