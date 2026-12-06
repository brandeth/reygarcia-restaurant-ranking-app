import type { Metadata } from "next";
import { Suspense } from "react";

import { SignInForm } from "@/components/auth/auth-forms";
import { FormSkeleton } from "@/components/auth/form-skeleton";
import { safeNextPath } from "@/lib/auth";
import { AuthMain } from "@/components/auth/auth-main";
import { WelcomePanel } from "@/components/auth/auth-panels";

export const metadata: Metadata = { title: "Sign in" };

const NOTICES: Record<string, string> = {
  "link-invalid": "That link has expired or was already used. Sign in, or request a new link.",
};

export default function SignInPage({ searchParams }: PageProps<"/sign-in">) {
  return (
    <>
      <WelcomePanel />
      <AuthMain>
        <h1 className="mb-2 text-[2rem] leading-tight tracking-tight sm:text-4xl">Welcome back</h1>
        <p className="mb-8 text-pretty">Sign in to your map of where to eat.</p>
        <Suspense fallback={<FormSkeleton />}>
          <SignInFormWithParams searchParams={searchParams} />
        </Suspense>
      </AuthMain>
    </>
  );
}

async function SignInFormWithParams({
  searchParams,
}: {
  searchParams: PageProps<"/sign-in">["searchParams"];
}) {
  const params = await searchParams;
  const error = typeof params.error === "string" ? params.error : undefined;
  return <SignInForm next={safeNextPath(params.next)} notice={error ? NOTICES[error] : undefined} />;
}
