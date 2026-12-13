"use client";

import type { UiMessages } from "@/lib/language/ui-messages";
import { useUiMessages, useUiFeedback } from "@/components/layout/language-provider";
import { Clock3, Info, RefreshCw } from "lucide-react";
import { useRouter } from "@/components/navigation/use-app-router";
import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { PROFILE_REFRESH_COOLDOWN_MS } from "@/lib/student-profile/profile-refresh";

type StudentProfileRefreshControlProps = {
  hasProfile: boolean;
  isPublished: boolean;
  initialLastRefreshedAt: string | null;
  initialNow: string;
};

type RefreshResponse = {
  error?: string;
  lastRefreshedAt?: string;
  nextRefreshAt?: string;
};

function remainingTimeLabel(milliseconds: number, ui: UiMessages) {
  const totalMinutes = Math.ceil(milliseconds / 60_000);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  const compact = hours > 0
    ? ui("{0} h", Math.ceil(totalMinutes / 60))
    : ui("{0} min", minutes);
  const full = hours === 0
    ? ui("Mai sunt {0} min până la următoarea actualizare.", minutes)
    : minutes
      ? ui("Mai sunt {0} h și {1} min până la următoarea actualizare.", hours, minutes)
      : ui("Mai sunt {0} h până la următoarea actualizare.", hours);

  return { compact, full };
}

export function StudentProfileRefreshControl({
  hasProfile,
  isPublished,
  initialLastRefreshedAt,
  initialNow,
}: StudentProfileRefreshControlProps) {
  const localizeFeedback = useUiFeedback();
  const ui = useUiMessages();
  const router = useRouter();
  const [now, setNow] = useState(() => Date.parse(initialNow));
  const [lastRefreshedAt, setLastRefreshedAt] = useState(
    initialLastRefreshedAt,
  );
  const [isPending, setIsPending] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 30000);
    return () => window.clearInterval(timer);
  }, []);

  const nextRefreshTimestamp = lastRefreshedAt
    ? Date.parse(lastRefreshedAt) + PROFILE_REFRESH_COOLDOWN_MS
    : now;
  const remainingMilliseconds = Math.max(0, nextRefreshTimestamp - now);
  const cooldownActive = remainingMilliseconds > 0;
  const canRefresh =
    hasProfile && isPublished && !cooldownActive && !isPending;

  async function refreshProfile() {
    if (!canRefresh) return;

    setIsPending(true);
    setErrorMessage(null);

    try {
      const response = await fetch("/api/student-profile/refresh", {
        method: "POST",
      });
      const result = (await response.json()) as RefreshResponse;

      if (result.lastRefreshedAt) {
        setLastRefreshedAt(result.lastRefreshedAt);
        setNow(Date.now());
      }

      if (!response.ok) {
        setErrorMessage(
          result.error ??
            "Profilul nu a putut fi actualizat în rezultate.",
        );
        return;
      }

      router.refresh();
    } catch {
      setErrorMessage(
        "A apărut o eroare de conexiune. Încearcă din nou.",
      );
    } finally {
      setIsPending(false);
    }
  }

  const availabilityMessage = !hasProfile
    ? ui("Salvează mai întâi informațiile profesionale.")
    : !isPublished
      ? ui("Publică profilul pentru a-l putea actualiza în rezultate.")
      : cooldownActive ? null : ui("Actualizarea este disponibilă acum.");
  const countdown = hasProfile && isPublished && cooldownActive
    ? remainingTimeLabel(remainingMilliseconds, ui)
    : null;

  return (
    <div className="@container">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-1 gap-y-3 @2xl:grid-cols-[minmax(0,1fr)_auto_auto] @2xl:gap-x-6">
        <div className="col-start-1 row-start-1 flex min-w-0 items-start gap-3 @2xl:items-center">
          <span className="mt-1 inline-flex size-9 shrink-0 items-center justify-center rounded-full border bg-muted/30 @2xl:mt-0">
            <RefreshCw className="size-4" aria-hidden="true" />
          </span>
          <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
            <h2 className="flex min-h-11 min-w-0 items-center font-semibold [overflow-wrap:anywhere] @2xl:min-h-0">{ui("Actualizarea profilului")}</h2>
            {countdown ? (
              <span className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap text-sm font-medium text-muted-foreground tabular-nums" title={countdown.full}>
                <Clock3 className="size-3.5" aria-hidden="true" />
                <span aria-hidden="true">{countdown.compact}</span>
                <span className="sr-only" aria-live="polite">{countdown.full}</span>
              </span>
            ) : null}
          </div>
        </div>
        {availabilityMessage ? (
          <p className="col-span-full text-sm font-medium @2xl:pl-12" aria-live="polite">{availabilityMessage}</p>
        ) : null}

        <Button
          type="button"
          className="col-span-full @2xl:col-span-1 @2xl:col-start-2 @2xl:row-start-1"
          disabled={!canRefresh}
          onClick={() => void refreshProfile()}
        >
          <RefreshCw
            className={isPending ? "animate-spin" : undefined}
            aria-hidden="true"
          />
          {isPending ? ui("Se actualizează...") : ui("Actualizează profilul")}
        </Button>

        {errorMessage ? (
          <p role="alert" className="col-span-full text-sm text-destructive">
            {localizeFeedback(errorMessage)}
          </p>
        ) : null}

        <Dialog>
          <DialogTrigger asChild>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="col-start-2 row-start-1 size-11 self-start text-muted-foreground @2xl:col-start-3 @2xl:self-center"
              aria-label={ui("Despre actualizarea profilului")}
            >
              <Info className="size-5" aria-hidden="true" />
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Info className="size-5 shrink-0 text-muted-foreground" aria-hidden="true" />
                {ui("Actualizarea profilului")}
              </DialogTitle>
              <DialogDescription>
                {ui("Actualizarea mută profilul înaintea celor actualizate mai demult.")}
              </DialogDescription>
            </DialogHeader>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}
