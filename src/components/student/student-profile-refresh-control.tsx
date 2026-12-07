"use client";

import type { UiMessages } from "@/lib/language/ui-messages";
import { useUiMessages, useUiFeedback } from "@/components/layout/language-provider";
import { RefreshCw } from "lucide-react";
import { useRouter } from "@/components/navigation/use-app-router";
import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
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
  if (milliseconds <= 0) return ui("Actualizarea este disponibilă acum.");

  const totalMinutes = Math.ceil(milliseconds / 60000);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;

  if (hours === 0) {
    return ui("Mai sunt {0} min până la următoarea actualizare.", minutes);
  }

  return minutes
    ? ui("Mai sunt {0} h și {1} min până la următoarea actualizare.", hours, minutes)
    : ui("Mai sunt {0} h până la următoarea actualizare.", hours);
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
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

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
    setStatusMessage(null);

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

      setStatusMessage(
        "Profilul a fost actualizat și repoziționat în rezultate.",
      );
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
      : remainingTimeLabel(remainingMilliseconds, ui);

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">
        {ui("Actualizarea manuală repoziționează profilul înaintea profilurilor actualizate mai demult. Este disponibilă o dată la 20 de ore.")}
      </p>

      <p className="text-sm font-medium" aria-live="polite">
        {availabilityMessage}
      </p>

      <Button
        type="button"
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
        <p role="alert" className="text-sm text-destructive">
          {localizeFeedback(errorMessage)}
        </p>
      ) : null}

      {statusMessage ? (
        <p role="status" className="text-sm text-foreground">
          {localizeFeedback(statusMessage)}
        </p>
      ) : null}
    </div>
  );
}
