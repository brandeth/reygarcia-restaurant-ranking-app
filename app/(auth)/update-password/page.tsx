import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { UpdatePasswordForm } from "@/components/auth/auth-forms";
import { FormSkeleton } from "@/components/auth/form-skeleton";
import { getCurrentUser } from "@/lib/auth";
import { AuthMain } from "@/components/auth/auth-main";
import { WelcomePanel } from "@/components/auth/auth-panels";

export const metadata: Metadata = { title: "Choose a new password" };

// Reached from the reset email: /auth/confirm signs the user in, then sends them here.
export default function UpdatePasswordPage() {
  return (
    <>
      <WelcomePanel />
      <AuthMain>
        <h1 className="mb-2 text-[2rem] leading-tight tracking-tight sm:text-4xl">Choose a new password</h1>
        <p className="mb-8 text-pretty">You&apos;ll stay signed in afterwards.</p>
        <Suspense fallback={<FormSkeleton />}>
          <RequireRecoverySession />
        </Suspense>
      </AuthMain>
    </>
  );
}

async function RequireRecoverySession() {
  const user = await getCurrentUser();
  if (!user) redirect("/forgot-password?error=expired");
  return <UpdatePasswordForm />;
}
