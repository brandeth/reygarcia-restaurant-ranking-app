import type { Metadata } from "next";

import { SignUpForm } from "@/components/auth/auth-forms";

export const metadata: Metadata = { title: "Create an account" };

export default function SignUpPage() {
  return (
    <>
      <h1 className="mb-1 text-2xl">Start your map</h1>
      <p className="mb-6 text-sm">
        Log where you eat and rank it head-to-head. No five-star mush.
      </p>
      <SignUpForm />
    </>
  );
}
