import { z } from "zod";
import { displayNameSchema } from "@/lib/auth/validation";
import { normalizeLoginId } from "./login-id";

/**
 * ニックネーム。ランキングなどで全校に表示されるので、ログインID（クラス・出席番号）を含めない。
 * 本名かどうかは機械では判定できないため、画面で案内する。
 */
export function nicknameSchema(loginId: string | null) {
  return displayNameSchema.pipe(
    z
      .string()
      .refine((v) => !/^[\d\s\-ー－]+$/.test(v.normalize("NFKC")), "数字だけのニックネームは使えません")
      .refine(
        (v) => !loginId || !normalizeLoginId(v).replace(/\s/g, "").includes(normalizeLoginId(loginId)),
        "ログインIDを含むニックネームは使えません",
      ),
  );
}
