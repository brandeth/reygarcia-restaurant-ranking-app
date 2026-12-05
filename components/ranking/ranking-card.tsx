"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useTransition, type KeyboardEvent } from "react";

import { PlaceAvatar } from "@/components/places/place-avatar";
import { replayAnswers, type Answer } from "@/lib/ranking/insertion";
import { clearAnswers, loadAnswers, saveAnswers } from "@/lib/ranking/saved-answers";
import type { Place } from "@/lib/places/types";

export type RankingCardProps = {
  /** The place being ranked (or re-ranked). */
  place: Place;
  /** Every other ranked place, #1 first. */
  ranked: Place[];
  closeHref: string;
  /** Saves the answers and returns where the place landed. */
  onPlace: (
    id: string,
    answers: Answer[],
  ) => Promise<{ rank?: number; error?: string; stale?: boolean }>;
};

/** Ignore a second tap that lands just as the question changes. */
const DOUBLE_TAP_MS = 200;

const quietButton =
  "inline-flex h-11 items-center rounded-full px-4 text-sm font-semibold text-text-primary hover:bg-bg-tertiary disabled:opacity-60";
const primaryButton =
  "inline-flex h-11 items-center rounded-full bg-primary px-6 font-semibold text-on-primary hover:bg-primary-hover disabled:opacity-70";

/**
 * "Which was better?" One question at a time, buttons first, with shortcuts.
 * Ranks are hidden while you choose, so a number can't sway the answer.
 */
export default function RankingCard({ place, ranked, closeHref, onPlace }: RankingCardProps) {
  // Snapshot: saving refreshes the page data underneath, but this run of
  // questions belongs to the list it started with.
  const [list] = useState(ranked);
  const [subject] = useState(place);
  const [ids] = useState(() => ranked.map((p) => p.id));
  const [restored] = useState(() => loadAnswers(place.id, ids));
  const [answers, setAnswers] = useState<Answer[]>(restored.answers);
  const [result, setResult] = useState<number | null>(null);
  const [error, setError] = useState<{ message: string; stale: boolean } | null>(null);
  const [pending, startTransition] = useTransition();
  const lastAnswerAt = useRef(0);
  const headingRef = useRef<HTMLHeadingElement>(null);

  const step = replayAnswers(ids, answers);
  const opponent = step && !step.done ? list.find((p) => p.id === step.opponentId) : undefined;
  const placed = result !== null;
  const decided = !step || step.done;

  // Each stage starts on its heading, not on an option: a stray Enter
  // shouldn't count as an answer. Shortcuts work from here too.
  useEffect(() => {
    headingRef.current?.focus();
  }, [placed, decided]);

  function submit(finalAnswers: Answer[]) {
    setError(null);
    startTransition(async () => {
      try {
        const outcome = await onPlace(subject.id, finalAnswers);
        if (outcome.rank) {
          clearAnswers(subject.id);
          setResult(outcome.rank);
          return;
        }
        if (outcome.stale) clearAnswers(subject.id);
        setError({ message: outcome.error ?? "Something went wrong.", stale: Boolean(outcome.stale) });
      } catch {
        setError({
          message: "We couldn't reach Tastemap. Your answers are safe: check your connection and try again.",
          stale: false,
        });
      }
    });
  }

  function update(next: Answer[]) {
    setAnswers(next);
    saveAnswers(subject.id, ids, next);
  }

  function answer(choice: Answer["result"]) {
    if (!opponent || pending) return;
    const now = performance.now();
    if (now - lastAnswerAt.current < DOUBLE_TAP_MS) return;
    lastAnswerAt.current = now;

    const next = [...answers, { opponentId: opponent.id, result: choice }];
    update(next);
    if (replayAnswers(ids, next)?.done) submit(next);
  }

  function undo() {
    if (answers.length === 0 || pending || placed) return;
    setError(null);
    update(answers.slice(0, -1));
  }

  function onKeyDown(event: KeyboardEvent) {
    // A held key must not answer several questions.
    if (event.repeat) {
      if (event.key === "Enter" || event.key === " ") event.preventDefault();
      return;
    }
    if (placed || event.ctrlKey || event.metaKey || event.altKey) return;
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

  if (placed) {
    return <Placed place={subject} rank={result} list={list} closeHref={closeHref} headingRef={headingRef} />;
  }

  // The rank is decided but not saved yet, or there was nothing to compare with.
  if (decided) {
    const first = list.length === 0;
    return (
      <div className="grid justify-items-center gap-4 px-6 pb-6 text-center">
        <h3 ref={headingRef} tabIndex={-1} className="text-2xl outline-none sm:text-[1.75rem]">
          {first ? "Your first ranked place" : pending ? "Placing it…" : "Not saved yet"}
        </h3>
        {first && (
          <p className="text-pretty">
            There&apos;s nothing to compare {subject.name} with yet, so it starts at #1. The next
            place you rank will have to beat it.
          </p>
        )}
        {error && (
          <p role="alert" className="text-sm font-medium text-danger">
            {error.message}
          </p>
        )}
        <div className="flex flex-wrap items-center justify-center gap-2">
          {error?.stale ? (
            // A full reload picks up the current ranking.
            <button type="button" className={primaryButton} onClick={() => window.location.reload()}>
              Start again
            </button>
          ) : (
            <button type="button" disabled={pending} className={primaryButton} onClick={() => submit(answers)}>
              {pending ? "Saving…" : first ? "Put it at #1" : "Try again"}
            </button>
          )}
          {!first && !error?.stale && (
            <button type="button" disabled={pending} className={quietButton} onClick={undo}>
              Change last answer
            </button>
          )}
          <Link href={closeHref} scroll={false} className={quietButton}>
            Rank later
          </Link>
        </div>
      </div>
    );
  }

  if (!opponent) return null;
  const { question, maxQuestions } = step;

  return (
    // Centred and symmetrical, like the landing page's demo: the two places
    // are the point, everything else frames them.
    <div onKeyDown={onKeyDown} className="grid gap-6 px-4 pb-6 text-center sm:px-6">
      <div className="grid justify-items-center gap-2">
        <p className="text-xs font-semibold tracking-wide uppercase">
          Question {question} of {maxQuestions === question ? maxQuestions : `up to ${maxQuestions}`}
        </p>
        <h3 ref={headingRef} tabIndex={-1} className="text-2xl outline-none sm:text-[1.75rem]">
          Which was better?
        </h3>
        <div aria-hidden="true" className="flex w-40 gap-1">
          {Array.from({ length: maxQuestions }, (_, i) => (
            <span
              key={i}
              className={`h-1 flex-1 rounded-full transition-colors ${i < question ? "bg-primary" : "bg-border"}`}
            />
          ))}
        </div>
        {restored.outdated && answers.length === 0 && (
          <p className="text-sm text-pretty">Your ranking changed since last time, so we&apos;ve started again.</p>
        )}
        {restored.answers.length > 0 && answers.length === restored.answers.length && (
          <p className="text-sm">Picking up where you left off.</p>
        )}
      </div>

      <p aria-live="polite" className="sr-only">
        Question {question} of {maxQuestions === question ? maxQuestions : `up to ${maxQuestions}`}:{" "}
        {subject.name}, or {opponent.name}?
      </p>

      <div className="relative grid grid-cols-2 gap-3 sm:gap-4">
        <Option place={subject} note={subject.rank === null ? "New" : "Re-ranking"} shortcut="←" keys="ArrowLeft 1" onChoose={() => answer("win")} />
        <Option place={opponent} shortcut="→" keys="ArrowRight 2" onChoose={() => answer("loss")} />
        {/* Sits in the gap between the two, so the pair reads as a choice (from 640px; phones lack the room). */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-1/2 hidden size-9 -translate-1/2 place-items-center rounded-full border border-border-strong bg-surface text-xs font-semibold text-text-primary sm:grid"
        >
          or
        </span>
      </div>

      <div className="grid justify-items-center gap-1">
        <div className="flex flex-wrap items-center justify-center gap-2">
          <button
            type="button"
            onClick={() => answer("tie")}
            aria-keyshortcuts="0"
            className="inline-flex h-11 items-center gap-2 rounded-full border border-border-strong px-5 text-sm font-semibold text-text-primary transition-colors hover:bg-bg-tertiary"
          >
            Too close to call <Key>0</Key>
          </button>
          <button
            type="button"
            onClick={undo}
            aria-keyshortcuts="Backspace"
            disabled={answers.length === 0}
            className="inline-flex h-11 items-center gap-1.5 rounded-full px-4 text-sm font-semibold text-text-primary hover:bg-bg-tertiary disabled:opacity-40 disabled:hover:bg-transparent"
          >
            <UndoIcon />
            Undo
          </button>
        </div>
        <Link
          href={closeHref}
          scroll={false}
          className="inline-flex h-11 items-center rounded-full px-4 text-sm font-semibold text-text-secondary underline-offset-2 hover:text-text-primary hover:underline"
        >
          {answers.length > 0 ? "Finish later" : subject.rank === null ? "Rank later" : `Keep at #${subject.rank}`}
        </Link>
      </div>
    </div>
  );
}

function UndoIcon() {
  return (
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
  );
}

function Key({ children }: { children: string }) {
  return (
    <kbd
      aria-hidden="true"
      className="hidden min-w-6 place-items-center rounded-sm border border-border-strong bg-bg-secondary px-1.5 font-body text-xs font-semibold text-text-secondary pointer-fine:inline-grid"
    >
      {children}
    </kbd>
  );
}

function Option({
  place,
  note,
  shortcut,
  keys,
  onChoose,
}: {
  place: Place;
  note?: string;
  /** The key hint shown to mouse users. */
  shortcut: string;
  /** The same keys for assistive tech, which can't see the (aria-hidden) hint. */
  keys: string;
  onChoose: () => void;
}) {
  return (
    // Rows: avatar, name, details, key hint. The name's row takes up any spare
    // height, so a name that wraps doesn't knock one card's details out of
    // line with the other's. The note sits on the top edge, outside the rows.
    <button
      type="button"
      onClick={onChoose}
      aria-keyshortcuts={keys}
      className="relative grid min-h-52 min-w-0 grid-rows-[auto_1fr_auto_auto] items-center justify-items-center gap-2 rounded-xl border border-border-strong bg-bg-secondary px-3 pt-6 pb-4 text-center shadow-sm transition-[border-color,background-color,transform] hover:border-primary hover:bg-primary-subtle motion-safe:active:scale-[0.98] sm:px-5"
    >
      <PlaceAvatar place={place} size="lg" />
      <span className="max-w-full font-display text-base leading-tight font-semibold wrap-break-word hyphens-auto text-text-primary sm:text-xl">
        {place.name}
        <span className="sr-only"> was better.</span>
      </span>
      <span className="grid max-w-full gap-0.5 text-sm wrap-break-word text-text-secondary">
        <span>{[place.cuisine, place.specialty].filter(Boolean).join(" · ")}</span>
        {place.area && <span>{place.area}</span>}
      </span>
      <Key>{shortcut}</Key>
      {/* Last, so it's read after the name. */}
      {note && (
        <span className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full border border-border-strong bg-surface px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap text-text-primary">
          <span className="sr-only">, </span>
          {note}
        </span>
      )}
    </button>
  );
}

/** The payoff: where it landed, between its new neighbours. */
function Placed({
  place,
  rank,
  list,
  closeHref,
  headingRef,
}: {
  place: Place;
  rank: number;
  list: Place[];
  closeHref: string;
  headingRef: React.RefObject<HTMLHeadingElement | null>;
}) {
  const order = [...list.slice(0, rank - 1), place, ...list.slice(rank - 1)];
  const start = Math.max(0, Math.min(rank - 3, order.length - 5));
  const neighbours = order.slice(start, start + 5);

  return (
    <div className="grid gap-6 px-4 pb-6 sm:px-6">
      <div className="text-center">
        {/* Focused on arrival, so screen readers hear the result. */}
        <h3 ref={headingRef} tabIndex={-1} className="text-2xl outline-none sm:text-[1.75rem]">
          {place.name} is your #{rank}
        </h3>
        <p className="mt-1 text-sm">
          {rank === 1 ? "A new top pick." : `Placed at #${rank} of ${order.length}.`}
        </p>
      </div>
      <ol role="list" start={start + 1} aria-label="Around it in your ranking" className="grid gap-1">
        {neighbours.map((p, i) => {
          const isNew = p.id === place.id;
          return (
            <li
              key={p.id}
              className={`flex items-center gap-3 rounded-lg border px-3 py-2 ${
                isNew
                  ? "border-primary bg-primary-subtle shadow-md motion-safe:animate-slot-in"
                  : "border-transparent"
              }`}
            >
              <span className="w-8 shrink-0 text-center font-display text-xl font-semibold text-text-primary tabular-nums">
                {start + i + 1}
              </span>
              <PlaceAvatar place={p} />
              <span className="min-w-0 truncate font-semibold text-text-primary">{p.name}</span>
            </li>
          );
        })}
      </ol>
      <div className="flex justify-center">
        <Link href={closeHref} scroll={false} className={primaryButton}>
          Done
        </Link>
      </div>
    </div>
  );
}
