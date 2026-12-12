"use client";

import { X, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

import { useUiMessages } from "@/components/layout/language-provider";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

export function ConfirmationDialog({
  open,
  title,
  icon: Icon,
  compactHeader = false,
  description,
  footerStart,
  confirmLabel,
  pending = false,
  onCancel,
  onConfirm,
  children,
}: {
  open: boolean;
  title: string;
  icon: LucideIcon;
  compactHeader?: boolean;
  description?: ReactNode;
  footerStart?: ReactNode;
  confirmLabel: string;
  pending?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
  children?: ReactNode;
}) {
  const ui = useUiMessages();

  return (
    <Dialog open={open} onOpenChange={(open) => { if (!open && !pending) onCancel(); }}>
      <DialogContent
        {...(description ? {} : { "aria-describedby": undefined })}
        showCloseButton={false}
        className={cn(
          "max-h-[calc(100dvh-2rem)] max-w-md grid-cols-[minmax(0,1fr)_auto] gap-x-3 overflow-x-hidden",
          compactHeader && "gap-y-2",
        )}
      >
        <DialogHeader className={cn(
          "col-start-1 row-start-1 flex items-center gap-3 self-center space-y-0 pr-0 text-left",
          compactHeader && "gap-2",
        )}>
          <span className={cn(
            "inline-flex shrink-0 items-center justify-center text-muted-foreground",
            !compactHeader && "size-10 rounded-full border bg-muted/30",
          )}>
            <Icon className="size-5" aria-hidden="true" />
          </span>
          <DialogTitle className="min-w-0 flex-1 [overflow-wrap:anywhere]">{title}</DialogTitle>
        </DialogHeader>

        {description || children ? (
          <div className="col-span-2 space-y-3">
            {description ? (
              <DialogDescription asChild>
                <div className="space-y-2">{description}</div>
              </DialogDescription>
            ) : null}
            {children}
          </div>
        ) : null}

        <DialogFooter className={cn(
          "col-span-2",
          compactHeader && "mt-3",
          footerStart && "flex-col gap-3 sm:items-center sm:justify-between",
        )}>
          {footerStart}
          <Button type="button" variant="destructive" className="w-full sm:w-auto" disabled={pending} onClick={onConfirm}>
            {pending ? ui("Se salvează…") : confirmLabel}
          </Button>
        </DialogFooter>
        <DialogClose asChild>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className={cn(
              "col-start-2 row-start-1 size-11 self-center text-muted-foreground",
              compactHeader && "-my-2",
            )}
            aria-label={ui("Închide")}
            disabled={pending}
          >
            <X className="size-4" aria-hidden="true" />
          </Button>
        </DialogClose>
      </DialogContent>
    </Dialog>
  );
}
