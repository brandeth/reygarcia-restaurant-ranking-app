"use client";

import Link from "next/link";
import { startTransition, useActionState, useEffect, useRef, useState, type FormEvent } from "react";

import { ChoiceGroup, Field, SelectField, TextAreaField } from "@/components/ui/field";
import type { PlaceFormState } from "@/lib/places/actions";
import { CUISINE_GROUPS, CUISINE_SUGGESTIONS, PRICE_OPTIONS } from "@/lib/places/options";
import type { LatLng, Place, PlaceStatus } from "@/lib/places/types";
import { appendPhoto, type PhotoChange } from "@/lib/places/prepare-photo";
import { LocationPicker } from "./location-picker";
import { PhotoField } from "./photo-field";

type Props = {
  action: (prev: PlaceFormState, formData: FormData) => Promise<PlaceFormState>;
  place?: Place;
  fallbackCenter: LatLng;
  submitLabel: string;
  cancelHref?: string;
  /** Extra footer content, e.g. the delete button on edit. */
  footerStart?: React.ReactNode;
  /** Photos are stored for accounts only, so guests get a note instead. */
  photos?: boolean;
};

const initialState: PlaceFormState = {};

export function PlaceForm({
  action,
  place,
  fallbackCenter,
  submitLabel,
  cancelHref = "/map",
  footerStart,
  photos = true,
}: Props) {
  const [state, formAction, pending] = useActionState(action, initialState);
  const [status, setStatus] = useState<PlaceStatus>(place?.status ?? "want");
  const [price, setPrice] = useState<string>(place?.priceLevel ? String(place.priceLevel) : "");
  const formRef = useRef<HTMLFormElement>(null);
  const photoRef = useRef<PhotoChange>({ kind: "keep" });
  const [photoPreparing, setPhotoPreparing] = useState(false);
  const errors = state.fieldErrors ?? {};
  const wasRanked = place?.status === "been" && place.rank !== null;

  // Submit via a transition instead of the `action` prop so React doesn't
  // reset the form: a failed save must keep everything the user typed.
  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    // Saving now would silently leave the new photo out.
    if (photoPreparing) return;
    const formData = new FormData(event.currentTarget);
    appendPhoto(formData, photoRef.current);
    startTransition(() => formAction(formData));
  }

  // After a failed save, move focus to the first problem.
  useEffect(() => {
    if (!state.fieldErrors && !state.error) return;
    const form = formRef.current;
    const target =
      form?.querySelector<HTMLElement>('[aria-invalid="true"]') ??
      form?.querySelector<HTMLElement>('[role="alert"]');
    if (target) {
      if (target.tagName === "FIELDSET") target.querySelector<HTMLElement>("input")?.focus();
      else target.focus();
    }
  }, [state]);

  const location = place && place.lat !== null && place.lng !== null ? { lat: place.lat, lng: place.lng } : null;

  return (
    <form ref={formRef} onSubmit={onSubmit} noValidate className="flex min-h-0 flex-1 flex-col">
      <div className="relative grid flex-1 content-start gap-5 overflow-y-auto px-6 pb-6">
        {state.error && (
          <p role="alert" tabIndex={-1} className="rounded-md border border-danger/40 bg-danger/10 px-3 py-2 text-sm text-text-primary">
            {state.error}
          </p>
        )}

        <Field
          name="name"
          label="Name"
          required
          autoComplete="off"
          // showModal() focuses the first [autofocus] element: start on Name when adding.
          autoFocus={!place}
          defaultValue={place?.name}
          error={errors.name}
        />

        <ChoiceGroup
          name="status"
          legend="Status"
          required
          value={status}
          onChange={(v) => setStatus(v as PlaceStatus)}
          error={errors.status}
          options={[
            { value: "want", label: "Want to try", description: "On your list" },
            { value: "been", label: "Been here", description: "Rank it next" },
          ]}
        />
        {wasRanked && status === "want" && (
          <p role="status" className="-mt-3 text-sm text-text-secondary">
            Saving as want to try takes it out of your ranking (it&apos;s #{place?.rank} now).
          </p>
        )}

        <div className="grid gap-5 sm:grid-cols-2">
          <Field
            name="cuisine"
            label="Cuisine"
            list="cuisine-suggestions"
            autoComplete="off"
            placeholder="e.g. Basque"
            defaultValue={place?.cuisine === "Other" ? "" : place?.cuisine}
            error={errors.cuisine}
          />
          <SelectField
            name="cuisineGroup"
            label="Cuisine family"
            hint="Sets the avatar colour."
            defaultValue={place?.cuisineGroup ?? "other"}
            options={CUISINE_GROUPS}
            error={errors.cuisineGroup}
          />
        </div>
        <datalist id="cuisine-suggestions">
          {CUISINE_SUGGESTIONS.map((c) => (
            <option key={c} value={c} />
          ))}
        </datalist>

        <Field
          name="specialty"
          label="Known for"
          placeholder="e.g. Wood-fire grill"
          defaultValue={place?.specialty}
          error={errors.specialty}
        />

        <LocationPicker initial={location} fallbackCenter={fallbackCenter} error={errors.location} />

        <div className="grid gap-5 sm:grid-cols-2">
          <Field
            name="area"
            label="Neighbourhood"
            placeholder="e.g. Shoreditch"
            defaultValue={place?.area}
            error={errors.area}
          />
          <Field
            name="address"
            label="Address"
            autoComplete="off"
            defaultValue={place?.address}
            error={errors.address}
          />
        </div>

        <ChoiceGroup
          name="priceLevel"
          legend="Price"
          value={price}
          onChange={setPrice}
          error={errors.priceLevel}
          columns="grid-cols-2 sm:grid-cols-5"
          options={[
            { value: "", label: "Not sure" },
            ...PRICE_OPTIONS.map((p) => ({
              value: String(p.value),
              label: <span aria-label={`${p.label}, ${p.symbols}`}>{p.symbols}</span>,
              description: p.label,
            })),
          ]}
        />

        {status === "been" && (
          <div className="grid gap-5 sm:grid-cols-2">
            <Field
              name="visitedOn"
              label="Last visited"
              type="date"
              max={new Date().toISOString().slice(0, 10)}
              defaultValue={place?.visitedOn ?? ""}
              error={errors.visitedOn}
            />
            <Field
              name="visits"
              label="Visits"
              type="number"
              inputMode="numeric"
              min={1}
              max={999}
              defaultValue={place?.visits && place.visits > 0 ? place.visits : 1}
              error={errors.visits}
            />
          </div>
        )}

        <Field
          name="tags"
          label="Tags"
          hint="Separate with commas, e.g. date night, outdoor seating."
          autoComplete="off"
          defaultValue={place?.tags.map((t) => t.replace(/-/g, " ")).join(", ")}
          error={errors.tags}
        />

        <TextAreaField
          name="note"
          label="Note"
          hint="What to order, who to bring, whether it's worth the queue."
          defaultValue={place?.note}
          error={errors.note}
        />

        {photos ? (
          <PhotoField
            current={place?.photo ?? null}
            error={errors.photo}
            onPreparing={setPhotoPreparing}
            onChange={(change) => {
              photoRef.current = change;
            }}
          />
        ) : (
          <p className="text-sm">
            <span className="font-semibold text-text-primary">Photo</span>
            <br />
            Photos need an account. Sign up to add your own.
          </p>
        )}

        <Field
          name="website"
          label="Website"
          type="url"
          inputMode="url"
          placeholder="restaurant.co.uk"
          defaultValue={place?.website ?? ""}
          error={errors.website}
        />
      </div>

      <div className="flex items-center gap-3 border-t border-border bg-surface px-6 py-4">
        {footerStart}
        <div className="ml-auto flex items-center gap-3">
          <Link
            href={cancelHref}
            scroll={false}
            className="inline-flex h-11 items-center rounded-full px-4 text-sm font-semibold text-text-primary hover:bg-bg-tertiary"
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={pending}
            aria-disabled={photoPreparing}
            className="h-11 rounded-full bg-primary px-6 font-semibold text-on-primary transition-colors hover:bg-primary-hover disabled:cursor-progress disabled:opacity-80 aria-disabled:opacity-80"
          >
            {pending ? "Saving…" : photoPreparing ? "Preparing photo…" : submitLabel}
          </button>
        </div>
      </div>
    </form>
  );
}
