"use client";

import { useState, useTransition } from "react";

type Props = {
  label: string;
  /** Names the confirmation for screen readers. */
  groupLabel: string;
  question: string;
  confirmLabel: string;
  pendingLabel: string;
  action: () => Promise<{ error?: string }>;
};

/** A quiet button that asks once, in place, before doing something costly to redo. */
export function TwoStepButton({ label, groupLabel, question, confirmLabel, pendingLabel, action }: Props) {
  const [asking, setAsking] = useState(false);
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();
  const quiet = "h-9 rounded-full pointer-coarse:h-11 px-3 text-sm font-semibold hover:bg-bg-tertiary disabled:opacity-70";

  if (!asking) {
    return (
      <button type="button" onClick={() => setAsking(true)} className={`${quiet} -ml-3 justify-self-start text-text-secondary`}>
        {label}
      </button>
    );
  }

  return (
    <div role="group" aria-label={groupLabel} className="grid gap-1">
      <p className="m-0! text-sm text-text-secondary">{question}</p>
      <div className="-ml-3 flex gap-1">
        <button
          type="button"
          disabled={pending}
          className={`${quiet} text-danger`}
          onClick={() =>
            startTransition(async () => {
              const result = await action();
              setError(result.error);
              if (!result.error) setAsking(false);
            })
          }
        >
          {pending ? pendingLabel : confirmLabel}
        </button>
        <button type="button" autoFocus className={`${quiet} text-text-primary`} onClick={() => setAsking(false)}>
          Keep it
        </button>
      </div>
      {error && (
        <p role="alert" className="m-0! text-sm text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
