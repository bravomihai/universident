import type { Metadata } from "next";
import { MessageCircle } from "lucide-react";
import { getUiMessages } from "@/lib/language/server";
import { ChatInbox } from "@/components/chat/chat-inbox";
import { requireChatPageSession } from "@/lib/chat/chat-page-session";
import { listChatConversations } from "@/lib/chat/service";

export async function generateMetadata(): Promise<Metadata> {
  const ui = await getUiMessages();
  return { title: ui("Mesaje"), robots: { index: false, follow: false } };
}
export default async function MessagesPage({ searchParams }: {
  searchParams: Promise<{ trecute?: string | string[] }>;
}) {
  const ui = await getUiMessages();
  const session = await requireChatPageSession("/cont/mesaje");
  const past = (await searchParams).trecute === "1";
  const data = await listChatConversations(session.user, past);
  return (
    <main id="main-content" className="app-page chat-page flex justify-center px-4 sm:px-6">
      <div className="flex min-h-0 w-full max-w-6xl flex-col">
        <h1 className="sr-only">{ui("Mesaje")}</h1>
        <div className="grid min-h-80 flex-1 grid-cols-[minmax(0,1fr)] rounded-2xl border bg-card md:grid-cols-[20rem_minmax(0,1fr)]">
          <ChatInbox key={String(past)} initialData={data} initialPast={past} />
          <div className="hidden flex-col items-center justify-center border-l p-8 text-center text-muted-foreground md:flex">
            <MessageCircle className="mb-4 size-10" aria-hidden="true" />
            <p>{ui("Selectează o conversație pentru a vedea mesajele.")}</p>
          </div>
        </div>
      </div>
    </main>
  );
}
