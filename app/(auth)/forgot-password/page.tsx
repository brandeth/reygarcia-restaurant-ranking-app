import type { Metadata } from "next";
import { Suspense } from "react";

import { ForgotPasswordForm } from "@/components/auth/auth-forms";
import { FormSkeleton } from "@/components/auth/form-skeleton";
import { AuthMain } from "@/components/auth/auth-main";
import { WelcomePanel } from "@/components/auth/auth-panels";

export const metadata: Metadata = { title: "Reset your password" };

const NOTICES: Record<string, string> = {
  expired: "Your reset link has expired. Enter your email to get a new one.",
};

export default function ForgotPasswordPage({ searchParams }: PageProps<"/forgot-password">) {
  return (
    <>
      <WelcomePanel />
      <AuthMain>
        <h1 className="mb-2 text-[2rem] leading-tight tracking-tight sm:text-4xl">Reset your password</h1>
        <p className="mb-8 text-pretty">We&apos;ll email you a link to choose a new one.</p>
        <Suspense fallback={<FormSkeleton fields={1} />}>
          <ForgotPasswordWithParams searchParams={searchParams} />
        </Suspense>
      </AuthMain>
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
