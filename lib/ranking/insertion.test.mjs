// Run with: npm test (Node strips the TypeScript types itself).
import assert from "node:assert/strict";
import { test } from "node:test";

import { maxQuestionsFor, replayAnswers } from "./insertion.ts";

const list = (n) => Array.from({ length: n }, (_, i) => `p${i + 1}`);

/** Answers truthfully for a place that belongs at `targetRank`. */
function placeAt(ids, targetRank) {
  const answers = [];
  for (;;) {
    const step = replayAnswers(ids, answers);
    assert.ok(step, "truthful answers must always fit the list");
    if (step.done) return { rank: step.rank, asked: answers.length };
    const opponentRank = ids.indexOf(step.opponentId) + 1;
    answers.push({ opponentId: step.opponentId, result: targetRank <= opponentRank ? "win" : "loss" });
  }
}

test("every position is reachable within the promised number of questions", () => {
  for (let n = 0; n <= 60; n++) {
    let most = 0;
    for (let target = 1; target <= n + 1; target++) {
      const { rank, asked } = placeAt(list(n), target);
      assert.equal(rank, target, `n=${n}`);
      most = Math.max(most, asked);
    }
    assert.equal(most, maxQuestionsFor(n), `n=${n}`);
  }
});

test("question counts stay small", () => {
  assert.equal(maxQuestionsFor(0), 0);
  assert.equal(maxQuestionsFor(1), 1);
  assert.equal(maxQuestionsFor(14), 4);
  assert.equal(maxQuestionsFor(30), 5);
  assert.equal(maxQuestionsFor(40), 6);
});

test("the first ever place takes #1 with no questions", () => {
  assert.deepEqual(replayAnswers([], []), { done: true, rank: 1 });
});

test("the stated maximum never grows as you answer", () => {
  const ids = list(14);
  for (let target = 1; target <= 15; target++) {
    const answers = [];
    let previous = Infinity;
    for (;;) {
      const step = replayAnswers(ids, answers);
      if (step.done) break;
      assert.ok(step.maxQuestions <= previous);
      assert.equal(step.question, answers.length + 1);
      previous = step.maxQuestions;
      const opponentRank = ids.indexOf(step.opponentId) + 1;
      answers.push({ opponentId: step.opponentId, result: target <= opponentRank ? "win" : "loss" });
    }
  }
});

test("a tie places it directly below the other place and stops", () => {
  const ids = list(14); // first question is p8
  const tie = [{ opponentId: "p8", result: "tie" }];
  assert.deepEqual(replayAnswers(ids, tie), { done: true, rank: 9 });
  assert.equal(replayAnswers(ids, [...tie, { opponentId: "p4", result: "win" }]), null);
  assert.deepEqual(replayAnswers(["p1"], [{ opponentId: "p1", result: "tie" }]), { done: true, rank: 2 });
});

test("answers that don't fit the list are rejected", () => {
  const ids = list(14);
  assert.equal(replayAnswers(ids, [{ opponentId: "p1", result: "win" }]), null);
  assert.equal(replayAnswers(ids, [{ opponentId: "p8", result: "nonsense" }]), null);
  assert.equal(replayAnswers([], [{ opponentId: "p1", result: "win" }]), null);
  // The same answer stops fitting once the ranking has changed.
  const answers = [{ opponentId: "p8", result: "win" }];
  assert.ok(replayAnswers(ids, answers));
  assert.equal(replayAnswers(["new", ...ids], answers), null);
});
