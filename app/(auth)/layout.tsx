import type { ReactNode } from "react";

/*
 * Split in two from `lg`: each page brings its own panel (components/auth/
 * auth-panels.tsx) and its form in `AuthMain`. Below `lg` the panel is a
 * short band above the form.
 */
export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="grid min-h-dvh grid-cols-1 content-start gap-3 p-3 sm:p-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:content-stretch lg:gap-4">
      {children}
    </div>
  );
}
