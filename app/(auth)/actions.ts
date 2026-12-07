"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { safeNextPath } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export type AuthFormState = {
  /** Form-level error, shown above the fields. */
  error?: string;
  /** Per-field errors, linked to inputs via aria-describedby. */
  fieldErrors?: Partial<Record<"email" | "password" | "confirmPassword", string>>;
  /** Success message (e.g. "check your email"). */
  message?: string;
  /** Echo the email back so a failed submit doesn't clear it. */
  email?: string;
};

const MIN_PASSWORD_LENGTH = 8;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function readEmail(formData: FormData) {
  return String(formData.get("email") ?? "").trim();
}

function validateEmail(email: string) {
  if (!email) return "Enter your email address.";
  if (!EMAIL_PATTERN.test(email)) return "Enter a valid email address, like name@example.com.";
}

function validatePassword(password: string) {
  if (!password) return "Enter a password.";
  if (password.length < MIN_PASSWORD_LENGTH) {
    return `Use at least ${MIN_PASSWORD_LENGTH} characters.`;
  }
}

/** Absolute origin for links in auth emails. */
async function siteOrigin() {
  const h = await headers();
  const origin = h.get("origin");
  if (origin) return origin;
  if (process.env.NEXT_PUBLIC_SITE_URL) return process.env.NEXT_PUBLIC_SITE_URL;
  const host = h.get("x-forwarded-host") ?? h.get("host");
  const proto = h.get("x-forwarded-proto") ?? "http";
  return `${proto}://${host}`;
}

function confirmUrl(origin: string, next: string) {
  return `${origin}/auth/confirm?next=${encodeURIComponent(next)}`;
}

export async function signUp(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const email = readEmail(formData);
  const password = String(formData.get("password") ?? "");
  const fieldErrors = {
    email: validateEmail(email),
    password: validatePassword(password),
  };
  if (fieldErrors.email || fieldErrors.password) return { fieldErrors, email };

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { emailRedirectTo: confirmUrl(await siteOrigin(), "/map") },
  });

  if (error) {
    if (error.code === "weak_password") {
      return { fieldErrors: { password: "That password is too easy to guess. Try a longer one." }, email };
    }
    if (error.code === "over_email_send_rate_limit") {
      return { error: "Too many emails sent just now. Wait a minute and try again.", email };
    }
    // With email confirmation off (the hosted setup), Supabase says so outright.
    if (error.code === "user_already_exists" || error.code === "email_exists") {
      return { error: "There's already an account with that email. Sign in instead.", email };
    }
    return { error: "We couldn't create your account. Please try again.", email };
  }

  // Email confirmation off: already signed in.
  if (data.session) redirect("/map");

  return {
    message: `Check ${email} for a link to confirm your account. It may take a minute to arrive.`,
  };
}

export async function signIn(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const email = readEmail(formData);
  const password = String(formData.get("password") ?? "");
  const next = safeNextPath(formData.get("next"));
  const fieldErrors = {
    email: validateEmail(email),
    password: password ? undefined : "Enter your password.",
  };
  if (fieldErrors.email || fieldErrors.password) return { fieldErrors, email };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });

  if (error) {
    if (error.code === "email_not_confirmed") {
      return { error: "Confirm your email first: check your inbox for the link we sent.", email };
    }
    if (error.code === "invalid_credentials") {
      return { error: "That email and password don't match. Check them and try again.", email };
    }
    return { error: "We couldn't sign you in. Please try again.", email };
  }

  redirect(next);
}

export async function requestPasswordReset(
  _prev: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const email = readEmail(formData);
  const emailError = validateEmail(email);
  if (emailError) return { fieldErrors: { email: emailError }, email };

  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: confirmUrl(await siteOrigin(), "/update-password"),
  });

  if (error?.code === "over_email_send_rate_limit") {
    return { error: "Too many emails sent just now. Wait a minute and try again.", email };
  }
  // Supabase's built-in sender only emails the project's own team: until a
  // custom SMTP provider is set up, say so rather than promise an email.
  if (error?.code === "email_address_not_authorized") {
    return {
      error: "Password reset emails aren't set up on this site yet, so we can't send one to that address.",
      email,
    };
  }

  // Same message whether or not the account exists, so emails can't be probed.
  return {
    message: `If ${email} has an account, a reset link is on its way. It may take a minute to arrive.`,
  };
}

export async function updatePassword(
  _prev: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const password = String(formData.get("password") ?? "");
  const confirmPassword = String(formData.get("confirmPassword") ?? "");
  const fieldErrors = {
    password: validatePassword(password),
    confirmPassword:
      password && confirmPassword !== password ? "The passwords don't match." : undefined,
  };
  if (fieldErrors.password || fieldErrors.confirmPassword) return { fieldErrors };

  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  if (!claims?.claims?.sub) {
    return { error: "Your reset link has expired. Request a new one to continue." };
  }

  const { error } = await supabase.auth.updateUser({ password });
  if (error) {
    if (error.code === "same_password") {
      return { fieldErrors: { password: "Choose a password you haven't used before." } };
    }
    if (error.code === "weak_password") {
      return { fieldErrors: { password: "That password is too easy to guess. Try a longer one." } };
    }
    return { error: "We couldn't update your password. Please try again." };
  }

  redirect("/map");
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/");
}
