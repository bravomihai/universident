import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { getUiMessages } from "@/lib/language/server";
import { ChatInbox } from "@/components/chat/chat-inbox";
import { ChatPanel } from "@/components/chat/chat-panel";
import { requireChatPageSession } from "@/lib/chat/chat-page-session";
import { getChatPage, listChatConversations } from "@/lib/chat/service";
import { ChatError } from "@/lib/chat/errors";

export async function generateMetadata(): Promise<Metadata> {
  const ui = await getUiMessages();
  return { title: ui("Conversație"), robots: { index: false, follow: false } };
}
export default async function ConversationPage({ params }: { params: Promise<{ conversationSlug: string }> }) {
  const ui = await getUiMessages();
  const { conversationSlug } = await params;
  const session = await requireChatPageSession(`/cont/mesaje/${encodeURIComponent(conversationSlug)}`);
  let data;
  try { data = await getChatPage(conversationSlug, session.user); }
  catch (error) { if (error instanceof ChatError && error.status === 404) notFound(); throw error; }
  if (conversationSlug !== data.conversation.slug) redirect(`/cont/mesaje/${data.conversation.slug}`);
  const inbox = await listChatConversations(session.user, data.conversation.past);
  return (
    <main id="main-content" className="app-page chat-page flex justify-center px-4 sm:px-6">
      <div className="flex min-h-0 w-full max-w-6xl flex-col">
        <h1 className="sr-only">{ui("Conversație cu")}{" "}{data.conversation.counterpartName}</h1>
        <div className="chat-conversation-layout grid min-h-0 flex-1 grid-cols-[minmax(0,1fr)] rounded-2xl border bg-card md:grid-cols-[19rem_minmax(0,1fr)]">
          <ChatInbox
            initialData={inbox}
            initialPast={data.conversation.past}
            selectedSlug={conversationSlug}
            className="hidden min-w-0 border-r md:flex"
          />
          <ChatPanel key={conversationSlug} initialData={data} />
        </div>
      </div>
    </main>
  );
}
