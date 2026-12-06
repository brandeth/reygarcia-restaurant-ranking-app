"use client";

import Link from "next/link";
import { useActionState } from "react";

import {
  requestPasswordReset,
  signIn,
  signUp,
  updatePassword,
  type AuthFormState,
} from "@/app/(auth)/actions";
import {
  Field,
  FormMessage,
  MailIcon,
  PasswordField,
  SubmitButton,
  useFocusFirstError,
} from "./form-parts";

const initialState: AuthFormState = {};

const linkClass = "font-semibold text-primary underline underline-offset-2 hover:text-primary-hover";

/** The way in without an account, where other sites put "Continue with Google". */
function GuestOption() {
  return (
    <div className="grid gap-3">
      <p className="flex items-center gap-3 text-xs font-semibold tracking-wider text-text-secondary uppercase">
        <span aria-hidden="true" className="h-px flex-1 bg-border" />
        or
        <span aria-hidden="true" className="h-px flex-1 bg-border" />
      </p>
      <Link
        href="/guest"
        aria-describedby="guest-note"
        className="inline-flex h-11 items-center justify-center rounded-full border border-border-strong bg-surface px-6 font-semibold text-text-primary transition-colors hover:bg-bg-secondary"
      >
        Try as guest
      </Link>
      <p id="guest-note" className="text-center text-sm text-balance">
        No account needed. Your changes last until you close the tab.
      </p>
    </div>
  );
}

export function SignInForm({ next, notice }: { next: string; notice?: string }) {
  const [state, action] = useActionState(signIn, initialState);
  const formRef = useFocusFirstError(state);

  return (
    <form ref={formRef} action={action} noValidate className="grid gap-5">
      {notice && !state.error && (
        <p role="alert" className="rounded-md border border-highlight bg-highlight/15 px-3 py-2 text-sm text-text-primary">
          {notice}
        </p>
      )}
      <FormMessage state={state} />
      <input type="hidden" name="next" value={next} />
      <Field
        name="email"
        label="Email"
        type="email"
        autoComplete="email"
        icon={<MailIcon />}
        required
        defaultValue={state.email}
        error={state.fieldErrors?.email}
      />
      <div className="grid gap-2">
        <PasswordField
          name="password"
          label="Password"
          autoComplete="current-password"
          required
          error={state.fieldErrors?.password}
        />
        <Link href="/forgot-password" className={`${linkClass} justify-self-end text-sm`}>
          Forgot your password?
        </Link>
      </div>
      <SubmitButton pendingLabel="Signing in…">Sign in</SubmitButton>
      <GuestOption />
      <p className="text-center text-sm">
        New to Tastemap?{" "}
        <Link href="/sign-up" className={linkClass}>
          Create an account
        </Link>
      </p>
    </form>
  );
}

export function SignUpForm() {
  const [state, action] = useActionState(signUp, initialState);
  const formRef = useFocusFirstError(state);

  if (state.message) {
    return (
      <div className="grid gap-4">
        <FormMessage state={state} />
        <p className="text-sm">
          Already confirmed?{" "}
          <Link href="/sign-in" className={linkClass}>
            Sign in
          </Link>
        </p>
      </div>
    );
  }

  return (
    <form ref={formRef} action={action} noValidate className="grid gap-5">
      <FormMessage state={state} />
      <Field
        name="email"
        label="Email"
        type="email"
        autoComplete="email"
        icon={<MailIcon />}
        required
        defaultValue={state.email}
        error={state.fieldErrors?.email}
      />
      <PasswordField
        name="password"
        label="Password"
        autoComplete="new-password"
        required
        minLength={8}
        hint="At least 8 characters."
        error={state.fieldErrors?.password}
      />
      <SubmitButton pendingLabel="Creating your account…">Create account</SubmitButton>
      <GuestOption />
      <p className="text-center text-sm">
        Already have an account?{" "}
        <Link href="/sign-in" className={linkClass}>
          Sign in
        </Link>
      </p>
    </form>
  );
}

export function ForgotPasswordForm({ notice }: { notice?: string }) {
  const [state, action] = useActionState(requestPasswordReset, initialState);
  const formRef = useFocusFirstError(state);

  if (state.message) return <FormMessage state={state} />;

  return (
    <form ref={formRef} action={action} noValidate className="grid gap-5">
      {notice && !state.error && (
        <p role="alert" className="rounded-md border border-highlight bg-highlight/15 px-3 py-2 text-sm text-text-primary">
          {notice}
        </p>
      )}
      <FormMessage state={state} />
      <Field
        name="email"
        label="Email"
        type="email"
        autoComplete="email"
        icon={<MailIcon />}
        required
        defaultValue={state.email}
        error={state.fieldErrors?.email}
      />
      <SubmitButton pendingLabel="Sending link…">Send reset link</SubmitButton>
      <p className="text-center text-sm">
        Remembered it?{" "}
        <Link href="/sign-in" className={linkClass}>
          Back to sign in
        </Link>
      </p>
    </form>
  );
}

export function UpdatePasswordForm() {
  const [state, action] = useActionState(updatePassword, initialState);
  const formRef = useFocusFirstError(state);

  return (
    <form ref={formRef} action={action} noValidate className="grid gap-5">
      <FormMessage state={state} />
      <PasswordField
        name="password"
        label="New password"
        autoComplete="new-password"
        required
        minLength={8}
        hint="At least 8 characters."
        error={state.fieldErrors?.password}
      />
      <PasswordField
        name="confirmPassword"
        label="Confirm new password"
        autoComplete="new-password"
        required
        error={state.fieldErrors?.confirmPassword}
      />
      <SubmitButton pendingLabel="Saving…">Save new password</SubmitButton>
    </form>
  );
}
