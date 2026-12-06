import type { Metadata } from "next";

import { SignUpForm } from "@/components/auth/auth-forms";
import { AuthMain } from "@/components/auth/auth-main";
import { DuelPanel } from "@/components/auth/auth-panels";

export const metadata: Metadata = { title: "Create an account" };

export default function SignUpPage() {
  return (
    <>
      <DuelPanel />
      <AuthMain>
        <h1 className="mb-2 text-[2rem] leading-tight tracking-tight sm:text-4xl">Start your map</h1>
        <p className="mb-8 text-pretty">
          Log where you eat and rank it head-to-head. No five-star mush.
        </p>
        <SignUpForm />
      </AuthMain>
    </>
  );
}
