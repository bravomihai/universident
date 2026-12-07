"use client";

import { useUiMessages } from "@/components/layout/language-provider";
import { useState } from "react";

export function MedicalDataReportButton({ endpoint, messageId }: { endpoint: string; messageId: string }) {
  const ui = useUiMessages();
  const [status, setStatus] = useState<"idle" | "pending" | "reported" | "error">("idle");

  async function report() {
    setStatus("pending");
    try {
      const response = await fetch(endpoint + "/raportari", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messageId }),
      });
      setStatus(response.ok ? "reported" : "error");
    } catch {
      setStatus("error");
    }
  }

  return (
    <div className="mt-1 text-right text-[11px] text-muted-foreground">
      {status === "reported" ? <span role="status">{ui("Raportare înregistrată")}</span> : (
        <button
          type="button"
          disabled={status === "pending"}
          onClick={report}
          className="rounded-sm underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-ring disabled:opacity-60"
        >
          {status === "pending" ? ui("Se raportează…") : ui("Raportează date medicale")}
        </button>
      )}
      {status === "error" ? <p role="alert" className="text-destructive">{ui("Raportarea nu a putut fi salvată. Încearcă din nou.")}</p> : null}
    </div>
  );
}
