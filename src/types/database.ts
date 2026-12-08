/**
 * Supabase のデータベース型。
 * supabase/migrations/20261208000000_init_schema.sql と一致させること。
 * Supabase プロジェクト作成後は次のコマンドで再生成して置き換えられる:
 *   npx supabase gen types typescript --project-id <ref> --schema public > src/types/database.ts
 */

export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

type UserRole = "student" | "teacher";
type SubjectCode = "japanese" | "math" | "english" | "science" | "social" | "info";
type InputType = "romaji" | "english" | "code";
type PlayMode = "score_attack" | "precision" | "rpg_battle" | "endless" | "weakness" | "evaluation";
type PlayFormat = "learning" | "quiz";
type EvalRank = "S" | "A" | "B" | "C" | "D";
type AttemptStatus = "in_progress" | "submitted" | "abandoned";

export type Database = {
  __InternalSupabase: {
    PostgrestVersion: "13";
  };
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          display_name: string;
          role: UserRole;
          level: number;
          xp: number;
          current_title: string | null;
          streak_days: number;
          last_played_on: string | null;
          show_in_ranking: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: never;
        // クライアントが更新できるのは列 GRANT で許可した 3 列のみ
        Update: {
          display_name?: string;
          current_title?: string | null;
          show_in_ranking?: boolean;
        };
        Relationships: [
          {
            foreignKeyName: "profiles_current_title_fkey";
            columns: ["current_title"];
            isOneToOne: false;
            referencedRelation: "achievements";
            referencedColumns: ["code"];
          },
        ];
      };
      classes: {
        Row: {
          id: string;
          name: string;
          teacher_id: string;
          join_code: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          teacher_id: string;
          join_code?: string;
          created_at?: string;
        };
        Update: {
          name?: string;
        };
        Relationships: [
          {
            foreignKeyName: "classes_teacher_id_fkey";
            columns: ["teacher_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      class_members: {
        Row: {
          class_id: string;
          user_id: string;
          joined_at: string;
        };
        Insert: never;
        Update: never;
        Relationships: [
          {
            foreignKeyName: "class_members_class_id_fkey";
            columns: ["class_id"];
            isOneToOne: false;
            referencedRelation: "classes";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "class_members_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      achievements: {
        Row: {
          code: string;
          name: string;
          description: string;
          category: string;
          is_title: boolean;
          sort_order: number;
        };
        Insert: never;
        Update: never;
        Relationships: [];
      };
      user_achievements: {
        Row: {
          user_id: string;
          achievement_code: string;
          earned_at: string;
          play_session_id: string | null;
        };
        Insert: never;
        Update: never;
        Relationships: [
          {
            foreignKeyName: "user_achievements_achievement_code_fkey";
            columns: ["achievement_code"];
            isOneToOne: false;
            referencedRelation: "achievements";
            referencedColumns: ["code"];
          },
        ];
      };
      question_sets: {
        Row: {
          id: string;
          subject: SubjectCode;
          title: string;
          description: string;
          is_public: boolean;
          is_official_test_pool: boolean;
          created_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          subject: SubjectCode;
          title: string;
          description?: string;
          is_public?: boolean;
          is_official_test_pool?: boolean;
          created_by: string;
        };
        Update: {
          subject?: SubjectCode;
          title?: string;
          description?: string;
          is_public?: boolean;
          is_official_test_pool?: boolean;
        };
        Relationships: [];
      };
      questions: {
        Row: {
          id: string;
          set_id: string;
          display_text: string;
          reading_kana: string | null;
          prompt_hint: string | null;
          explanation: string | null;
          input_type: InputType;
          difficulty: number;
          sort_order: number;
          target_length: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          set_id: string;
          display_text: string;
          reading_kana?: string | null;
          prompt_hint?: string | null;
          explanation?: string | null;
          input_type: InputType;
          difficulty?: number;
          sort_order?: number;
        };
        Update: {
          display_text?: string;
          reading_kana?: string | null;
          prompt_hint?: string | null;
          explanation?: string | null;
          input_type?: InputType;
          difficulty?: number;
          sort_order?: number;
        };
        Relationships: [
          {
            foreignKeyName: "questions_set_id_fkey";
            columns: ["set_id"];
            isOneToOne: false;
            referencedRelation: "question_sets";
            referencedColumns: ["id"];
          },
        ];
      };
      evaluation_attempts: {
        Row: {
          id: string;
          user_id: string;
          subject: SubjectCode | null;
          question_ids: string[];
          time_limit_sec: number;
          status: AttemptStatus;
          started_at: string;
          submitted_at: string | null;
          play_session_id: string | null;
          events: Json;
          leave_count: number;
          question_results: Json;
        };
        Insert: never;
        Update: never;
        Relationships: [
          {
            foreignKeyName: "evaluation_attempts_play_session_fkey";
            columns: ["play_session_id"];
            isOneToOne: true;
            referencedRelation: "play_sessions";
            referencedColumns: ["id"];
          },
        ];
      };
      play_sessions: {
        Row: {
          id: string;
          user_id: string;
          mode: PlayMode;
          format: PlayFormat;
          subject: SubjectCode | null;
          question_set_id: string | null;
          duration_sec: number;
          correct_keys: number;
          miss_count: number;
          max_combo: number;
          questions_answered: number;
          first_try_correct: number;
          no_miss_questions: number;
          score: number;
          cleared: boolean;
          time_series_wpm: Json;
          tab_blur_count: number;
          wpm: number;
          accuracy: number;
          effective_wpm: number;
          xp_gained: number;
          is_evaluation_test: boolean;
          eval_rank: EvalRank | null;
          evaluation_attempt_id: string | null;
          created_at: string;
        };
        Insert: never;
        Update: never;
        Relationships: [];
      };
      user_key_stats: {
        Row: {
          user_id: string;
          key_char: string;
          hit_count: number;
          miss_count: number;
          latency_samples: number;
          total_latency_ms: number;
          avg_latency_ms: number | null;
          updated_at: string;
        };
        Insert: never;
        Update: never;
        Relationships: [];
      };
      user_question_stats: {
        Row: {
          user_id: string;
          question_id: string;
          attempts: number;
          miss_count: number;
          wrong_attempts: number;
          quiz_attempts: number;
          quiz_first_try: number;
          last_played_at: string;
        };
        Insert: never;
        Update: never;
        Relationships: [
          {
            foreignKeyName: "user_question_stats_question_id_fkey";
            columns: ["question_id"];
            isOneToOne: false;
            referencedRelation: "questions";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: { [_ in never]: never };
    Functions: {
      join_class: {
        Args: { p_join_code: string };
        Returns: string;
      };
      submit_play_session: {
        Args: { p: Json };
        Returns: Json;
      };
      submit_evaluation_test: {
        Args: { p: Json };
        Returns: Json;
      };
      log_evaluation_event: {
        Args: { p_attempt_id: string; p_kind: string; p_away_ms?: number };
        Returns: number;
      };
      get_evaluation_report: {
        Args: { p_attempt_id: string };
        Returns: Json;
      };
      start_evaluation_test: {
        Args: { p_subject?: SubjectCode; p_time_limit_sec?: number; p_target_chars?: number };
        Returns: Json;
      };
      get_leaderboard: {
        Args: { p_mode?: PlayMode; p_subject?: SubjectCode; p_period?: string; p_limit?: number; p_class_id?: string };
        Returns: {
          rank: number;
          is_me: boolean;
          display_name: string;
          level: number;
          current_title: string | null;
          effective_wpm: number;
          wpm: number;
          accuracy: number;
          mode: PlayMode;
          achieved_at: string;
        }[];
      };
      get_daily_progress: {
        Args: { p_user_id?: string; p_days?: number };
        Returns: {
          day: string;
          plays: number;
          correct_keys: number;
          misses: number;
          duration_sec: number;
          best_effective_wpm: number | null;
        }[];
      };
      get_subject_mastery: {
        Args: { p_user_id?: string };
        Returns: {
          subject: SubjectCode;
          total_questions: number;
          practiced_questions: number;
          attempts: number;
          wrong_attempts: number;
        }[];
      };
      get_class_overview: {
        Args: { p_class_id: string };
        Returns: {
          user_id: string;
          display_name: string;
          level: number;
          xp: number;
          streak_days: number;
          joined_at: string;
          last_played_at: string | null;
          plays_7d: number;
          keys_7d: number;
          best_effective_wpm: number | null;
          recent_accuracy: number | null;
          eval_attempt_id: string | null;
          eval_status: AttemptStatus | null;
          eval_rank: EvalRank | null;
          eval_effective_wpm: number | null;
          eval_started_at: string | null;
          eval_leave_count: number | null;
        }[];
      };
      save_question_set: {
        Args: { p_set_id: string; p_questions: Json };
        Returns: number;
      };
      compute_effective_wpm: { Args: { p_wpm: number; p_accuracy: number }; Returns: number };
      compute_eval_rank: { Args: { p_effective_wpm: number; p_accuracy: number }; Returns: EvalRank };
      level_for_xp: { Args: { p_xp: number }; Returns: number };
      is_teacher: { Args: Record<PropertyKey, never>; Returns: boolean };
      is_teacher_of: { Args: { student: string }; Returns: boolean };
      is_class_member: { Args: { cid: string }; Returns: boolean };
      is_class_teacher: { Args: { cid: string }; Returns: boolean };
    };
    Enums: {
      user_role: UserRole;
      subject_code: SubjectCode;
      input_type: InputType;
      play_mode: PlayMode;
      play_format: PlayFormat;
      eval_rank: EvalRank;
      attempt_status: AttemptStatus;
    };
    CompositeTypes: { [_ in never]: never };
  };
};

type PublicSchema = Database["public"];
export type Tables<T extends keyof PublicSchema["Tables"]> = PublicSchema["Tables"][T]["Row"];
export type Enums<T extends keyof PublicSchema["Enums"]> = PublicSchema["Enums"][T];
