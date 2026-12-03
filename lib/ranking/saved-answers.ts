import { replayAnswers, type Answer } from "./insertion";

/**
 * Half-finished rankings, kept in this browser only. They hold ids and answers,
 * never names or notes, and reach the database once the place is placed.
 */
const key = (placeId: string) => `tastemap:ranking:${placeId}`;

export function loadAnswers(
  placeId: string,
  rankedIds: readonly string[],
): { answers: Answer[]; outdated: boolean } {
  const none = { answers: [], outdated: false };
  try {
    const raw = localStorage.getItem(key(placeId));
    if (!raw) return none;
    const saved = JSON.parse(raw) as { rankedIds: string[]; answers: Answer[] };
    const sameRanking = JSON.stringify(saved.rankedIds) === JSON.stringify(rankedIds);
    if (sameRanking && replayAnswers(rankedIds, saved.answers)) {
      return { answers: saved.answers, outdated: false };
    }
    localStorage.removeItem(key(placeId));
    return { answers: [], outdated: true };
  } catch {
    return none; // storage blocked or corrupted: just start fresh
  }
}

export function saveAnswers(placeId: string, rankedIds: readonly string[], answers: Answer[]) {
  try {
    if (answers.length === 0) localStorage.removeItem(key(placeId));
    else localStorage.setItem(key(placeId), JSON.stringify({ rankedIds, answers }));
  } catch {
    // Not being able to save progress shouldn't stop the ranking.
  }
}

export function clearAnswers(placeId: string) {
  saveAnswers(placeId, [], []);
}
