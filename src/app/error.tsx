"use client";

import { FormNotice } from "@/components/ui/form-notice";
import { useUiMessages } from "@/components/layout/language-provider";
import { RefreshCw } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

type ErrorPageProps = {
  reset: () => void;
};

export default function ErrorPage({ reset }: ErrorPageProps) {
  const ui = useUiMessages();
  return (
    <main id="main-content" className="app-page flex items-center justify-center px-4 sm:px-6">
      <Card className="w-full max-w-xl">
        <CardContent className="space-y-6 p-6 text-center sm:p-8">
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
            {ui("Pagina nu a putut fi încărcată")}
          </h1>
          <FormNotice>{ui("Problema poate fi temporară. Încearcă din nou.")}</FormNotice>
          <Button type="button" onClick={reset}>
            <RefreshCw aria-hidden="true" />
            {ui("Încearcă din nou")}
          </Button>
        </CardContent>
      </Card>
    </main>
  );
}
