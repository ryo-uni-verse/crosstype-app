
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "public": {
          Tables: {
            "achievements": {
                  Row: {
                    "category": string,"code": string,"description": string,"is_title": boolean,"name": string,"sort_order": number
                  }
                  ComputedFields: never
                  Insert: {
                    "category"?: string,"code": string,"description": string,"is_title"?: boolean,"name": string,"sort_order"?: number
                  }
                  Update: {
                    "category"?: string,"code"?: string,"description"?: string,"is_title"?: boolean,"name"?: string,"sort_order"?: number
                  }
                  Relationships: [
                    
                  ]
                },"audit_logs": {
                  Row: {
                    "action": string,"actor_id": string | null,"actor_label": string,"created_at": string,"detail": NonNullable<Json>,"id": number,"target_count": number
                  }
                  ComputedFields: never
                  Insert: {
                    "action": string,"actor_id"?: string | null,"actor_label": string,"created_at"?: string,"detail"?: NonNullable<Json>,"id"?: never,"target_count"?: number
                  }
                  Update: {
                    "action"?: string,"actor_id"?: string | null,"actor_label"?: string,"created_at"?: string,"detail"?: NonNullable<Json>,"id"?: never,"target_count"?: number
                  }
                  Relationships: [
                    
                  ]
                },"class_members": {
                  Row: {
                    "attendance_no": number | null,"class_id": string,"joined_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "attendance_no"?: number | null,"class_id": string,"joined_at"?: string,"user_id": string
                  }
                  Update: {
                    "attendance_no"?: number | null,"class_id"?: string,"joined_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "class_members_class_id_fkey"
      columns: ["class_id"]
isOneToOne: false
      referencedRelation: "classes"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "class_members_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"classes": {
                  Row: {
                    "archived_at": string | null,"created_at": string,"id": string,"join_code": string,"join_code_disabled_at": string | null,"login_prefix": string | null,"name": string,"teacher_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "archived_at"?: string | null,"created_at"?: string,"id"?: string,"join_code"?: string,"join_code_disabled_at"?: string | null,"login_prefix"?: string | null,"name": string,"teacher_id": string
                  }
                  Update: {
                    "archived_at"?: string | null,"created_at"?: string,"id"?: string,"join_code"?: string,"join_code_disabled_at"?: string | null,"login_prefix"?: string | null,"name"?: string,"teacher_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "classes_teacher_id_fkey"
      columns: ["teacher_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"courses": {
                  Row: {
                    "created_at": string,"id": string,"is_active": boolean,"name": string,"sort_order": number,"subject": Database["public"]['Enums']["subject_code"]
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id": string,"is_active"?: boolean,"name": string,"sort_order"?: number,"subject": Database["public"]['Enums']["subject_code"]
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"is_active"?: boolean,"name"?: string,"sort_order"?: number,"subject"?: Database["public"]['Enums']["subject_code"]
                  }
                  Relationships: [
                    
                  ]
                },"evaluation_attempts": {
                  Row: {
                    "events": NonNullable<Json>,"exam_id": string | null,"flags": (string)[],"id": string,"interval_cv": number | null,"interval_samples": number,"leave_count": number,"paste_count": number,"play_session_id": string | null,"question_ids": (string)[],"question_results": NonNullable<Json>,"repeats": boolean,"started_at": string,"status": Database["public"]['Enums']["attempt_status"],"subject": Database["public"]['Enums']["subject_code"] | null,"submitted_at": string | null,"synthetic_keys": number,"time_limit_sec": number,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "events"?: NonNullable<Json>,"exam_id"?: string | null,"flags"?: (string)[],"id"?: string,"interval_cv"?: number | null,"interval_samples"?: number,"leave_count"?: number,"paste_count"?: number,"play_session_id"?: string | null,"question_ids": (string)[],"question_results"?: NonNullable<Json>,"repeats"?: boolean,"started_at"?: string,"status"?: Database["public"]['Enums']["attempt_status"],"subject"?: Database["public"]['Enums']["subject_code"] | null,"submitted_at"?: string | null,"synthetic_keys"?: number,"time_limit_sec": number,"user_id": string
                  }
                  Update: {
                    "events"?: NonNullable<Json>,"exam_id"?: string | null,"flags"?: (string)[],"id"?: string,"interval_cv"?: number | null,"interval_samples"?: number,"leave_count"?: number,"paste_count"?: number,"play_session_id"?: string | null,"question_ids"?: (string)[],"question_results"?: NonNullable<Json>,"repeats"?: boolean,"started_at"?: string,"status"?: Database["public"]['Enums']["attempt_status"],"subject"?: Database["public"]['Enums']["subject_code"] | null,"submitted_at"?: string | null,"synthetic_keys"?: number,"time_limit_sec"?: number,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "evaluation_attempts_exam_id_fkey"
      columns: ["exam_id"]
isOneToOne: false
      referencedRelation: "evaluation_exams"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "evaluation_attempts_play_session_fkey"
      columns: ["play_session_id"]
isOneToOne: false
      referencedRelation: "play_sessions"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "evaluation_attempts_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"evaluation_exam_questions": {
                  Row: {
                    "created_at": string,"exam_id": string,"questions": NonNullable<Json>
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"exam_id": string,"questions": NonNullable<Json>
                  }
                  Update: {
                    "created_at"?: string,"exam_id"?: string,"questions"?: NonNullable<Json>
                  }
                  Relationships: [
                    {
      foreignKeyName: "evaluation_exam_questions_exam_id_fkey"
      columns: ["exam_id"]
isOneToOne: true
      referencedRelation: "evaluation_exams"
      referencedColumns: ["id"]
    }
                  ]
                },"evaluation_exams": {
                  Row: {
                    "class_id": string,"closes_at": string,"created_at": string,"created_by": string | null,"id": string,"max_attempts": number,"opens_at": string,"score_policy": string,"subject": Database["public"]['Enums']["subject_code"] | null,"time_limit_sec": number,"title": string
                  }
                  ComputedFields: never
                  Insert: {
                    "class_id": string,"closes_at": string,"created_at"?: string,"created_by"?: string | null,"id"?: string,"max_attempts"?: number,"opens_at": string,"score_policy"?: string,"subject"?: Database["public"]['Enums']["subject_code"] | null,"time_limit_sec": number,"title": string
                  }
                  Update: {
                    "class_id"?: string,"closes_at"?: string,"created_at"?: string,"created_by"?: string | null,"id"?: string,"max_attempts"?: number,"opens_at"?: string,"score_policy"?: string,"subject"?: Database["public"]['Enums']["subject_code"] | null,"time_limit_sec"?: number,"title"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "evaluation_exams_class_id_fkey"
      columns: ["class_id"]
isOneToOne: false
      referencedRelation: "classes"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "evaluation_exams_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"play_sessions": {
                  Row: {
                    "accuracy": number,"cleared": boolean,"correct_keys": number,"created_at": string,"duration_sec": number,"effective_wpm": number,"eval_rank": Database["public"]['Enums']["eval_rank"] | null,"evaluation_attempt_id": string | null,"first_try_correct": number,"format": Database["public"]['Enums']["play_format"],"id": string,"is_evaluation_test": boolean,"max_combo": number,"miss_count": number,"mode": Database["public"]['Enums']["play_mode"],"no_miss_questions": number,"question_set_id": string | null,"questions_answered": number,"ranking_note": string | null,"ranking_status": string,"reviewed_at": string | null,"reviewed_by": string | null,"score": number,"subject": Database["public"]['Enums']["subject_code"] | null,"tab_blur_count": number,"time_series_wpm": NonNullable<Json>,"user_id": string,"wpm": number,"xp_gained": number
                  }
                  ComputedFields: never
                  Insert: {
                    "accuracy": number,"cleared"?: boolean,"correct_keys": number,"created_at"?: string,"duration_sec": number,"effective_wpm": number,"eval_rank"?: Database["public"]['Enums']["eval_rank"] | null,"evaluation_attempt_id"?: string | null,"first_try_correct"?: number,"format": Database["public"]['Enums']["play_format"],"id"?: string,"is_evaluation_test"?: boolean,"max_combo"?: number,"miss_count": number,"mode": Database["public"]['Enums']["play_mode"],"no_miss_questions"?: number,"question_set_id"?: string | null,"questions_answered"?: number,"ranking_note"?: string | null,"ranking_status"?: string,"reviewed_at"?: string | null,"reviewed_by"?: string | null,"score"?: number,"subject"?: Database["public"]['Enums']["subject_code"] | null,"tab_blur_count"?: number,"time_series_wpm"?: NonNullable<Json>,"user_id": string,"wpm": number,"xp_gained"?: number
                  }
                  Update: {
                    "accuracy"?: number,"cleared"?: boolean,"correct_keys"?: number,"created_at"?: string,"duration_sec"?: number,"effective_wpm"?: number,"eval_rank"?: Database["public"]['Enums']["eval_rank"] | null,"evaluation_attempt_id"?: string | null,"first_try_correct"?: number,"format"?: Database["public"]['Enums']["play_format"],"id"?: string,"is_evaluation_test"?: boolean,"max_combo"?: number,"miss_count"?: number,"mode"?: Database["public"]['Enums']["play_mode"],"no_miss_questions"?: number,"question_set_id"?: string | null,"questions_answered"?: number,"ranking_note"?: string | null,"ranking_status"?: string,"reviewed_at"?: string | null,"reviewed_by"?: string | null,"score"?: number,"subject"?: Database["public"]['Enums']["subject_code"] | null,"tab_blur_count"?: number,"time_series_wpm"?: NonNullable<Json>,"user_id"?: string,"wpm"?: number,"xp_gained"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "play_sessions_evaluation_attempt_id_fkey"
      columns: ["evaluation_attempt_id"]
isOneToOne: true
      referencedRelation: "evaluation_attempts"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "play_sessions_question_set_id_fkey"
      columns: ["question_set_id"]
isOneToOne: false
      referencedRelation: "question_sets"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "play_sessions_reviewed_by_fkey"
      columns: ["reviewed_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "play_sessions_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"play_starts": {
                  Row: {
                    "id": string,"started_at": string,"used_at": string | null,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "id"?: string,"started_at"?: string,"used_at"?: string | null,"user_id": string
                  }
                  Update: {
                    "id"?: string,"started_at"?: string,"used_at"?: string | null,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "play_starts_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"practice_ranges": {
                  Row: {
                    "created_at": string,"id": string,"name": string | null,"unit_ids": (string)[],"used_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"name"?: string | null,"unit_ids": (string)[],"used_at"?: string,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"name"?: string | null,"unit_ids"?: (string)[],"used_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "practice_ranges_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"profiles": {
                  Row: {
                    "created_at": string,"current_title": string | null,"display_name": string,"id": string,"last_played_on": string | null,"level": number,"login_id": string | null,"role": Database["public"]['Enums']["user_role"],"show_in_ranking": boolean,"streak_days": number,"updated_at": string,"xp": number
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"current_title"?: string | null,"display_name": string,"id": string,"last_played_on"?: string | null,"level"?: number,"login_id"?: string | null,"role"?: Database["public"]['Enums']["user_role"],"show_in_ranking"?: boolean,"streak_days"?: number,"updated_at"?: string,"xp"?: number
                  }
                  Update: {
                    "created_at"?: string,"current_title"?: string | null,"display_name"?: string,"id"?: string,"last_played_on"?: string | null,"level"?: number,"login_id"?: string | null,"role"?: Database["public"]['Enums']["user_role"],"show_in_ranking"?: boolean,"streak_days"?: number,"updated_at"?: string,"xp"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "profiles_current_title_fkey"
      columns: ["current_title"]
isOneToOne: false
      referencedRelation: "achievements"
      referencedColumns: ["code"]
    }
                  ]
                },"question_sets": {
                  Row: {
                    "course_id": string | null,"created_at": string,"created_by": string | null,"description": string,"id": string,"is_official": boolean,"is_official_test_pool": boolean,"is_public": boolean,"subject": Database["public"]['Enums']["subject_code"],"title": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "course_id"?: string | null,"created_at"?: string,"created_by"?: string | null,"description"?: string,"id"?: string,"is_official"?: boolean,"is_official_test_pool"?: boolean,"is_public"?: boolean,"subject": Database["public"]['Enums']["subject_code"],"title": string,"updated_at"?: string
                  }
                  Update: {
                    "course_id"?: string | null,"created_at"?: string,"created_by"?: string | null,"description"?: string,"id"?: string,"is_official"?: boolean,"is_official_test_pool"?: boolean,"is_public"?: boolean,"subject"?: Database["public"]['Enums']["subject_code"],"title"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "question_sets_course_id_fkey"
      columns: ["course_id"]
isOneToOne: false
      referencedRelation: "courses"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "question_sets_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"questions": {
                  Row: {
                    "course_id": string | null,"created_at": string,"difficulty": number,"display_text": string,"explanation": string | null,"extra": NonNullable<Json>,"id": string,"input_type": Database["public"]['Enums']["input_type"],"key": string | null,"kind": Database["public"]['Enums']["question_kind"],"origin": Database["public"]['Enums']["question_origin"],"pick_key": number,"prompt_hint": string | null,"reading_kana": string | null,"review_note": string | null,"reviewed_at": string | null,"reviewed_by": string | null,"set_id": string,"sort_order": number,"source": string | null,"status": Database["public"]['Enums']["question_status"],"target_length": number | null,"unit": string | null,"unit_id": string | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "course_id"?: string | null,"created_at"?: string,"difficulty"?: number,"display_text": string,"explanation"?: string | null,"extra"?: NonNullable<Json>,"id"?: string,"input_type": Database["public"]['Enums']["input_type"],"key"?: string | null,"kind"?: Database["public"]['Enums']["question_kind"],"origin"?: Database["public"]['Enums']["question_origin"],"pick_key"?: number,"prompt_hint"?: string | null,"reading_kana"?: string | null,"review_note"?: string | null,"reviewed_at"?: string | null,"reviewed_by"?: string | null,"set_id": string,"sort_order"?: number,"source"?: string | null,"status"?: Database["public"]['Enums']["question_status"],"target_length"?: never,"unit"?: string | null,"unit_id"?: string | null,"updated_at"?: string
                  }
                  Update: {
                    "course_id"?: string | null,"created_at"?: string,"difficulty"?: number,"display_text"?: string,"explanation"?: string | null,"extra"?: NonNullable<Json>,"id"?: string,"input_type"?: Database["public"]['Enums']["input_type"],"key"?: string | null,"kind"?: Database["public"]['Enums']["question_kind"],"origin"?: Database["public"]['Enums']["question_origin"],"pick_key"?: number,"prompt_hint"?: string | null,"reading_kana"?: string | null,"review_note"?: string | null,"reviewed_at"?: string | null,"reviewed_by"?: string | null,"set_id"?: string,"sort_order"?: number,"source"?: string | null,"status"?: Database["public"]['Enums']["question_status"],"target_length"?: never,"unit"?: string | null,"unit_id"?: string | null,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "questions_course_id_fkey"
      columns: ["course_id"]
isOneToOne: false
      referencedRelation: "courses"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "questions_reviewed_by_fkey"
      columns: ["reviewed_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "questions_set_id_fkey"
      columns: ["set_id"]
isOneToOne: false
      referencedRelation: "question_sets"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "questions_unit_id_fkey"
      columns: ["unit_id"]
isOneToOne: false
      referencedRelation: "units"
      referencedColumns: ["id"]
    }
                  ]
                },"subject_editors": {
                  Row: {
                    "assigned_at": string,"assigned_by": string | null,"subject": Database["public"]['Enums']["subject_code"],"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "assigned_at"?: string,"assigned_by"?: string | null,"subject": Database["public"]['Enums']["subject_code"],"user_id": string
                  }
                  Update: {
                    "assigned_at"?: string,"assigned_by"?: string | null,"subject"?: Database["public"]['Enums']["subject_code"],"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "subject_editors_assigned_by_fkey"
      columns: ["assigned_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "subject_editors_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"units": {
                  Row: {
                    "course_id": string,"created_at": string,"id": string,"is_active": boolean,"name": string,"parent_id": string | null,"sort_order": number
                  }
                  ComputedFields: never
                  Insert: {
                    "course_id": string,"created_at"?: string,"id": string,"is_active"?: boolean,"name": string,"parent_id"?: string | null,"sort_order"?: number
                  }
                  Update: {
                    "course_id"?: string,"created_at"?: string,"id"?: string,"is_active"?: boolean,"name"?: string,"parent_id"?: string | null,"sort_order"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "units_course_id_fkey"
      columns: ["course_id"]
isOneToOne: false
      referencedRelation: "courses"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "units_parent_id_fkey"
      columns: ["parent_id"]
isOneToOne: false
      referencedRelation: "units"
      referencedColumns: ["id"]
    }
                  ]
                },"user_achievements": {
                  Row: {
                    "achievement_code": string,"earned_at": string,"play_session_id": string | null,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "achievement_code": string,"earned_at"?: string,"play_session_id"?: string | null,"user_id": string
                  }
                  Update: {
                    "achievement_code"?: string,"earned_at"?: string,"play_session_id"?: string | null,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "user_achievements_achievement_code_fkey"
      columns: ["achievement_code"]
isOneToOne: false
      referencedRelation: "achievements"
      referencedColumns: ["code"]
    },{
      foreignKeyName: "user_achievements_play_session_fkey"
      columns: ["play_session_id"]
isOneToOne: false
      referencedRelation: "play_sessions"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "user_achievements_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"user_key_stats": {
                  Row: {
                    "avg_latency_ms": number | null,"hit_count": number,"key_char": string,"latency_samples": number,"miss_count": number,"total_latency_ms": number,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "avg_latency_ms"?: never,"hit_count"?: number,"key_char": string,"latency_samples"?: number,"miss_count"?: number,"total_latency_ms"?: number,"updated_at"?: string,"user_id": string
                  }
                  Update: {
                    "avg_latency_ms"?: never,"hit_count"?: number,"key_char"?: string,"latency_samples"?: number,"miss_count"?: number,"total_latency_ms"?: number,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "user_key_stats_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"user_question_stats": {
                  Row: {
                    "attempts": number,"clean_streak": number,"graduated_at": string | null,"last_played_at": string,"miss_count": number,"question_id": string,"quiz_attempts": number,"quiz_first_try": number,"srs_due_on": string | null,"srs_reviewed_on": string | null,"srs_stage": number,"user_id": string,"wrong_attempts": number
                  }
                  ComputedFields: never
                  Insert: {
                    "attempts"?: number,"clean_streak"?: number,"graduated_at"?: string | null,"last_played_at"?: string,"miss_count"?: number,"question_id": string,"quiz_attempts"?: number,"quiz_first_try"?: number,"srs_due_on"?: string | null,"srs_reviewed_on"?: string | null,"srs_stage"?: number,"user_id": string,"wrong_attempts"?: number
                  }
                  Update: {
                    "attempts"?: number,"clean_streak"?: number,"graduated_at"?: string | null,"last_played_at"?: string,"miss_count"?: number,"question_id"?: string,"quiz_attempts"?: number,"quiz_first_try"?: number,"srs_due_on"?: string | null,"srs_reviewed_on"?: string | null,"srs_stage"?: number,"user_id"?: string,"wrong_attempts"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "user_question_stats_question_id_fkey"
      columns: ["question_id"]
isOneToOne: false
      referencedRelation: "questions"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "user_question_stats_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "admin_list_users":
{ Args: { "p_limit"?: number,"p_offset"?: number,"p_query"?: string,"p_role"?: Database["public"]['Enums']["user_role"] }; Returns: {
              "class_names": (string)[],"created_at": string,"display_name": string,"email": string,"last_sign_in_at": string,"login_id": string,"role": Database["public"]['Enums']["user_role"],"total_count": number,"user_id": string
            }[]
                           },
"admin_set_role":
{ Args: { "p_role": Database["public"]['Enums']["user_role"],"p_user": string }; Returns: undefined
                           },
"admin_set_subject_editors":
{ Args: { "p_subjects": (Database["public"]['Enums']["subject_code"])[],"p_user": string }; Returns: undefined
                           },
"apply_srs":
{ Args: { "p_format": Database["public"]['Enums']["play_format"],"p_mode": Database["public"]['Enums']["play_mode"],"p_stats": Json,"p_user": string }; Returns: Json
                           },
"attendance_no_from_login":
{ Args: { "p_login_id": string,"p_prefix": string }; Returns: number
                           },
"can_edit_set":
{ Args: { "p_set": string }; Returns: boolean
                           },
"can_manage_user":
{ Args: { "p_user": string }; Returns: boolean
                           },
"can_review_set":
{ Args: { "p_set": string }; Returns: boolean
                           },
"class_deletion_plan":
{ Args: { "p_class_id": string }; Returns: {
              "delete_account": boolean,"display_name": string,"login_id": string,"user_id": string
            }[]
                           },
"compute_effective_wpm":
{ Args: { "p_accuracy": number,"p_wpm": number }; Returns: number
                           },
"compute_eval_rank":
{ Args: { "p_accuracy": number,"p_effective_wpm": number }; Returns: Database["public"]['Enums']["eval_rank"]
                           },
"exam_target_chars":
{ Args: { "p_time_limit_sec": number }; Returns: number
                           },
"fill_attendance_from_login":
{ Args: { "p_class_id": string }; Returns: number
                           },
"get_class_overview":
{ Args: { "p_class_id": string }; Returns: {
              "attendance_no": number,"best_effective_wpm": number,"display_name": string,"eval_attempt_id": string,"eval_effective_wpm": number,"eval_leave_count": number,"eval_rank": Database["public"]['Enums']["eval_rank"],"eval_started_at": string,"eval_status": Database["public"]['Enums']["attempt_status"],"joined_at": string,"keys_7d": number,"last_played_at": string,"level": number,"login_id": string,"plays_7d": number,"recent_accuracy": number,"streak_days": number,"user_id": string,"xp": number
            }[]
                           },
"get_class_period_summary":
{ Args: { "p_class_id": string,"p_from": string,"p_to": string }; Returns: {
              "attendance_no": number,"display_name": string,"exam_accuracy": number,"exam_effective_wpm": number,"exam_submitted_at": string,"exam_title": string,"exam_wpm": number,"graduated_count": number,"login_id": string,"study_days": number,"total_keys": number,"user_id": string
            }[]
                           },
"get_class_retention":
{ Args: { "p_class_id": string }; Returns: {
              "due_today": number,"learning": number,"mastered": number,"member_count": number,"subject": Database["public"]['Enums']["subject_code"],"total_questions": number
            }[]
                           },
"get_daily_progress":
{ Args: { "p_days"?: number,"p_user_id"?: string }; Returns: {
              "best_effective_wpm": number,"correct_keys": number,"day": string,"duration_sec": number,"misses": number,"plays": number
            }[]
                           },
"get_evaluation_report":
{ Args: { "p_attempt_id": string }; Returns: Json
                           },
"get_exam_results":
{ Args: { "p_exam_id": string }; Returns: {
              "accuracy": number,"attempt_id": string,"attempts_used": number,"attendance_no": number,"display_name": string,"effective_wpm": number,"eval_rank": Database["public"]['Enums']["eval_rank"],"flags": (string)[],"leave_count": number,"login_id": string,"other_flags": boolean,"submitted_at": string,"submitted_count": number,"user_id": string,"wpm": number
            }[]
                           },
"get_leaderboard":
{ Args: { "p_class_id"?: string,"p_limit"?: number,"p_mode"?: Database["public"]['Enums']["play_mode"],"p_period"?: string,"p_subject"?: Database["public"]['Enums']["subject_code"] }; Returns: {
              "accuracy": number,"achieved_at": string,"can_review": boolean,"current_title": string,"display_name": string,"effective_wpm": number,"is_me": boolean,"level": number,"mode": Database["public"]['Enums']["play_mode"],"rank": number,"session_id": string,"wpm": number
            }[]
                           },
"get_my_srs_stages":
{ Args: { "p_ids": (string)[] }; Returns: string
                           },
"get_my_unit_stats":
{ Args: { "p_course_ids"?: (string)[] }; Returns: {
              "course_id": string,"due_today": number,"learning": number,"mastered": number,"unit_id": string
            }[]
                           },
"get_question_coverage":
{ Args: Record<PropertyKey, never>; Returns: {
              "course_id": string,"draft": number,"published": number,"published_unreviewed": number,"review": number,"suspended": number,"unit_id": string
            }[]
                           },
"get_retention_summary":
{ Args: { "p_user_id"?: string }; Returns: {
              "due_today": number,"stage_0": number,"stage_1": number,"stage_2": number,"stage_3": number,"stage_4": number,"stage_5": number,"subject": Database["public"]['Enums']["subject_code"],"total_questions": number
            }[]
                           },
"get_review_queue":
{ Args: { "p_limit"?: number,"p_subject"?: Database["public"]['Enums']["subject_code"] }; Returns: {
              "difficulty": number,"display_text": string,"explanation": string,"extra": Json,"id": string,"input_type": Database["public"]['Enums']["input_type"],"is_new": boolean,"kind": Database["public"]['Enums']["question_kind"],"prompt_hint": string,"reading_kana": string,"srs_due_on": string,"srs_stage": number,"subject": Database["public"]['Enums']["subject_code"],"unit": string
            }[]
                           },
"get_subject_mastery":
{ Args: { "p_user_id"?: string }; Returns: {
              "attempts": number,"practiced_questions": number,"subject": Database["public"]['Enums']["subject_code"],"total_questions": number,"wrong_attempts": number
            }[]
                           },
"get_today_review":
{ Args: { "p_subject"?: Database["public"]['Enums']["subject_code"] }; Returns: Json
                           },
"get_unit_progress":
{ Args: { "p_course_ids"?: (string)[] }; Returns: {
              "course_id": string,"due_today": number,"explain": number,"learning": number,"mastered": number,"total": number,"unit_id": string
            }[]
                           },
"get_unit_question_totals":
{ Args: { "p_course_ids"?: (string)[] }; Returns: {
              "course_id": string,"explain": number,"total": number,"unit_id": string
            }[]
                           },
"get_weakness_candidates":
{ Args: { "p_limit"?: number,"p_subject"?: Database["public"]['Enums']["subject_code"] }; Returns: {
              "difficulty": number,"display_text": string,"explanation": string,"extra": Json,"id": string,"input_type": Database["public"]['Enums']["input_type"],"kind": Database["public"]['Enums']["question_kind"],"prompt_hint": string,"reading_kana": string,"unit": string
            }[]
                           },
"import_official_questions":
{ Args: { "p_course_id": string,"p_rows": Json,"p_suspend_missing"?: boolean }; Returns: Json
                           },
"is_admin":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"is_class_member":
{ Args: { "cid": string }; Returns: boolean
                           },
"is_class_teacher":
{ Args: { "cid": string }; Returns: boolean
                           },
"is_subject_editor":
{ Args: { "p_subject": Database["public"]['Enums']["subject_code"] }; Returns: boolean
                           },
"is_teacher":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"is_teacher_of":
{ Args: { "student": string }; Returns: boolean
                           },
"join_class":
{ Args: { "p_attendance_no"?: number,"p_join_code": string }; Returns: string
                           },
"jst_today":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"level_for_xp":
{ Args: { "p_xp": number }; Returns: number
                           },
"list_my_exams":
{ Args: Record<PropertyKey, never>; Returns: {
              "attempts_used": number,"class_name": string,"closes_at": string,"exam_id": string,"is_open": boolean,"is_upcoming": boolean,"max_attempts": number,"opens_at": string,"subject": Database["public"]['Enums']["subject_code"],"time_limit_sec": number,"title": string
            }[]
                           },
"list_ranking_reviews":
{ Args: { "p_limit"?: number,"p_status"?: string }; Returns: {
              "accuracy": number,"correct_keys": number,"created_at": string,"display_name": string,"duration_sec": number,"effective_wpm": number,"login_id": string,"mode": Database["public"]['Enums']["play_mode"],"ranking_note": string,"ranking_status": string,"reviewed_at": string,"reviewer_name": string,"session_id": string,"subject": Database["public"]['Enums']["subject_code"],"user_id": string,"wpm": number
            }[]
                           },
"log_evaluation_event":
{ Args: { "p_attempt_id": string,"p_away_ms"?: number,"p_kind": string }; Returns: number
                           },
"move_class_member":
{ Args: { "p_attendance_no"?: number,"p_from_class_id": string,"p_to_class_id": string,"p_user_id": string }; Returns: number
                           },
"my_class_ids":
{ Args: Record<PropertyKey, never>; Returns: string[]
                           },
"my_student_ids":
{ Args: Record<PropertyKey, never>; Returns: string[]
                           },
"pick_evaluation_questions":
{ Args: { "p_subject": Database["public"]['Enums']["subject_code"],"p_target_chars": number }; Returns: Json
                           },
"record_practice_range":
{ Args: { "p_name"?: string,"p_unit_ids": (string)[] }; Returns: string
                           },
"reissue_join_code":
{ Args: { "p_class_id": string }; Returns: string
                           },
"reset_display_name":
{ Args: { "p_user": string }; Returns: string
                           },
"review_day_status":
{ Args: { "p_subject"?: Database["public"]['Enums']["subject_code"] }; Returns: Json
                           },
"review_questions":
{ Args: { "p_action": string,"p_ids": (string)[],"p_note"?: string }; Returns: number
                           },
"save_question_set":
{ Args: { "p_questions": Json,"p_set_id": string }; Returns: number
                           },
"set_attendance_no":
{ Args: { "p_attendance_no": number,"p_class_id": string,"p_user_id": string }; Returns: undefined
                           },
"set_join_code_enabled":
{ Args: { "p_class_id": string,"p_enabled": boolean }; Returns: undefined
                           },
"set_ranking_status":
{ Args: { "p_note"?: string,"p_session_id": string,"p_status": string }; Returns: string
                           },
"set_student_display_name":
{ Args: { "p_name": string,"p_user": string }; Returns: string
                           },
"srs_interval_days":
{ Args: { "p_stage": number }; Returns: number
                           },
"start_evaluation_test":
{ Args: { "p_subject"?: Database["public"]['Enums']["subject_code"],"p_target_chars"?: number,"p_time_limit_sec"?: number }; Returns: Json
                           },
"start_exam_attempt":
{ Args: { "p_exam_id": string }; Returns: Json
                           },
"start_play_session":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"submit_evaluation_test":
{ Args: { "p": Json }; Returns: Json
                           },
"submit_play_session":
{ Args: { "p": Json }; Returns: Json
                           },
"submit_practice_session":
{ Args: { "p": Json }; Returns: Json
                           }
          }
          Enums: {
            "attempt_status": "in_progress"|"submitted"|"abandoned","eval_rank": "S"|"A"|"B"|"C"|"D","input_type": "romaji"|"english"|"code","play_format": "learning"|"quiz","play_mode": "score_attack"|"precision"|"rpg_battle"|"endless"|"weakness"|"review"|"evaluation","question_kind": "term"|"year"|"formula"|"sentence"|"reorder"|"cloze"|"explain"|"code","question_origin": "teacher"|"ai_draft"|"legacy","question_status": "draft"|"review"|"published"|"suspended","subject_code": "japanese"|"math"|"english"|"science"|"social"|"info"|"cross","user_role": "student"|"teacher"|"admin"
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
      Row: infer R
    }
    ? R
    : never
  : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
  ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
      Insert: infer I
    }
    ? I
    : never
  : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
  ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
      Update: infer U
    }
    ? U
    : never
  : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
  ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
  : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "public": {
          Enums: {
            "attempt_status": ["in_progress", "submitted", "abandoned"],"eval_rank": ["S", "A", "B", "C", "D"],"input_type": ["romaji", "english", "code"],"play_format": ["learning", "quiz"],"play_mode": ["score_attack", "precision", "rpg_battle", "endless", "weakness", "review", "evaluation"],"question_kind": ["term", "year", "formula", "sentence", "reorder", "cloze", "explain", "code"],"question_origin": ["teacher", "ai_draft", "legacy"],"question_status": ["draft", "review", "published", "suspended"],"subject_code": ["japanese", "math", "english", "science", "social", "info", "cross"],"user_role": ["student", "teacher", "admin"]
          }
        }
} as const
