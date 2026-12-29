"use client";

import { TriangleAlert } from "lucide-react";
import { useUiMessages } from "@/components/layout/language-provider";

export const signupBreachNoticeKey = "universident-signup-breach-notice";

export function PasswordBreachWarning() {
  const ui = useUiMessages();
  return (
    <p role="status" className="flex items-start gap-2 rounded-xl border border-amber-500/35 bg-amber-500/10 p-3 text-sm text-amber-800 dark:text-amber-300">
      <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
      {ui("Această parolă a apărut într-o breșă de date. Îți recomandăm să o schimbi.")}
    </p>
  );
}
