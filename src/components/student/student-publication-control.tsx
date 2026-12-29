"use client";

import { FormNotice } from "@/components/ui/form-notice";
import { useUiMessages, useUiFeedback } from "@/components/layout/language-provider";
import { Globe2 } from "lucide-react";
import Link from "@/components/navigation/app-link";
import { useRouter } from "@/components/navigation/use-app-router";
import { Switch } from "radix-ui";
import { useId, useState } from "react";

import { Button } from "@/components/ui/button";
import { NavigationChevron } from "@/components/ui/navigation-chevron";
import type { StudentPublicationRequirement } from "@/lib/student-publication/student-publication-readiness";

type StudentPublicationControlState = {
  isPublished: boolean;
  isPubliclyVisible: boolean;
  canPublish: boolean;
  publicPath: string | null;
  missingRequirements: StudentPublicationRequirement[];
};

type StudentPublicationControlProps = {
  initialState: StudentPublicationControlState;
};

type PublicationResponse = {
  error?: string;
  isPublished?: boolean;
  isPubliclyVisible?: boolean;
  publicPath?: string | null;
  missingRequirements?: StudentPublicationRequirement[];
};

function publicationLabel(state: StudentPublicationControlState) {
  if (state.isPubliclyVisible) return "Publicat";
  if (!state.canPublish || state.isPublished) return "Necesită completări";
  return "Nepublicat";
}

export function StudentPublicationControl({
  initialState,
}: StudentPublicationControlProps) {
  const localizeFeedback = useUiFeedback();
  const ui = useUiMessages();
  const router = useRouter();
  const titleId = useId();
  const [publicationUpdate, setPublicationUpdate] = useState<{
    source: StudentPublicationControlState;
    state: StudentPublicationControlState;
  } | null>(null);
  const [isPending, setIsPending] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const state = publicationUpdate?.source === initialState ? publicationUpdate.state : initialState;
  const label = publicationLabel(state);

  async function updatePublication(isPublished: boolean) {
    if (isPending) return;

    setIsPending(true);
    setErrorMessage(null);

    try {
      const response = await fetch("/api/student-profile/publication", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isPublished }),
      });
      const result = (await response.json()) as PublicationResponse;

      if (!response.ok) {
        if (result.missingRequirements) {
          setPublicationUpdate({
            source: initialState,
            state: {
              ...state,
              canPublish: false,
              isPubliclyVisible: false,
              missingRequirements: result.missingRequirements,
            },
          });
        }
        setErrorMessage(
          result.error ?? "Vizibilitatea profilului nu a putut fi actualizată.",
        );
        return;
      }

      setPublicationUpdate({
        source: initialState,
        state: {
          ...state,
          isPublished: result.isPublished ?? isPublished,
          isPubliclyVisible: result.isPubliclyVisible ?? isPublished,
          publicPath: result.publicPath ?? state.publicPath,
        },
      });
      router.refresh();
    } catch {
      setErrorMessage("A apărut o eroare de conexiune. Încearcă din nou.");
    } finally {
      setIsPending(false);
    }
  }

  return (
    <div className="space-y-3">
      {errorMessage ? <FormNotice>{localizeFeedback(errorMessage)}</FormNotice> : null}
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 md:grid-cols-[auto_auto_minmax(0,1fr)] md:gap-x-5">
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-full border bg-muted/30">
            <Globe2 className="size-4" aria-hidden="true" />
          </span>
          <h2 id={titleId} className="min-w-0 flex-1 font-semibold">{ui("Vizibilitate publică")}</h2>
          <span
            role="status"
            className={label === "Necesită completări"
              ? "rounded-full border border-amber-500/35 bg-amber-500/10 px-2.5 py-1 text-xs font-medium text-amber-800 dark:text-amber-300"
              : "sr-only"}
          >
            {ui(label)}
          </span>
        </div>

        <Switch.Root
          aria-labelledby={titleId}
          checked={state.isPublished}
          disabled={isPending || (!state.isPublished && !state.canPublish)}
          aria-busy={isPending}
          onCheckedChange={(checked) => void updatePublication(checked)}
          className="group/switch col-start-2 row-start-1 inline-flex h-(--control-height) shrink-0 cursor-pointer items-center justify-self-end rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50 md:justify-self-start"
        >
          <span className="inline-flex h-6 w-10 items-center rounded-full border border-muted-foreground/40 bg-muted p-0.5 transition-colors group-data-[state=checked]/switch:border-primary group-data-[state=checked]/switch:bg-primary motion-reduce:transition-none">
            <Switch.Thumb className="size-4 shrink-0 rounded-full bg-card-foreground transition-transform data-[state=checked]:translate-x-4 data-[state=checked]:bg-primary-foreground motion-reduce:transition-none" />
          </span>
        </Switch.Root>

        {state.isPubliclyVisible && state.publicPath ? (
          <Button
            asChild
            variant="outline"
            size="sm"
            className="col-span-full w-full px-2 sm:px-3 md:col-span-1 md:col-start-3 md:row-start-1 md:w-auto md:justify-self-end"
          >
            <Link href={state.publicPath}>
              {ui("Vezi profilul")}
              <NavigationChevron />
            </Link>
          </Button>
        ) : null}

        {!state.isPubliclyVisible && state.missingRequirements.length > 0 ? (
          <ul className="col-span-full space-y-1 text-sm">
            {state.missingRequirements.map((requirement) => (
              <li key={requirement.code}>
                <Link
                  href={requirement.href}
                  className="font-medium underline underline-offset-4"
                >
                  {localizeFeedback(requirement.message)}
                </Link>
              </li>
            ))}
          </ul>
        ) : null}
      </div>
    </div>
  );
}
