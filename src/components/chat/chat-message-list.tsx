"use client";

import { FormNotice } from "@/components/ui/form-notice";
import { useEffect, useRef, useState } from "react";
import { ChatMessageBubble } from "@/components/chat/chat-message-bubble";
import { useLanguage, useTranslations } from "@/components/layout/language-provider";
import { groupChatMessages } from "@/lib/chat/message-groups";
import type { ChatMessageDto } from "@/lib/chat/types";
import type { Language } from "@/lib/language/language";
import { cn } from "@/lib/utils";

type TranslationError = "in-progress" | "rate-limit" | "daily-limit" | "too-long" | "unavailable";
type TranslationResult = { status: "ready"; text: string | null; showing: boolean }
  | { status: "loading" }
  | { status: "error"; reason: TranslationError };
type MessageTranslation = TranslationResult & { original: string };

async function translateMessage(endpoint: string, message: ChatMessageDto, language: Language, signal?: AbortSignal): Promise<MessageTranslation> {
  const original = message.text;
  try {
    const response = await fetch(`${endpoint}/traduceri`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ messageId: message.id, language }),
      signal,
    });
    if (response.status === 409) return { original, status: "error", reason: "in-progress" };
    if (response.status === 413) return { original, status: "error", reason: "too-long" };
    if (response.status === 429) {
      const { code } = await response.json();
      return { original, status: "error", reason: code === "TRANSLATION_DAILY_LIMIT" ? "daily-limit" : "rate-limit" };
    }
    if (!response.ok) throw new Error();
    const result = await response.json();
    if (result.language !== language || (result.translation !== null && typeof result.translation !== "string")) {
      throw new Error();
    }
    return { original, status: "ready", text: result.translation, showing: false };
  } catch {
    return { original, status: "error", reason: "unavailable" };
  }
}

function currentTranslation(translations: ReadonlyMap<string, MessageTranslation>, message: ChatMessageDto) {
  const entry = translations.get(message.id);
  if (entry?.original === message.text) return entry;
}

export function ChatMessageList({ messages, endpoint, selectedMessageId, onToggleMessage }: {
  messages: ChatMessageDto[];
  endpoint: string;
  selectedMessageId: string | null;
  onToggleMessage: (id: string) => void;
}) {
  const language = useLanguage();
  const t = useTranslations();
  const [translations, setTranslations] = useState(() => new Map<string, MessageTranslation>());
  const lifetime = useRef<AbortController>(null);
  useEffect(() => {
    const controller = new AbortController();
    lifetime.current = controller;
    return () => controller.abort();
  }, []);

  async function toggleGroup(group: ChatMessageDto[]) {
    const entries = group.map((message) => currentTranslation(translations, message));
    if (entries.some((entry) => entry?.status === "loading")) return;
    const showOriginal = entries.some((entry) => entry?.status === "ready" && entry.showing && entry.text !== null);
    const missing = group.filter((_, index) => entries[index]?.status !== "ready");
    if (showOriginal || !missing.length) {
      setTranslations((previous) => {
        const next = new Map(previous);
        for (const message of group) {
          const entry = currentTranslation(previous, message);
          if (entry?.status === "ready") next.set(message.id, { ...entry, showing: !showOriginal });
        }
        return next;
      });
      return;
    }

    setTranslations((previous) => {
      const next = new Map(previous);
      for (const message of missing) next.set(message.id, { original: message.text, status: "loading" });
      return next;
    });

    const signal = lifetime.current?.signal;
    const results = new Map<string, MessageTranslation>();
    let rateLimited: TranslationError | null = null;
    for (let offset = 0; offset < missing.length; offset += 4) {
      if (signal?.aborted) return;
      const batch = missing.slice(offset, offset + 4);
      const outcomes = await Promise.all(batch.map((message): Promise<MessageTranslation> =>
        rateLimited
          ? Promise.resolve({ original: message.text, status: "error", reason: rateLimited })
          : translateMessage(endpoint, message, language, signal)));
      for (const [index, outcome] of outcomes.entries()) {
        results.set(batch[index].id, outcome);
        if (outcome.status === "error" && (outcome.reason === "rate-limit" || outcome.reason === "daily-limit")) rateLimited = outcome.reason;
      }
    }

    if (signal?.aborted) return;
    setTranslations((previous) => {
      const next = new Map(previous);
      for (const message of group) {
        const existing = currentTranslation(previous, message);
        if (!existing) continue;
        const entry = results.get(message.id) ?? existing;
        next.set(message.id, entry.status === "ready" ? { ...entry, showing: true } : entry);
      }
      return next;
    });
  }

  return (
    <div className="flex flex-col" role="log" aria-live="polite" aria-relevant="additions">
      {groupChatMessages(messages).flatMap((group) => {
        const single = group.length === 1;
        const entries = group.map((message) => currentTranslation(translations, message));
        const loading = entries.some((entry) => entry?.status === "loading");
        const showing = entries.some((entry) => entry?.status === "ready" && entry.showing && entry.text !== null);
        const unchanged = entries.every((entry) => entry?.status === "ready" && entry.text === null);
        const error = entries.find((entry) => entry?.status === "error" && entry.reason === "daily-limit")
          ?? entries.find((entry) => entry?.status === "error");

        const bubbles = group.map((message, index) => {
          const entry = entries[index];
          return (
            <div key={message.id} className={cn("mb-1 flex", message.own ? "justify-end" : "justify-start")}
              data-chat-message="" data-unread-message={!message.own && !message.readAt ? message.id : undefined}>
              <ChatMessageBubble message={message} endpoint={endpoint}
                translation={!message.own && entry?.status === "ready" && entry.showing ? entry.text : null}
                showActions={selectedMessageId === message.id} onToggleActions={() => onToggleMessage(message.id)} />
            </div>
          );
        });
        if (group[0].own) return bubbles;
        return [
          ...bubbles,
          <div key={`translation:${group[0].id}`} className="mb-3 text-left last:mb-0">
            {error?.status === "error" ? (
              <FormNotice className="mb-1" tone={error.reason === "unavailable" ? "error" : "warning"}>
                {error.reason === "daily-limit"
                  ? t("Ai atins limita zilnică de traduceri.", "You have reached the daily translation limit.", "Vous avez atteint la limite quotidienne de traductions.")
                  : error.reason === "too-long"
                  ? t("Poți traduce mesaje de cel mult 4.000 de caractere.", "Only messages up to 4,000 characters can be translated.", "Seuls les messages de 4 000 caractères maximum peuvent être traduits.")
                  : error.reason === "rate-limit"
                  ? t("Încearcă traducerea din nou peste un minut.", "Try translating again in one minute.", "Réessayez la traduction dans une minute.")
                  : error.reason === "in-progress"
                    ? t("Traducerea este în curs. Încearcă din nou în câteva secunde.", "Translation is in progress. Try again in a few seconds.", "La traduction est en cours. Réessayez dans quelques secondes.")
                    : t("Traducerea a eșuat. Încearcă din nou.", "Translation failed. Try again.", "La traduction a échoué. Réessayez.")}
              </FormNotice>
            ) : null}
            {unchanged ? (
              <p className="px-2 text-xs text-muted-foreground" role="status">{single
                ? t("Mesajul rămâne la fel în această limbă.", "The message reads the same in this language.", "Le message est identique dans cette langue.")
                : t("Mesajele rămân la fel în această limbă.", "The messages read the same in this language.", "Les messages sont identiques dans cette langue.")}</p>
            ) : (
              <button type="button" onClick={() => void toggleGroup(group)} disabled={loading} aria-busy={loading}
                className="rounded-sm px-2 py-1 text-xs font-medium text-muted-foreground underline-offset-4 hover:text-foreground hover:underline focus-visible:outline-2 focus-visible:outline-ring disabled:opacity-60">
                {loading ? t("Se traduce…", "Translating…", "Traduction en cours…") : showing
                  ? t("Vezi originalul", "See original", "Voir l’original") : single
                    ? t("Tradu mesajul", "Translate message", "Traduire le message")
                    : t("Tradu mesajele", "Translate messages", "Traduire les messages")}
              </button>
            )}
          </div>,
        ];
      })}
    </div>
  );
}
