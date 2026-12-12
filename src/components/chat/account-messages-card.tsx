"use client";

import { AccountLinkCard } from "@/components/account/account-link-card";
import { useUiMessages } from "@/components/layout/language-provider";
import { MessageCircle } from "lucide-react";
import { useUnreadChatCount } from "./chat-notifications-provider";

export function AccountMessagesCard({ initialCount }: { initialCount: number }) {
  const ui = useUiMessages();
  const count = useUnreadChatCount(initialCount);
  const hasUnreadMessages = count > 0;
  return (
    <AccountLinkCard
      href="/cont/mesaje"
      title={ui("Mesaje")}
      icon={MessageCircle}
      prefetch={false}
      emphasized={hasUnreadMessages}
      iconBadge={hasUnreadMessages ? {
        count,
        label: count === 1 ? ui("O conversație necitită") : ui("{0} conversații necitite", count),
      } : undefined}
    />
  );
}
