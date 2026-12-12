import { Check, CircleAlert, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

import Link from "@/components/navigation/app-link";
import { Card, CardContent } from "@/components/ui/card";
import {
  clickableCardClassName,
  clickableCardLinkClassName,
} from "@/components/ui/clickable-card-styles";
import { NavigationChevron } from "@/components/ui/navigation-chevron";
import { NotificationCountBadge } from "@/components/ui/notification-count-badge";
import { ProfileAvatar } from "@/components/ui/profile-avatar";
import { cn } from "@/lib/utils";

type AccountLinkCardProps = {
  href: string;
  title: string;
  emphasized?: boolean;
  prefetch?: boolean;
  profileStatus?: { complete: boolean; label: string };
  indicator?: ReactNode;
  children?: ReactNode;
} & (
  | { icon: LucideIcon; avatarUrl?: never; iconBadge?: { count: number; label: string } }
  | { icon?: never; avatarUrl: string | null; iconBadge?: never }
);

export function AccountLinkCard({
  href,
  title,
  icon: Icon,
  iconBadge,
  avatarUrl,
  emphasized = false,
  prefetch,
  profileStatus,
  indicator,
  children,
}: AccountLinkCardProps) {
  const StatusIcon = profileStatus?.complete ? Check : CircleAlert;

  return (
    <Link
      href={href}
      prefetch={prefetch}
      className={clickableCardLinkClassName}
      aria-label={iconBadge ? `${title}, ${iconBadge.label}` : undefined}
    >
      <Card size="sm" className={cn(clickableCardClassName, emphasized && "bg-primary/[0.04] ring-primary/30")}>
        <CardContent className="grid h-full grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3">
          {Icon ? (
            <span className="relative inline-flex size-9 items-center justify-center rounded-full border bg-muted/30">
              <Icon className="size-4" aria-hidden="true" />
              {iconBadge ? <NotificationCountBadge count={iconBadge.count} /> : null}
            </span>
          ) : (
            <ProfileAvatar
              name={title}
              imageUrl={avatarUrl}
              className={cn("size-12 text-sm", children && "self-start")}
            />
          )}
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <h2 className="min-w-0 font-semibold [overflow-wrap:anywhere]">{title}</h2>
              {profileStatus ? (
                <span className="inline-flex shrink-0" title={profileStatus.label}>
                  <StatusIcon
                    className={cn(
                      "size-4",
                      profileStatus.complete
                        ? "text-emerald-700 dark:text-emerald-300"
                        : "text-red-700 dark:text-red-300",
                    )}
                    aria-hidden="true"
                  />
                  <span className="sr-only">{profileStatus.label}</span>
                </span>
              ) : null}
            </div>
            {children ? <div className="text-sm text-muted-foreground">{children}</div> : null}
          </div>
          <div className="flex items-center gap-2">
            {indicator}
            <NavigationChevron className="text-muted-foreground" />
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}
