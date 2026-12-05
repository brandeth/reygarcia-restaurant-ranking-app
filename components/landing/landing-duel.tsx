"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type KeyboardEvent } from "react";

import { PlaceAvatar } from "@/components/places/place-avatar";
import { replayAnswers, type Answer } from "@/lib/ranking/insertion";
import type { Place } from "@/lib/places/types";

type Props = {
  /** The place the visitor pretends to have just eaten at. */
  subject: Place;
  /** The list it goes into, #1 first. */
  ranked: Place[];
};

// Rows: avatar, name, details, key hint. The name's row takes up any spare
// height, so a name that wraps doesn't push one card's details out of line
// with the other's.
const choiceClass =
  "grid min-w-0 grid-rows-[auto_1fr_auto_auto] items-center justify-items-center gap-2 rounded-xl border border-border-strong bg-bg-secondary px-3 pt-6 pb-5 text-center wrap-break-word transition-colors hover:border-primary hover:bg-primary-subtle sm:px-5";

/**
 * The real ranking rule (binary insertion), on the landing page: a few
 * questions place a new place in the sample top ten. Nothing is saved.
 */
export function LandingDuel({ subject, ranked }: Props) {
  const [answers, setAnswers] = useState<Answer[]>([]);
  const resultRef = useRef<HTMLHeadingElement>(null);
  const firstChoiceRef = useRef<HTMLButtonElement>(null);
  const ids = ranked.map((p) => p.id);
  // Answers only ever come from this list, so a step always exists.
  const step = replayAnswers(ids, answers)!;
  const opponent = step.done ? undefined : ranked.find((p) => p.id === step.opponentId);

  // Buttons that disappear (the choices, Try again, Undo) hand focus on.
  // A new object per request, so asking twice still moves it.
  const [focus, setFocus] = useState<{ to: "result" | "choice" } | null>(null);
  useEffect(() => {
    if (focus?.to === "result") resultRef.current?.focus();
    if (focus?.to === "choice") firstChoiceRef.current?.focus();
  }, [focus]);

  function undo() {
    if (answers.length === 0) return;
    setAnswers(answers.slice(0, -1));
    // Undo turns itself off at the first question.
    if (answers.length === 1) setFocus({ to: "choice" });
  }

  function answer(result: Answer["result"]) {
    if (step.done) return;
    const next = [...answers, { opponentId: step.opponentId, result }];
    setAnswers(next);
    if (replayAnswers(ids, next)?.done) setFocus({ to: "result" });
  }

  function onKeyDown(event: KeyboardEvent) {
    if (event.repeat || event.ctrlKey || event.metaKey || event.altKey || step.done) return;
    const actions: Record<string, () => void> = {
      ArrowLeft: () => answer("win"),
      "1": () => answer("win"),
      ArrowRight: () => answer("loss"),
      "2": () => answer("loss"),
      "0": () => answer("tie"),
      Backspace: undo,
    };
    const action = actions[event.key];
    if (!action) return;
    event.preventDefault();
    action();
  }

  if (step.done) {
    const list = [...ranked];
    list.splice(step.rank - 1, 0, subject);
    const shown = list.slice(Math.max(0, step.rank - 2), step.rank + 1);
    return (
      <div className="grid gap-6 rounded-xl bg-surface p-5 text-text-secondary shadow-lg sm:p-7">
        <div aria-live="polite" className="text-center">
          <h3 ref={resultRef} tabIndex={-1} className="font-display text-2xl font-semibold outline-none sm:text-[1.75rem]">
            {subject.name} is your #{step.rank}.
          </h3>
          <p className="mt-1">
            {answers.length} {answers.length === 1 ? "question" : "questions"} placed it among {ranked.length + 1}{" "}
            places. No stars, no averages.
          </p>
        </div>
        <ol role="list" className="grid gap-1">
          {shown.map((place) => {
            const rank = list.indexOf(place) + 1;
            const isNew = place.id === subject.id;
            return (
              <li
                key={place.id}
                className={`flex items-center gap-3 rounded-lg border px-3 py-2 ${
                  isNew ? "border-primary bg-primary-subtle" : "border-transparent"
                }`}
              >
                <span className="w-8 text-center font-display text-2xl font-semibold text-text-primary tabular-nums">
                  {rank}
                </span>
                <PlaceAvatar place={place} />
                <span className="min-w-0 flex-1 truncate font-semibold text-text-primary">{place.name}</span>
                {isNew && <span className="text-sm font-semibold text-primary">New</span>}
              </li>
            );
          })}
        </ol>
        <div className="flex flex-wrap items-center justify-center gap-2">
          <Link
            href="/guest"
            className="inline-flex h-11 items-center rounded-full bg-primary px-5 font-semibold text-on-primary hover:bg-primary-hover"
          >
            Rank the whole London map
          </Link>
          <button
            type="button"
            onClick={() => {
              setAnswers([]);
              setFocus({ to: "choice" });
            }}
            className="h-11 rounded-full px-4 font-semibold text-text-primary hover:bg-bg-tertiary"
          >
            Try again
          </button>
        </div>
      </div>
    );
  }

  return (
    // Shortcuts work anywhere inside the card, as in the app. Centred and
    // symmetrical: the two places are the point, everything else frames them.
    <div
      role="group"
      aria-label="Ranking demo"
      onKeyDown={onKeyDown}
      className="grid gap-6 rounded-xl bg-surface p-5 text-center text-text-secondary shadow-lg sm:p-7"
    >
      <div className="grid justify-items-center gap-2">
        <p className="text-xs font-semibold tracking-wide uppercase">
          Question {step.question} of{" "}
          {step.maxQuestions === step.question ? step.maxQuestions : `up to ${step.maxQuestions}`}
        </p>
        <h3 className="font-display text-2xl font-semibold text-text-primary sm:text-[1.75rem]">Which was better?</h3>
        <div aria-hidden="true" className="flex w-36 gap-1">
          {Array.from({ length: step.maxQuestions }, (_, i) => (
            <span key={i} className={`h-1 flex-1 rounded-full ${i < step.question ? "bg-primary" : "bg-border"}`} />
          ))}
        </div>
      </div>

      <p aria-live="polite" className="sr-only">
        Question {step.question}: {subject.name}, or {opponent?.name}?
      </p>

      <div className="relative grid grid-cols-2 gap-3 sm:gap-4">
        {[
          { place: subject, result: "win" as const, key: "←", keys: "ArrowLeft 1", ref: firstChoiceRef },
          { place: opponent!, result: "loss" as const, key: "→", keys: "ArrowRight 2", ref: undefined },
        ].map(({ place, result, key, keys, ref }) => (
          <button
            key={result}
            ref={ref}
            type="button"
            onClick={() => answer(result)}
            aria-keyshortcuts={keys}
            className={choiceClass}
          >
            <PlaceAvatar place={place} size="lg" />
            <span className="font-display text-lg leading-tight font-semibold text-text-primary sm:text-xl">
              {place.name}
              <span className="sr-only"> was better.</span>
            </span>
            <span className="text-sm">
              {place.cuisine} · {place.area}
            </span>
            <kbd
              aria-hidden="true"
              className="hidden rounded border border-border-strong px-1.5 text-xs font-semibold pointer-fine:inline"
            >
              {key}
            </kbd>
          </button>
        ))}
        {/* Sits in the gap between the two, so the pair reads as a choice (from 640px; phones lack the room). */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-1/2 hidden size-9 -translate-1/2 place-items-center rounded-full border border-border-strong bg-surface text-xs font-semibold text-text-primary sm:grid"
        >
          or
        </span>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-2">
        <button
          type="button"
          onClick={() => answer("tie")}
          aria-keyshortcuts="0"
          className="inline-flex h-10 items-center gap-2 rounded-full border border-border-strong px-5 text-sm font-semibold text-text-primary hover:bg-bg-tertiary"
        >
          Too close to call
          <kbd aria-hidden="true" className="hidden rounded border border-border-strong px-1.5 text-xs pointer-fine:inline">
            0
          </kbd>
        </button>
        <button
          type="button"
          disabled={answers.length === 0}
          onClick={undo}
          aria-keyshortcuts="Backspace"
          className="inline-flex h-10 items-center gap-1.5 rounded-full px-4 text-sm font-semibold text-text-primary hover:bg-bg-tertiary disabled:opacity-40 disabled:hover:bg-transparent"
        >
          <svg
            viewBox="0 0 24 24"
            width="16"
            height="16"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M9 14 4 9l5-5" />
            <path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11" />
          </svg>
          Undo
        </button>
      </div>
    </div>
  );
}
