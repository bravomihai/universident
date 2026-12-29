"use client";

import { FormNotice } from "@/components/ui/form-notice";
import { Ellipsis } from "lucide-react";
import { useState, type ReactNode } from "react";
import { useUiMessages } from "@/components/layout/language-provider";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

export function ChatMessageActions({ endpoint, messageId, own, shown, children }: {
  endpoint: string;
  messageId: string;
  own: boolean;
  shown: boolean;
  children: ReactNode;
}) {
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
    <>
      {status === "error" ? (
        <FormNotice className="mb-1">{ui("Raportarea nu a putut fi salvată. Încearcă din nou.")}</FormNotice>
      ) : null}
      <div className="relative">
        {children}
        {shown ? (
          <DropdownMenu modal={false}>
            <div className={cn("absolute top-1/2 -translate-y-1/2", own ? "right-full mr-1" : "left-full ml-1")}>
              <DropdownMenuTrigger asChild>
                <Button type="button" size="icon-sm" variant="ghost" aria-label={ui("Acțiuni pentru mesaj")}>
                  <Ellipsis className="size-5" strokeWidth={2.5} aria-hidden="true" />
                </Button>
              </DropdownMenuTrigger>
            </div>
            <DropdownMenuContent data-chat-message-menu="" align={own ? "end" : "start"} collisionPadding={8}>
              <DropdownMenuItem disabled={status === "pending" || status === "reported"} onSelect={report}>
                {status === "reported" ? ui("Raportare înregistrată") : ui("Raportează date medicale")}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        ) : null}
      </div>
      {status === "pending" ? <p className="mt-1 px-2 text-xs text-muted-foreground" role="status">{ui("Se raportează…")}</p> : null}
      {status === "reported" ? <p className="mt-1 px-2 text-xs text-muted-foreground" role="status">{ui("Raportare înregistrată")}</p> : null}
    </>
  );
}
