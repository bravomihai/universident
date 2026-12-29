"use client";

import { FormNotice } from "@/components/ui/form-notice";
import { useUiMessages } from "@/components/layout/language-provider";

export const signupBreachNoticeKey = "universident-signup-breach-notice";

export function PasswordBreachWarning() {
  const ui = useUiMessages();
  return (
    <FormNotice tone="warning">
      {ui("Această parolă a apărut într-o breșă de date. Îți recomandăm să o schimbi.")}
    </FormNotice>
  );
}
