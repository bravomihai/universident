import { ChevronRight, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

import Link from "@/components/navigation/app-link";
import { Card, CardContent } from "@/components/ui/card";
import {
  clickableCardClassName,
  clickableCardIndicatorClassName,
  clickableCardLinkClassName,
} from "@/components/ui/clickable-card-styles";
import { ProfileAvatar } from "@/components/ui/profile-avatar";
import { cn } from "@/lib/utils";

type AccountLinkCardProps = {
  href: string;
  title: string;
  emphasized?: boolean;
  prefetch?: boolean;
  status?: string;
  statusVariant?: "default" | "success";
  indicator?: ReactNode;
  children?: ReactNode;
} & (
  | { icon: LucideIcon; avatarUrl?: never }
  | { icon?: never; avatarUrl: string | null }
);

export function AccountLinkCard({
  href,
  title,
  icon: Icon,
  avatarUrl,
  emphasized = false,
  prefetch,
  status,
  statusVariant = "default",
  indicator,
  children,
}: AccountLinkCardProps) {
  return (
    <Link href={href} prefetch={prefetch} className={clickableCardLinkClassName}>
      <Card size="sm" className={cn(clickableCardClassName, emphasized && "bg-primary/[0.04] ring-primary/30")}>
        <CardContent className="grid h-full grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3">
          {Icon ? (
            <span className="inline-flex size-9 items-center justify-center rounded-full border bg-muted/30">
              <Icon className="size-4" aria-hidden="true" />
            </span>
          ) : (
            <ProfileAvatar name={title} imageUrl={avatarUrl} className="size-12 self-start text-sm" />
          )}
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <h2 className="min-w-0 font-semibold [overflow-wrap:anywhere]">{title}</h2>
              {status ? (
                <span
                  className={cn(
                    "max-w-full rounded-full border px-2.5 py-0.5 text-xs font-medium",
                    statusVariant === "success"
                      ? "border-emerald-500/35 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                      : "bg-muted/30",
                  )}
                >
                  {status}
                </span>
              ) : null}
            </div>
            {children ? <div className="text-sm text-muted-foreground">{children}</div> : null}
          </div>
          <div className="flex items-center gap-2">
            {indicator}
            <ChevronRight className={cn(clickableCardIndicatorClassName, "size-4 text-muted-foreground")} aria-hidden="true" />
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}
