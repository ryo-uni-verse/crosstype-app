"use client";

import { useEffect, useRef } from "react";
import { useStore } from "zustand";
import { useShallow } from "zustand/react/shallow";
import { useLiveRegion } from "@/components/a11y/live-region";
import { announceAnswered, announceHint, announceMiss, announceQuestion, announceReveal } from "@/lib/a11y/announce";
import { fadeShownChars } from "@/lib/game/fade";
import type { SessionMode } from "@/lib/game/modes";
import type { GameSession } from "@/lib/game/session";
import { useDisplay } from "@/stores/display-store";

/**
 * タイピング画面の読み上げ（画面には表示しない）。
 * 出題・答え合わせ・ヒントは polite、ミス（設定で ON のとき）は assertive で伝える。
 */
export function TypingAnnouncer({
  session,
  allowKeyHints = true,
}: {
  session: GameSession<SessionMode>;
  /** 評価テスト（厳格モード）ではキーボードガイドと同じく次のキーを伝えない */
  allowKeyHints?: boolean;
}) {
  const v = useStore(
    session.store,
    useShallow((s) => ({
      question: s.question,
      index: s.index,
      total: s.total,
      targetText: s.targetText,
      progress: s.progress,
      hintLevel: s.hintLevel,
      fade: s.fade,
      revealed: s.revealed,
      missTick: s.missTick,
      nextKey: s.nextKey,
      completedTick: s.completedTick,
      lastAnswered: s.lastAnswered,
    })),
  );
  const announceKeys = useDisplay((s) => s.announceKeys);
  const polite = useLiveRegion("polite");
  const assertive = useLiveRegion("assertive");
  const { announce: say } = polite;
  const { announce: alert } = assertive;
  const seen = useRef({ completedTick: -1, hintLevel: 0, revealed: 0, missTick: 0 });

  // 出題が変わったとき（直前の答え合わせと続けて読む）
  useEffect(() => {
    if (!v.question || seen.current.completedTick === v.completedTick) return;
    seen.current.completedTick = v.completedTick;
    seen.current.hintLevel = 0;
    seen.current.revealed = 0;
    // 学習形式でも答えを隠している問題（フェードアウト）は、答えを読み上げない
    const quiz = session.isQuiz || v.fade > 0;
    const answered = v.lastAnswered && v.completedTick > 0 ? announceAnswered(v.lastAnswered.question, { firstTry: v.lastAnswered.firstTry, quiz }) : "";
    say(answered + announceQuestion(v.question, { index: v.index, total: v.total, quiz, target: v.targetText }));
  }, [session, say, v.question, v.completedTick, v.lastAnswered, v.index, v.total, v.targetText, v.fade]);

  // フェードアウトで 1 文字めくったとき
  useEffect(() => {
    if (!v.question || v.fade === 0 || v.revealed <= seen.current.revealed) return;
    seen.current.revealed = v.revealed;
    say(announceReveal(v.question, fadeShownChars(v.fade, v.revealed), v.targetText));
  }, [say, v.question, v.fade, v.revealed, v.targetText]);

  // ヒントが進んだとき
  useEffect(() => {
    if (!v.question || v.hintLevel <= seen.current.hintLevel) return;
    seen.current.hintLevel = v.hintLevel;
    say(announceHint(v.question, v.hintLevel, v.targetText, v.progress));
  }, [say, v.question, v.hintLevel, v.targetText, v.progress]);

  // ミスしたとき（設定で ON のときだけ）
  useEffect(() => {
    if (v.missTick === seen.current.missTick) return;
    seen.current.missTick = v.missTick;
    if (announceKeys) alert(announceMiss(allowKeyHints ? v.nextKey : null));
  }, [alert, announceKeys, allowKeyHints, v.missTick, v.nextKey]);

  return (
    <div data-testid="typing-announcer">
      {polite.region}
      {assertive.region}
    </div>
  );
}
