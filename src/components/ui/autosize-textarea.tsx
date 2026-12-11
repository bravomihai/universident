"use client";

import { type ComponentProps, useState } from "react";

import { cn } from "@/lib/utils";

export function AutosizeTextarea({ className, value, defaultValue, onChange, ...props }: Omit<ComponentProps<"textarea">, "rows">) {
  const [uncontrolledValue, setUncontrolledValue] = useState(defaultValue ?? "");

  return (
    <div className={cn("autosize-textarea overflow-hidden rounded-md border border-input bg-background text-[length:var(--text-body)] transition focus-within:border-ring focus-within:ring-[3px] focus-within:ring-ring/50", className)}>
      <div aria-hidden="true">{value ?? uncontrolledValue}{"\u200b"}</div>
      <textarea
        {...props}
        rows={1}
        value={value}
        defaultValue={defaultValue}
        onChange={(event) => {
          if (value === undefined) setUncontrolledValue(event.currentTarget.value);
          onChange?.(event);
        }}
      />
    </div>
  );
}
