import type { Enums } from "@/types/database";

export type Role = Enums<"user_role">;

export const ROLE_LABEL: Record<Role, string> = { student: "生徒", teacher: "教員", admin: "管理者" };

/** 教員の機能（クラス作成・評価テストプールなど）を使えるロール。管理者は教員の機能も持つ */
export const isStaff = (role: Role | null | undefined): boolean => role === "teacher" || role === "admin";
