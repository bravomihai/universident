import type { ComponentProps } from "react";
import Link from "@/components/navigation/app-link";

import { Button } from "@/components/ui/button";
import { NavigationChevron } from "@/components/ui/navigation-chevron";
import { cn } from "@/lib/utils";

export function NavigationLink({
  href,
  children,
  className,
  ...props
}: ComponentProps<typeof Link>) {
  const content = (
    <>
      <span>{children}</span>
      <NavigationChevron />
    </>
  );

  return (
    <Button
      asChild
      size="lg"
      variant="outline"
      className={cn("navigation-link w-fit rounded-[.85rem] text-base shadow-xs", className)}
    >
      {typeof href === "string" && href.startsWith("#") ? (
        // In-page anchors should scroll natively, without a router transition.
        <a {...props} href={href}>{content}</a>
      ) : (
        <Link {...props} href={href}>{content}</Link>
      )}
    </Button>
  );
}
