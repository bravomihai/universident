import type { Metadata } from "next";
import { MessageCircle } from "lucide-react";
import { getUiMessages } from "@/lib/language/server";
import Link from "@/components/navigation/app-link";
import { chatRulesPath } from "@/lib/account/policy-confirmations";
import { ChatInbox } from "@/components/chat/chat-inbox";
import { requireChatPageSession } from "@/lib/chat/chat-page-session";
import { listChatConversations } from "@/lib/chat/service";

export async function generateMetadata(): Promise<Metadata> {
  const ui = await getUiMessages();
  return { title: ui("Mesaje"), robots: { index: false, follow: false } };
}
export default async function MessagesPage() {
  const ui = await getUiMessages();
  const session = await requireChatPageSession("/cont/mesaje");
  const data = await listChatConversations(session.user);
  return (
    <main id="main-content" className="app-page chat-page flex flex-1 justify-center px-4 py-4 sm:px-6 sm:py-6">
      <div className="flex min-h-0 w-full max-w-6xl flex-col gap-3">
        <div className="card-adjacent heading-actions flex shrink-0 flex-wrap items-center justify-between gap-2">
          <h1 className="text-3xl font-semibold">{ui("Mesaje")}</h1>
          <Link href={chatRulesPath} className="text-sm underline underline-offset-4">{ui("Regulile chatului")}</Link>
        </div>
        <div className="grid min-h-80 flex-1 grid-cols-[minmax(0,1fr)] rounded-2xl border bg-card md:grid-cols-[20rem_minmax(0,1fr)]">
          <ChatInbox initialData={data} />
          <div className="hidden flex-col items-center justify-center border-l p-8 text-center text-muted-foreground md:flex">
            <MessageCircle className="mb-4 size-10" aria-hidden="true" />
            <p>{ui("Selectează o conversație pentru a vedea mesajele.")}</p>
            <p className="mt-2 max-w-sm text-sm">{ui("Poți discuta cu cealaltă persoană după acceptarea programării.")}</p>
          </div>
        </div>
      </div>
    </main>
  );
}
