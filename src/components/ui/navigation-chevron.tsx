import { ChevronRight } from "lucide-react";

import { cn } from "@/lib/utils";

export function NavigationChevron({ className }: { className?: string }) {
  return (
    <ChevronRight
      aria-hidden="true"
      className={cn(
        "size-4 shrink-0 transition-transform duration-150",
        "group-hover:translate-x-0.5 group-focus-visible:translate-x-0.5",
        "group-hover/button:translate-x-0.5 group-focus-visible/button:translate-x-0.5",
        className,
      )}
    />
  );
}
