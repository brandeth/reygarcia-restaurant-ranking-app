import type { Metadata } from "next";
import { Suspense } from "react";

import { ForgotPasswordForm } from "@/components/auth/auth-forms";
import { FormSkeleton } from "@/components/auth/form-skeleton";

export const metadata: Metadata = { title: "Reset your password" };

const NOTICES: Record<string, string> = {
  expired: "Your reset link has expired. Enter your email to get a new one.",
};

export default function ForgotPasswordPage({ searchParams }: PageProps<"/forgot-password">) {
  return (
    <>
      <h1 className="mb-1 text-2xl">Reset your password</h1>
      <p className="mb-6 text-sm">We&apos;ll email you a link to choose a new one.</p>
      <Suspense fallback={<FormSkeleton fields={1} />}>
        <ForgotPasswordWithParams searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function ForgotPasswordWithParams({
  searchParams,
}: {
  searchParams: PageProps<"/forgot-password">["searchParams"];
}) {
  const params = await searchParams;
  const error = typeof params.error === "string" ? params.error : undefined;
  return <ForgotPasswordForm notice={error ? NOTICES[error] : undefined} />;
}
