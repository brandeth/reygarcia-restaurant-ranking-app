"use client";

import { useSyncExternalStore } from "react";

import { replayAnswers, type Answer } from "@/lib/ranking/insertion";
import { placeAt, rankedPlaces, type GuestData } from "./guest-data";
import { sampleDataset } from "./sample-data";

/*
 * The guest's map lives in this tab only (sessionStorage), seeded from the
 * London sample. It never touches the database, and closing the tab ends it.
 */

const KEY = "tastemap:guest:v1";

const SEED: GuestData = {
  places: sampleDataset.places,
  comparisons: sampleDataset.comparisons,
  edited: false,
};

let current: GuestData | null = null;
const listeners = new Set<() => void>();
/** Deleted while its sheet is still closing: show nothing, not "not found". */
const leaving = new Set<string>();

function read(): GuestData {
  if (current) return current;
  try {
    const raw = sessionStorage.getItem(KEY);
    const saved = raw ? (JSON.parse(raw) as GuestData) : null;
    current = saved && Array.isArray(saved.places) && Array.isArray(saved.comparisons) ? saved : SEED;
  } catch {
    current = SEED; // storage blocked or corrupted: start from the sample
  }
  return current;
}

function write(next: GuestData | null) {
  current = next ?? SEED;
  try {
    if (next) sessionStorage.setItem(KEY, JSON.stringify(next));
    else sessionStorage.removeItem(KEY);
  } catch {
    // Can't save (private mode, full): the changes still last until reload.
  }
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function updateGuest(change: (data: GuestData) => GuestData) {
  const next = change(read());
  if (next !== current) write(next);
}

export function resetGuest() {
  leaving.clear();
  write(null);
}

/** Deletes after the sheet showing it has started to close. */
export function markLeaving(id: string) {
  leaving.add(id);
}

export function isLeaving(id: string) {
  return leaving.has(id);
}

/** The server (and hydration) always sees the sample; the tab's copy follows. */
export function useGuestData(): GuestData {
  return useSyncExternalStore(subscribe, read, () => SEED);
}

const noop = () => () => {};

/** False during the server render and hydration, when the tab's copy isn't known yet. */
export function useHydrated(): boolean {
  return useSyncExternalStore(noop, () => true, () => false);
}

export function today() {
  return new Date().toISOString().slice(0, 10);
}

/**
 * The guest's version of placeByAnswers: replays the answers against the
 * ranking as it is now, so a change in another sheet can't misplace it.
 */
export async function placeGuestByAnswers(
  id: string,
  answers: Answer[],
): Promise<{ rank?: number; error?: string; stale?: boolean }> {
  const ids = rankedPlaces(read().places)
    .filter((p) => p.id !== id)
    .map((p) => p.id);
  const step = replayAnswers(ids, answers);
  if (!step?.done) {
    return { stale: true, error: "Your ranking has changed since you started, so the questions have to start again." };
  }
  const date = today();
  updateGuest((data) =>
    placeAt(
      data,
      id,
      step.rank,
      answers.map((answer) => ({
        aId: id,
        bId: answer.opponentId,
        result: answer.result === "win" ? "a" : answer.result === "loss" ? "b" : "tie",
        date,
      })),
    ),
  );
  return { rank: step.rank };
}

export function getGuestData(): GuestData {
  return read();
}
