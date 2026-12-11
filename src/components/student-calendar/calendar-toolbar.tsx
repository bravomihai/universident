"use client";

import type { CalendarRef } from "@fullcalendar/react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { type RefObject, useEffect, useRef, useState } from "react";

import { useUiMessages } from "@/components/layout/language-provider";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export function CalendarToolbar({ calendarRef, canGoBack, periodLabel }: {
  calendarRef: RefObject<CalendarRef | null>;
  canGoBack: boolean;
  periodLabel: string;
}) {
  const ui = useUiMessages();
  const toolbarRef = useRef<HTMLDivElement>(null);
  const previousRef = useRef<HTMLButtonElement>(null);
  const [canChooseView, setCanChooseView] = useState(false);
  const [preferredView, setPreferredView] = useState<"timeGridDay" | "timeGridWeek">("timeGridWeek");
  const view = canChooseView ? preferredView : "timeGridDay";

  useEffect(() => {
    const toolbar = toolbarRef.current;
    const previous = previousRef.current;
    if (!toolbar || !previous) return;

    const observer = new ResizeObserver(([entry]) => {
      const rem = Number.parseFloat(getComputedStyle(document.documentElement).fontSize);
      const gap = Number.parseFloat(getComputedStyle(toolbar).columnGap);
      // Each text control needs 8rem, in addition to the two arrows and three gaps.
      const minimumWidth = 16 * rem + 2 * previous.getBoundingClientRect().width + 3 * gap;
      setCanChooseView(entry.contentRect.width >= minimumWidth);
    });
    observer.observe(toolbar);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const calendar = calendarRef.current?.getApi();
    if (calendar && calendar.view.type !== view) calendar.changeView(view);
  }, [calendarRef, view]);

  return (
    <div ref={toolbarRef} className="flex min-w-0 items-center gap-2">
      <Button ref={previousRef} variant="outline" size="icon" aria-label={ui("Perioada anterioară")} disabled={!canGoBack} onClick={() => calendarRef.current?.getApi().prev()}>
        <ChevronLeft />
      </Button>
      <Button variant="outline" className={canChooseView ? "min-w-32 shrink" : "min-w-0 flex-1"} onClick={() => calendarRef.current?.getApi().today()}>
        <span className="truncate">{periodLabel}</span>
      </Button>
      <Button variant="outline" size="icon" aria-label={ui("Perioada următoare")} onClick={() => calendarRef.current?.getApi().next()}>
        <ChevronRight />
      </Button>
      {canChooseView ? (
        <Select value={preferredView} onValueChange={(next) => {
          if (next === "timeGridDay" || next === "timeGridWeek") setPreferredView(next);
        }}>
          <SelectTrigger className="ml-auto w-32 shrink-0" aria-label={ui("Vedere calendar")}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="timeGridDay">{ui("Zi")}</SelectItem>
            <SelectItem value="timeGridWeek">{ui("Săptămână")}</SelectItem>
          </SelectContent>
        </Select>
      ) : null}
    </div>
  );
}
