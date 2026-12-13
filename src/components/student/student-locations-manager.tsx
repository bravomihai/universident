"use client";

import { useUiMessages } from "@/components/layout/language-provider";
import { MapPin, Plus } from "lucide-react";
import Link from "@/components/navigation/app-link";
import { useRouter } from "@/components/navigation/use-app-router";
import { useState } from "react";
import { StudentLocationCard, type StudentLocationCardData } from "@/components/student/student-location-card";
import { StudentResourceArchiveDialog } from "@/components/student/student-resource-archive-dialog";
import { useCardFeedback } from "@/components/student/use-card-feedback";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export function StudentLocationsManager({ initialLocations }: { initialLocations: StudentLocationCardData[]; hasStudentProfile: boolean }) {
  const ui = useUiMessages();
  const router = useRouter(); const [locations, setLocations] = useState(initialLocations); const [pendingId, setPendingId] = useState<string | null>(null); const [candidate, setCandidate] = useState<StudentLocationCardData | null>(null); const { feedbackById, showFeedback } = useCardFeedback();
  async function archive(location: StudentLocationCardData) { setCandidate(null); setPendingId(location.id); try { const response = await fetch(`/api/student-locations/${encodeURIComponent(location.id)}`, { method: "DELETE" }); const result = await response.json(); if (!response.ok) throw new Error(result.error ?? "Locația nu a putut fi arhivată."); setLocations((items) => items.filter((item) => item.id !== location.id)); router.refresh(); } catch (caught) { showFeedback(location.id, { type: "error", message: caught instanceof Error ? caught.message : "Locația nu a putut fi arhivată." }); } finally { setPendingId(null); } }
  return <>
    <h1 className="sr-only">{ui("Locații")}</h1>
    <div className="card-adjacent flex flex-col sm:items-end">
      <Button asChild><Link href="/cont/locatii/nou"><Plus />{ui("Adaugă locație")}</Link></Button>
    </div>
    {locations.length ? <div className="grid gap-4 lg:grid-cols-2">{locations.map((location) => <StudentLocationCard key={location.id} location={location} isPending={pendingId === location.id} isDisabled={pendingId !== null} feedback={feedbackById[location.id] ?? null} onArchive={setCandidate} />)}</div> : <Card className="border-dashed"><CardContent className="flex flex-col items-center py-12 text-center"><MapPin className="mb-3" /><h2 className="font-semibold">{ui("Nu ai adăugat nicio locație")}</h2></CardContent></Card>}
    {candidate ? (
      <StudentResourceArchiveDialog
        resource="location"
        onCancel={() => setCandidate(null)}
        onConfirm={() => void archive(candidate)}
      />
    ) : null}
  </>;
}
