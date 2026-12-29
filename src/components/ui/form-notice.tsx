import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

type FormNoticeProps = {
  children: ReactNode;
  tone?: "error" | "warning";
  id?: string;
  className?: string;
};

export function FormNotice({ children, tone = "error", id, className }: FormNoticeProps) {
  if (!children) return null;

  return (
    <p
      id={id}
      role={tone === "error" ? "alert" : "status"}
      className={cn(
        "min-w-0 rounded-xl border p-3 text-left text-sm [overflow-wrap:anywhere]",
        tone === "error"
          ? "border-red-500/35 bg-red-500/10 text-red-800 dark:text-red-300"
          : "border-amber-500/35 bg-amber-500/10 text-amber-800 dark:text-amber-300",
        className,
      )}
    >
      {children}
    </p>
  );
}
