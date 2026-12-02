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
import { Field, FormMessage, SubmitButton, useFocusFirstError } from "./form-parts";

const initialState: AuthFormState = {};

const linkClass = "font-semibold text-primary underline underline-offset-2 hover:text-primary-hover";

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
        required
        defaultValue={state.email}
        error={state.fieldErrors?.email}
      />
      <Field
        name="password"
        label="Password"
        type="password"
        autoComplete="current-password"
        required
        error={state.fieldErrors?.password}
        hint={
          <Link href="/forgot-password" className={linkClass}>
            Forgot your password?
          </Link>
        }
      />
      <SubmitButton pendingLabel="Signing in…">Sign in</SubmitButton>
      <p className="text-sm">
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
        required
        defaultValue={state.email}
        error={state.fieldErrors?.email}
      />
      <Field
        name="password"
        label="Password"
        type="password"
        autoComplete="new-password"
        required
        minLength={8}
        hint="At least 8 characters."
        error={state.fieldErrors?.password}
      />
      <SubmitButton pendingLabel="Creating your account…">Create account</SubmitButton>
      <p className="text-sm">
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
        required
        defaultValue={state.email}
        error={state.fieldErrors?.email}
      />
      <SubmitButton pendingLabel="Sending link…">Send reset link</SubmitButton>
      <p className="text-sm">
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
      <Field
        name="password"
        label="New password"
        type="password"
        autoComplete="new-password"
        required
        minLength={8}
        hint="At least 8 characters."
        error={state.fieldErrors?.password}
      />
      <Field
        name="confirmPassword"
        label="Confirm new password"
        type="password"
        autoComplete="new-password"
        required
        error={state.fieldErrors?.confirmPassword}
      />
      <SubmitButton pendingLabel="Saving…">Save new password</SubmitButton>
    </form>
  );
}
