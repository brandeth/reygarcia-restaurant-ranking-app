"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { usePlaceActions } from "./place-actions";

type Props = { placeId: string; rankHref: string; className: string };

/** "I've been": want → been, then straight into the first comparison. */
export function BeenButton({ placeId, rankHref, className }: Props) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string>();
  const router = useRouter();
  const { markAsBeen } = usePlaceActions();

  return (
    <>
      <button
        type="button"
        disabled={pending}
        onClick={() =>
          startTransition(async () => {
            const result = await markAsBeen(placeId);
            setError(result.error);
            // "Rank later" is one tap away in there.
            if (!result.error) router.push(rankHref, { scroll: false });
          })
        }
        className={className}
      >
        {pending ? "Saving…" : "I've been"}
      </button>
      {error && (
        <p role="alert" className="m-0! w-full text-sm text-danger">
          {error}
        </p>
      )}
    </>
  );
}
