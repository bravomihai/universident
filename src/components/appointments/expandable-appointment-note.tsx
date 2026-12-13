"use client";

import { useEffect, useId, useRef, useState } from "react";

import { useUiMessages } from "@/components/layout/language-provider";
import { cn } from "@/lib/utils";

export function ExpandableAppointmentNote({ note, className }: { note: string; className?: string }) {
  const ui = useUiMessages();
  const noteId = useId();
  const paragraphRef = useRef<HTMLParagraphElement>(null);
  const [expanded, setExpanded] = useState(false);
  const [hasOverflow, setHasOverflow] = useState(false);

  useEffect(() => {
    const paragraph = paragraphRef.current;
    if (!paragraph) return;

    // Measure the full paragraph inside the clipped container so wrapping changes
    // are observable even when the visible height stays at five lines.
    const observer = new ResizeObserver(() => {
      const lineHeight = Number.parseFloat(window.getComputedStyle(paragraph).lineHeight);
      setHasOverflow(paragraph.getBoundingClientRect().height > lineHeight * 5 + 0.5);
    });
    observer.observe(paragraph);
    return () => observer.disconnect();
  }, []);

  return (
    <div>
      <div id={noteId} className={expanded ? undefined : "max-h-[5lh] overflow-hidden"}>
        <p ref={paragraphRef} className={cn("whitespace-pre-wrap", className)}>{note}</p>
      </div>
      {hasOverflow ? (
        <button
          type="button"
          className="mt-1 cursor-pointer rounded-sm text-xs font-medium text-muted-foreground underline underline-offset-4 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
          aria-controls={noteId}
          aria-expanded={expanded}
          onClick={() => setExpanded((current) => !current)}
        >
          {expanded ? ui("Vezi mai puțin") : ui("Vezi mai mult")}
        </button>
      ) : null}
    </div>
  );
}
