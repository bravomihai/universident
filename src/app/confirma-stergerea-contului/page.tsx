import type { Metadata } from "next";

import { getUiMessages } from "@/lib/language/server";
import { ConfirmAccountDeletion } from "@/components/account/confirm-account-deletion";
import { Card, CardContent } from "@/components/ui/card";

export async function generateMetadata(): Promise<Metadata> {
  const ui = await getUiMessages();
  return {
  title: ui("Confirmă ștergerea contului"),
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};
}

export default async function ConfirmAccountDeletionPage() {
  const ui = await getUiMessages();
  return (
    <main id="main-content" className="app-page flex flex-1 justify-center px-4 py-10 sm:px-6 sm:py-16">
      <div className="w-full max-w-lg space-y-6">
        <h1 className="card-adjacent">{ui("Ștergerea contului")}</h1>
        <Card><CardContent><ConfirmAccountDeletion /></CardContent></Card>
      </div>
    </main>
  );
}
