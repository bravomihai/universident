"use client";

import { AccountLinkCard } from "@/components/account/account-link-card";
import { useUiMessages } from "@/components/layout/language-provider";
import { MessageCircle } from "lucide-react";
import { useUnreadChatCount } from "./chat-notifications-provider";

export function AccountMessagesCard({ initialCount }: { initialCount: number }) {
  const ui = useUiMessages();
  const count = useUnreadChatCount(initialCount);
  return (
    <AccountLinkCard href="/cont/mesaje" title={ui("Mesaje")} icon={MessageCircle} prefetch={false} emphasized={count > 0}>
      <p className={count ? "font-semibold text-primary" : undefined} role="status">
        {count === 1 ? ui("O conversație necitită") : count > 1 ? ui("{0} conversații necitite", count) : ui("Nu ai mesaje necitite.")}
      </p>
    </AccountLinkCard>
  );
}
