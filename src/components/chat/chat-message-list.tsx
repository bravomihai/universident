"use client";

import { ChatMessageBubble } from "@/components/chat/chat-message-bubble";
import type { ChatMessageDto } from "@/lib/chat/types";
import { cn } from "@/lib/utils";

export function ChatMessageList({ messages, endpoint, selectedMessageId, onToggleMessage }: {
  messages: ChatMessageDto[];
  endpoint: string;
  selectedMessageId: string | null;
  onToggleMessage: (id: string) => void;
}) {
  return (
    <div className="space-y-3" role="log" aria-live="polite" aria-relevant="additions">
      {messages.map((message) => (
        <div key={message.id} className={cn("flex", message.own ? "justify-end" : "justify-start")}
          data-chat-message="" data-unread-message={!message.own && !message.readAt ? message.id : undefined}>
          <ChatMessageBubble message={message} endpoint={endpoint}
            showActions={selectedMessageId === message.id} onToggleActions={() => onToggleMessage(message.id)} />
        </div>
      ))}
    </div>
  );
}
