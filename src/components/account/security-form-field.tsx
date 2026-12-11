import type { ComponentProps } from "react";

import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { cn } from "@/lib/utils";

type SecurityFormFieldProps = Omit<
  ComponentProps<typeof Input>,
  "id" | "placeholder"
> & {
  id: string;
  label: string;
  password?: boolean;
};

export function SecurityFormField({
  id,
  label,
  password,
  className,
  ...props
}: SecurityFormFieldProps) {
  const Control = password ? PasswordInput : Input;

  return (
    <div className="group/security-field relative min-w-0">
      <Control
        {...props}
        id={id}
        placeholder=" "
        className={cn("h-12 px-3 pt-5 pb-1", password && "pr-10", className)}
      />
      <label
        htmlFor={id}
        className={cn(
          "absolute top-2 left-3 right-3 text-xs leading-none font-medium text-muted-foreground",
          "motion-safe:transition-[top,translate,font-size]",
          "group-has-[input:placeholder-shown:not(:focus,:autofill)]/security-field:top-1/2",
          "group-has-[input:placeholder-shown:not(:focus,:autofill)]/security-field:-translate-y-1/2",
          "group-has-[input:placeholder-shown:not(:focus,:autofill)]/security-field:text-sm",
          "group-has-[input:disabled]/security-field:cursor-not-allowed group-has-[input:disabled]/security-field:opacity-50",
          password && "right-10",
        )}
      >
        {label}
      </label>
    </div>
  );
}
