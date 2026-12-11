import { z } from "zod";

/** get_evaluation_report の戻り値 */
const subjectSchema = z.enum(["japanese", "math", "english", "science", "social", "info"]);
const num = z.coerce.number();

export const evaluationEventSchema = z.object({
  kind: z.enum(["hidden", "blur", "return", "paste"]),
  at: z.string(),
  elapsed_ms: num,
  away_ms: num.optional(),
});

export const evaluationReportSchema = z.object({
  attempt: z.object({
    id: z.string(),
    subject: subjectSchema.nullable(),
    time_limit_sec: num,
    status: z.enum(["in_progress", "submitted", "abandoned"]),
    started_at: z.string(),
    submitted_at: z.string().nullable(),
    question_count: num,
    leave_count: num,
    events: z.array(evaluationEventSchema),
    paste_count: num.default(0),
    interval_cv: num.nullable().default(null),
    flags: z.array(z.string()).default([]),
    exam: z.object({ id: z.string(), title: z.string(), class_name: z.string() }).nullable().default(null),
  }),
  student: z.object({
    id: z.string(),
    display_name: z.string(),
    classes: z.array(z.string()),
  }),
  is_owner: z.boolean(),
  session: z
    .object({
      id: z.string(),
      duration_sec: num,
      correct_keys: num,
      miss_count: num,
      max_combo: num,
      questions_answered: num,
      no_miss_questions: num,
      time_series_wpm: z.array(num),
      tab_blur_count: num,
      wpm: num,
      accuracy: num,
      effective_wpm: num,
      eval_rank: z.enum(["S", "A", "B", "C", "D"]),
      xp_gained: num,
    })
    .nullable(),
  questions: z.array(
    z.object({
      question_id: z.string(),
      display_text: z.string(),
      reading_kana: z.string().nullable(),
      input_type: z.enum(["romaji", "english", "code"]),
      difficulty: num,
      correct_keys: num,
      misses: num,
      elapsed_ms: num,
      completed: z.boolean(),
    }),
  ),
});

export type EvaluationReport = z.infer<typeof evaluationReportSchema>;
export type EvaluationEvent = z.infer<typeof evaluationEventSchema>;
