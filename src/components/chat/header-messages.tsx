"use client";

import Link from "@/components/navigation/app-link";
import { MessageCircle } from "lucide-react";
import { compactHeaderIconControlClassName, headerNeutralControlClassName } from "@/components/layout/header-action-styles";
import { useTranslations } from "@/components/layout/language-provider";
import { cn } from "@/lib/utils";
import { useUnreadChatCount } from "./chat-notifications-provider";

export function HeaderMessages() {
  const count = useUnreadChatCount();
  const t = useTranslations();
  const title = t("Mesaje", "Messages", "Messages");
  const label = count === 1
    ? t("Mesaje: o conversație cu mesaje necitite", "Messages: one unread conversation", "Messages : une conversation non lue")
    : count > 0
      ? t(`Mesaje: ${count} conversații cu mesaje necitite`, `Messages: ${count} unread conversations`, `Messages : ${count} conversations non lues`)
      : title;
  return (
    <Link href="/cont/mesaje" prefetch={false} className={cn(headerNeutralControlClassName, "relative inline-flex shrink-0 items-center gap-2 px-2 sm:px-3", compactHeaderIconControlClassName)} aria-label={label}>
      <MessageCircle className="size-5" aria-hidden="true" /><span className="hidden text-sm font-medium lg:inline">{title}</span>
      {count > 0 ? <span className="absolute -right-1 -top-1 min-w-4 rounded-full bg-primary px-1 text-center text-[10px] font-semibold leading-4 text-primary-foreground">{count > 99 ? "99+" : count}</span> : null}
    </Link>
  );
}
