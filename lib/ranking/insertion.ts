/**
 * Binary insertion by head-to-head questions.
 *
 * The state is just the answers given so far: replaying them against the
 * ranked list yields the next question or the final rank. Undo drops the last
 * answer, resuming replays saved ones, and the server replays them again
 * before writing, so a rank is never taken on trust from the browser.
 */

export type Answer = {
  opponentId: string;
  /** From the point of view of the place being ranked. */
  result: "win" | "loss" | "tie";
};

export type RankingStep =
  | { done: false; opponentId: string; question: number; maxQuestions: number }
  | { done: true; rank: number };

/** Most questions needed to place something among `n` ranked places. */
export function maxQuestionsFor(n: number): number {
  return n <= 0 ? 0 : Math.floor(Math.log2(n)) + 1;
}

/**
 * @param rankedIds ranked places in order (#1 first), without the one being ranked
 * @returns the next step, or null when the answers don't fit this list (for
 *   example because the ranking changed since they were given)
 */
export function replayAnswers(
  rankedIds: readonly string[],
  answers: readonly Answer[],
): RankingStep | null {
  let low = 0;
  let high = rankedIds.length;
  let tiedRank: number | null = null;

  for (const answer of answers) {
    if (tiedRank !== null || low >= high) return null; // already decided
    const middle = (low + high) >> 1;
    if (rankedIds[middle] !== answer.opponentId) return null;

    if (answer.result === "win") high = middle;
    else if (answer.result === "loss") low = middle + 1;
    else if (answer.result === "tie") tiedRank = middle + 2; // just below it (1-based)
    else return null;
  }

  if (tiedRank !== null) return { done: true, rank: tiedRank };
  if (low >= high) return { done: true, rank: low + 1 };
  return {
    done: false,
    opponentId: rankedIds[(low + high) >> 1],
    question: answers.length + 1,
    maxQuestions: answers.length + maxQuestionsFor(high - low),
  };
}
