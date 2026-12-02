import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { UpdatePasswordForm } from "@/components/auth/auth-forms";
import { FormSkeleton } from "@/components/auth/form-skeleton";
import { getCurrentUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Choose a new password" };

// Reached from the reset email: /auth/confirm signs the user in, then sends them here.
export default function UpdatePasswordPage() {
  return (
    <>
      <h1 className="mb-1 text-2xl">Choose a new password</h1>
      <p className="mb-6 text-sm">You&apos;ll stay signed in afterwards.</p>
      <Suspense fallback={<FormSkeleton />}>
        <RequireRecoverySession />
      </Suspense>
    </>
  );
}

async function RequireRecoverySession() {
  const user = await getCurrentUser();
  if (!user) redirect("/forgot-password?error=expired");
  return <UpdatePasswordForm />;
}
