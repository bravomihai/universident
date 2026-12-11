"use client";

import { languageLocale } from "@/lib/language/language";
import { treatmentSnapshotName } from "@/lib/language/treatments";
import { useUiMessages, useLanguage, useUiFeedback } from "@/components/layout/language-provider";
import Link from "@/components/navigation/app-link";
import { type SubmitEvent, useEffect, useLayoutEffect, useRef, useState } from "react";
import { CalendarDays, LockKeyhole, Send, UserRound } from "lucide-react";
import { MedicalDataReportButton } from "@/components/chat/medical-data-report-button";
import { chatRulesPath } from "@/lib/account/policy-confirmations";
import { Button } from "@/components/ui/button";
import { clickableCardClassName, clickableCardIndicatorClassName, clickableCardLinkClassName } from "@/components/ui/clickable-card-styles";
import { CHAT_CHANGED_EVENT, startChatPolling } from "@/lib/chat/polling";
import type { ChatMessageDto, ChatPageDto } from "@/lib/chat/types";
import { cn } from "@/lib/utils";

function mergeMessages(existing: ChatMessageDto[], incoming: ChatMessageDto[]) {
  const map = new Map(existing.map((message) => [message.id, message]));
  for (const message of incoming) {
    const previous = map.get(message.id);
    map.set(message.id, { ...message, readAt: message.readAt ?? previous?.readAt ?? null });
  }
  return [...map.values()].sort((a, b) => a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id));
}

export function ChatPanel({ initialData }: { initialData: ChatPageDto }) {
  const localizeFeedback = useUiFeedback();
  const ui = useUiMessages();
  const language = useLanguage();
  const [data, setData] = useState(initialData);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [olderLoading, setOlderLoading] = useState(false);
  const [error, setError] = useState("");
  const [connectionError, setConnectionError] = useState(false);
  const [unseenCount, setUnseenCount] = useState(0);
  const history = useRef<HTMLDivElement>(null);
  const composer = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const keepBottom = useRef(false);
  const scrollAfterUpdate = useRef<"bottom" | { anchor: HTMLElement; top: number } | null>(null);
  const requestId = useRef<{ text: string; id: string } | null>(null);
  const reading = useRef(false);
  const seenMessageIds = useRef(new Set(initialData.messages.map((message) => message.id)));
  const slug = initialData.conversation.slug;
  const endpoint = `/api/mesaje/${encodeURIComponent(slug)}`;

  useEffect(() => {
    return startChatPolling(async (signal) => {
      try {
        const response = await fetch(endpoint, { cache: "no-store", signal });
        if (!response.ok) throw new Error();
        const next: ChatPageDto = await response.json();
        if (signal.aborted) return;
        const newIncoming = next.messages.filter((message) => !message.own && !seenMessageIds.current.has(message.id));
        next.messages.forEach((message) => seenMessageIds.current.add(message.id));
        if (newIncoming.length) {
          if (keepBottom.current) scrollAfterUpdate.current ??= "bottom";
          else setUnseenCount((count) => count + newIncoming.length);
        }
        setData((old) => {
          const known = new Set(old.messages.map((message) => message.id));
          // After a long interruption, start from a complete page so no gap is silently hidden.
          const gap = next.olderCursor && !next.messages.some((message) => known.has(message.id));
          return gap
            ? next
            : { ...next, messages: mergeMessages(old.messages, next.messages), olderCursor: old.olderCursor };
        });
        setConnectionError(false);
      } catch { if (!signal.aborted) setConnectionError(true); }
    });
  }, [endpoint]);

  useLayoutEffect(() => {
    const scroll = scrollAfterUpdate.current;
    scrollAfterUpdate.current = null;
    if (scroll === "bottom") {
      composer.current?.scrollIntoView({ block: "end", behavior: "instant" });
    } else if (scroll?.anchor.isConnected) {
      window.scrollBy({ top: scroll.anchor.getBoundingClientRect().top - scroll.top, behavior: "instant" });
    }
  }, [data.messages]);

  useLayoutEffect(() => {
    const area = composer.current;
    if (document.activeElement === input.current && area && area.getBoundingClientRect().bottom > window.innerHeight) {
      area.scrollIntoView({ block: "end", behavior: "instant" });
    }
  }, [text]);

  useEffect(() => {
    const area = history.current;
    if (!area) return;
    const controller = new AbortController();
    async function markVisible() {
      if (!area || reading.current || document.visibilityState !== "visible" || !document.hasFocus()) return;
      const header = document.querySelector(".site-header");
      const visibleTop = Math.max(0, header?.getBoundingClientRect().bottom ?? 0);
      const ids = [...area.querySelectorAll<HTMLElement>("[data-unread-message]")].filter((element) => {
        const rect = element.getBoundingClientRect();
        return rect.bottom > visibleTop && rect.top < window.innerHeight;
      }).map((element) => element.dataset.unreadMessage!).slice(0, 100);
      if (!ids.length) return;
      reading.current = true;
      try {
        const response = await fetch(`${endpoint}/citite`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ids }), signal: controller.signal });
        if (response.ok && !controller.signal.aborted) {
          const read = new Set(ids);
          setData((old) => ({ ...old, messages: old.messages.map((m) => read.has(m.id) ? { ...m, readAt: new Date().toISOString() } : m) }));
          window.dispatchEvent(new Event(CHAT_CHANGED_EVENT));
        }
      } catch { /* A later view retries the read receipt. */ }
      finally { reading.current = false; }
    }
    let timer: number;
    function pageMoved() {
      const bounds = composer.current?.getBoundingClientRect();
      keepBottom.current = !!bounds && bounds.top < window.innerHeight + 80 && bounds.bottom > 0;
      if (keepBottom.current) setUnseenCount(0);
      window.clearTimeout(timer);
      timer = window.setTimeout(markVisible, 150);
    }
    pageMoved();
    window.addEventListener("scroll", pageMoved, { passive: true });
    window.addEventListener("focus", pageMoved);
    window.addEventListener("resize", pageMoved);
    document.addEventListener("visibilitychange", pageMoved);
    return () => {
      controller.abort();
      window.clearTimeout(timer);
      window.removeEventListener("scroll", pageMoved);
      window.removeEventListener("focus", pageMoved);
      window.removeEventListener("resize", pageMoved);
      document.removeEventListener("visibilitychange", pageMoved);
    };
  }, [data.messages, endpoint]);

  async function loadOlder() {
    if (!data.olderCursor || olderLoading) return;
    setOlderLoading(true);
    keepBottom.current = false;
    try {
      const response = await fetch(`${endpoint}?cursor=${encodeURIComponent(data.olderCursor)}`, { cache: "no-store" });
      if (!response.ok) throw new Error();
      const older: ChatPageDto = await response.json();
      older.messages.forEach((message) => seenMessageIds.current.add(message.id));
      const anchor = history.current?.querySelector<HTMLElement>("[data-chat-message]");
      if (anchor) scrollAfterUpdate.current = { anchor, top: anchor.getBoundingClientRect().top };
      setData((old) => ({ ...old, messages: mergeMessages(older.messages, old.messages), olderCursor: older.olderCursor }));
    } catch { setError("Mesajele mai vechi nu se pot încărca. Încearcă din nou."); }
    finally { setOlderLoading(false); }
  }

  async function send(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const message = text.trim();
    if (!message || sending) return;
    if (requestId.current?.text !== message) requestId.current = { text: message, id: crypto.randomUUID() };
    setSending(true);
    setError("");
    try {
      const response = await fetch(endpoint, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text: message, clientId: requestId.current!.id }) });
      const result = await response.json();
      if (!response.ok) {
        setError(result.error ?? "Mesajul nu a putut fi trimis.");
        if (result.code === "CHAT_CLOSED") setData((old) => ({ ...old, conversation: { ...old.conversation, canSend: false } }));
        return;
      }
      scrollAfterUpdate.current = "bottom";
      setData((old) => ({ ...old, messages: mergeMessages(old.messages, [result.message]) }));
      setText("");
      requestId.current = null;
      window.dispatchEvent(new Event(CHAT_CHANGED_EVENT));
    } catch { setError("Conexiunea a fost întreruptă. Textul a fost păstrat; poți încerca din nou."); }
    finally { setSending(false); requestAnimationFrame(() => input.current?.focus({ preventScroll: true })); }
  }
  const conversation = data.conversation;
  const appointmentTime = new Date(conversation.startsAt).toLocaleString(languageLocale[language], {
    timeZone: "Europe/Bucharest", dateStyle: "medium", timeStyle: "short", hourCycle: "h23",
  });
  const counterpartCard = (
    <>
      <UserRound className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
      <h2 className="min-w-0 flex-1 break-words text-sm font-semibold">{conversation.counterpartName}</h2>
      {data.counterpartHref ? <span className={clickableCardIndicatorClassName} aria-hidden="true">&gt;</span> : null}
    </>
  );
  const summaryClassName = "flex min-h-9 min-w-0 items-center gap-2 rounded-lg border bg-card px-3 py-1.5";
  const summaryLinkClassName = cn(clickableCardLinkClassName, "h-auto");

  return <section className="flex min-w-0 flex-col" aria-label={ui("Conversație cu {0}", conversation.counterpartName)}>
    <header className="space-y-2 border-b px-4 py-3 sm:px-5">
      <div className="grid gap-1.5">
        {data.counterpartHref ? (
          <Link href={data.counterpartHref} prefetch={false} className={summaryLinkClassName}>
            <div className={cn(summaryClassName, clickableCardClassName, "h-auto")}>{counterpartCard}</div>
          </Link>
        ) : <div className={summaryClassName}>{counterpartCard}</div>}
        <Link href={`/cont/programari/${encodeURIComponent(conversation.appointmentSlug)}`} className={summaryLinkClassName}>
          <div className={cn(summaryClassName, clickableCardClassName, "h-auto")}>
            <CalendarDays className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
            <div className="flex min-w-0 flex-1 flex-wrap items-baseline gap-x-2">
              <span className="break-words text-sm font-medium">{treatmentSnapshotName(conversation.treatment, language)}</span>
              <time className="text-xs text-muted-foreground" dateTime={conversation.startsAt}>{appointmentTime}</time>
            </div>
            <span className={clickableCardIndicatorClassName} aria-hidden="true">&gt;</span>
          </div>
        </Link>
      </div>
      {conversation.past ? <p className="text-xs text-muted-foreground">{ui("Conversație trecută")}{conversation.canSend && conversation.closesAt ? ` · ${ui("Poți scrie până la {0}", new Date(conversation.closesAt).toLocaleString(languageLocale[language], { timeZone: "Europe/Bucharest", dateStyle: "short", timeStyle: "short", hourCycle: "h23" }))}` : ` · ${ui("Doar citire")}`}</p> : null}
    </header>
    {connectionError ? <p className="border-b px-4 py-2 text-sm text-destructive" role="status">{ui("Actualizarea mesajelor este întreruptă. Verifică conexiunea.")}</p> : null}
    {unseenCount > 0 ? <div className="border-b px-4 py-2 text-center" role="status"><Button size="sm" variant="secondary" onClick={() => {
      composer.current?.scrollIntoView({ block: "end" });
      setUnseenCount(0);
    }}>{unseenCount === 1 ? ui("Un mesaj nou") : ui("{0} mesaje noi", unseenCount)}{" "}{ui("· Vezi ultimele mesaje")}</Button></div> : null}
    <div ref={history} className="min-h-64 flex-1 p-4 sm:p-5" role="region" aria-label={ui("Istoricul mesajelor")}>
      {data.olderCursor ? <div className="mb-4 text-center"><Button size="sm" variant="ghost" disabled={olderLoading} onClick={loadOlder}>{olderLoading ? ui("Se încarcă…") : ui("Încarcă mesaje mai vechi")}</Button></div> : null}
      {!data.messages.length ? <p className="mx-auto max-w-sm py-12 text-center text-sm text-muted-foreground">{ui("Aici puteți discuta detaliile programării. Trimite primul mesaj pentru a începe conversația.")}</p> : null}
      <div className="space-y-3" role="log" aria-live="polite" aria-relevant="additions">
        {data.messages.map((message) => <div key={message.id} className={cn("flex", message.own ? "justify-end" : "justify-start")} data-chat-message="" data-unread-message={!message.own && !message.readAt ? message.id : undefined}>
          <div className={cn("max-w-[90%] rounded-2xl border px-3 py-2 sm:max-w-[80%]", message.own ? "border-primary/20 bg-primary/10" : "bg-muted/40")}>
            <p className="whitespace-pre-wrap text-sm [overflow-wrap:anywhere]">{message.text}</p>
            <p className="mt-1 text-right text-[11px] text-muted-foreground"><time dateTime={message.createdAt}>{new Date(message.createdAt).toLocaleString(languageLocale[language], { timeZone: "Europe/Bucharest", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23" })}</time>{message.own ? ` · ${message.readAt ? ui("Citit") : ui("Trimis")}` : ""}</p>
            <MedicalDataReportButton endpoint={endpoint} messageId={message.id} />
          </div>
        </div>)}
      </div>
    </div>
    <div ref={composer} className="rounded-b-2xl border-t bg-card px-3 py-2.5 sm:px-4">
      {error ? <p role="alert" className="mb-2 text-sm text-destructive">{localizeFeedback(error)}</p> : null}
      {conversation.canSend ? <form className="flex items-end gap-2" onSubmit={send}>
        <label htmlFor="chat-message" className="sr-only">{ui("Mesajul tău")}</label>
        <div className="chat-composer-text overflow-hidden rounded-xl border bg-background focus-within:ring-2 focus-within:ring-ring">
          <div aria-hidden="true">{text}{"\u200b"}</div>
          <textarea
            ref={input}
            id="chat-message"
            value={text}
            onChange={(event) => setText(event.target.value)}
            disabled={sending}
            rows={1}
            placeholder={ui("Scrie un mesaj…")}
            className="bg-transparent outline-none disabled:opacity-60"
          />
        </div>
        <Button type="submit" size="icon" className="shrink-0" disabled={sending || !text.trim()}
          aria-label={sending ? ui("Se verifică mesajul…") : ui("Trimite")} aria-busy={sending} title={ui("Trimite")}>
          <Send aria-hidden="true" />
        </Button>
      </form> : <p className="flex items-center gap-2 py-2 text-sm text-muted-foreground"><LockKeyhole className="size-4 shrink-0" aria-hidden="true" />{ui("Au trecut cele 7 zile. Istoricul rămâne disponibil pentru citire.")}</p>}
      <p className="chat-disclosure mt-3 text-xs leading-relaxed text-muted-foreground">{ui("Doar detalii organizatorice.")}{" "}<Link href={chatRulesPath} className="underline underline-offset-2">{ui("Regulile chatului și verificarea mesajelor")}</Link></p>
    </div>
  </section>;
}
