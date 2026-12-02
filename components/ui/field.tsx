"use client";

import type { ComponentProps, ReactNode } from "react";

const controlClass =
  "w-full rounded-md border border-border-strong bg-surface px-3 text-base text-text-primary placeholder:text-text-tertiary aria-invalid:border-danger";

type ShellProps = {
  name: string;
  label: string;
  required?: boolean;
  hint?: ReactNode;
  error?: string;
  children: (ids: { id: string; describedBy?: string }) => ReactNode;
};

/** Label + control + hint + error, wired with aria-describedby. */
function FieldShell({ name, label, required, hint, error, children }: ShellProps) {
  const id = `field-${name}`;
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  const describedBy = [hintId, errorId].filter(Boolean).join(" ") || undefined;
  return (
    <div className="grid gap-1.5">
      <label htmlFor={id} className="text-sm font-semibold text-text-primary">
        {label}
        {required && (
          <span aria-hidden="true" className="font-normal text-text-tertiary">
            {" "}
            (required)
          </span>
        )}
      </label>
      {children({ id, describedBy })}
      {hint && (
        <p id={hintId} className="text-sm text-text-tertiary">
          {hint}
        </p>
      )}
      {error && (
        <p id={errorId} className="text-sm font-medium text-danger">
          {error}
        </p>
      )}
    </div>
  );
}

type Common = { name: string; label: string; hint?: ReactNode; error?: string };

export function Field({
  name, label, hint, error, required, ...input
}: Common & Omit<ComponentProps<"input">, "id" | "name">) {
  return (
    <FieldShell name={name} label={label} required={required} hint={hint} error={error}>
      {({ id, describedBy }) => (
        <input
          id={id}
          name={name}
          required={required}
          aria-required={required || undefined}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={`${controlClass} h-11`}
          {...input}
        />
      )}
    </FieldShell>
  );
}

export function TextAreaField({
  name, label, hint, error, required, ...textarea
}: Common & Omit<ComponentProps<"textarea">, "id" | "name">) {
  return (
    <FieldShell name={name} label={label} required={required} hint={hint} error={error}>
      {({ id, describedBy }) => (
        <textarea
          id={id}
          name={name}
          required={required}
          aria-required={required || undefined}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={`${controlClass} min-h-24 py-2`}
          {...textarea}
        />
      )}
    </FieldShell>
  );
}

export function SelectField({
  name, label, hint, error, required, options, ...select
}: Common &
  Omit<ComponentProps<"select">, "id" | "name"> & { options: { value: string; label: string }[] }) {
  return (
    <FieldShell name={name} label={label} required={required} hint={hint} error={error}>
      {({ id, describedBy }) => (
        <select
          id={id}
          name={name}
          required={required}
          aria-required={required || undefined}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={`${controlClass} h-11`}
          {...select}
        >
          {options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      )}
    </FieldShell>
  );
}

type ChoiceGroupProps = {
  name: string;
  legend: string;
  required?: boolean;
  error?: string;
  value: string;
  onChange: (value: string) => void;
  options: { value: string; label: ReactNode; description?: string }[];
  columns?: string;
};

/** Radio group styled as selectable chips/cards. Native radios keep keyboard behaviour. */
export function ChoiceGroup({
  name, legend, required, error, value, onChange, options, columns = "grid-cols-2",
}: ChoiceGroupProps) {
  const errorId = error ? `field-${name}-error` : undefined;
  return (
    <fieldset
      className="grid gap-1.5"
      aria-describedby={errorId}
      aria-required={required || undefined}
      aria-invalid={error ? true : undefined}
    >
      <legend className="mb-1.5 text-sm font-semibold text-text-primary">
        {legend}
        {required && (
          <span aria-hidden="true" className="font-normal text-text-tertiary">
            {" "}
            (required)
          </span>
        )}
      </legend>
      <div className={`grid gap-2 ${columns}`}>
        {options.map((o) => (
          <label
            key={o.value}
            className="flex cursor-pointer items-start gap-2 rounded-md border border-border-strong bg-surface px-3 py-2.5 text-sm text-text-primary has-checked:border-primary has-checked:bg-primary-subtle has-focus-visible:outline-2 has-focus-visible:outline-primary"
          >
            <input
              type="radio"
              name={name}
              value={o.value}
              checked={value === o.value}
              onChange={() => onChange(o.value)}
              className="mt-0.5 accent-[var(--color-primary)]"
            />
            <span className="grid">
              <span className="font-semibold">{o.label}</span>
              {o.description && <span className="text-text-tertiary">{o.description}</span>}
            </span>
          </label>
        ))}
      </div>
      {error && (
        <p id={errorId} className="text-sm font-medium text-danger">
          {error}
        </p>
      )}
    </fieldset>
  );
}
