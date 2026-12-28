"use client";

import { useLanguage, useTranslations, useUiMessages } from "@/components/layout/language-provider";
import { ChatMessageActions } from "@/components/chat/chat-message-actions";
import type { ChatMessageDto } from "@/lib/chat/types";
import { languageLocale } from "@/lib/language/language";
import { cn } from "@/lib/utils";

export function ChatMessageBubble({ message, endpoint, translation, showActions, onToggleActions }: {
  message: ChatMessageDto;
  endpoint: string;
  translation: string | null;
  showActions: boolean;
  onToggleActions: () => void;
}) {
  const language = useLanguage();
  const t = useTranslations();
  const ui = useUiMessages();

  return (
    <div className={cn("min-w-0 max-w-[calc(100%-3rem)] sm:max-w-[80%]", message.own ? "text-right" : "text-left")}>
      <ChatMessageActions endpoint={endpoint} messageId={message.id} own={message.own} shown={showActions}>
        <button type="button" onClick={onToggleActions} aria-expanded={showActions}
          className={cn("block w-full cursor-pointer select-text rounded-2xl border px-3 py-2 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
            message.own ? "border-primary/20 bg-primary/10 hover:bg-primary/15" : "bg-muted/40 hover:bg-muted/70",
            showActions && "border-ring/60")}>
          <span className="block whitespace-pre-wrap text-sm [overflow-wrap:anywhere]" dir="auto">
            {message.text}
          </span>
          {translation && (
            <span className="mt-2 block border-t pt-2">
              <span className="block text-xs font-medium text-muted-foreground">
                {t("Traducere automată", "Automatic translation", "Traduction automatique")}
              </span>
              <span className="block whitespace-pre-wrap text-sm [overflow-wrap:anywhere]" lang={language} dir="auto">
                {translation}
              </span>
            </span>
          )}
          <span className="mt-1 block text-right text-[11px] text-muted-foreground">
            <time dateTime={message.createdAt}>
              {new Date(message.createdAt).toLocaleString(languageLocale[language], { timeZone: "Europe/Bucharest", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23" })}
            </time>
            {message.own ? ` · ${message.readAt ? ui("Citit") : ui("Trimis")}` : ""}
          </span>
        </button>
      </ChatMessageActions>
    </div>
  );
}
