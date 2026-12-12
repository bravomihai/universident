import { Check } from "lucide-react";
import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";

export function Checkbox({ className, ...props }: Omit<ComponentProps<"input">, "type">) {
  return (
    <span className={cn("relative inline-flex size-4 shrink-0 has-disabled:opacity-60", className)}>
      <input
        {...props}
        type="checkbox"
        className="peer block size-full cursor-pointer appearance-none rounded-sm border border-primary/70 bg-secondary checked:border-primary checked:bg-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed forced-colors:appearance-auto"
      />
      <Check
        className="pointer-events-none absolute inset-0 m-auto size-3 text-primary-foreground opacity-0 peer-checked:opacity-100 forced-colors:hidden"
        aria-hidden="true"
      />
    </span>
  );
}
