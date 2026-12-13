"use client";

import { useUiMessages } from "@/components/layout/language-provider";
import { Plus, Stethoscope } from "lucide-react";
import Link from "@/components/navigation/app-link";
import { useRouter } from "@/components/navigation/use-app-router";
import { useState } from "react";

import { StudentTreatmentCard, type StudentTreatmentCardData } from "@/components/student/student-treatment-card";
import { StudentResourceArchiveDialog } from "@/components/student/student-resource-archive-dialog";
import { useCardFeedback } from "@/components/student/use-card-feedback";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export function StudentTreatmentsManager({ initialTreatments, hasStudentProfile }: { initialTreatments: StudentTreatmentCardData[]; hasStudentProfile: boolean }) {
  const ui = useUiMessages();
  const router = useRouter();
  const [treatments, setTreatments] = useState(initialTreatments);
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [candidate, setCandidate] = useState<StudentTreatmentCardData | null>(null);
  const { feedbackById, showFeedback, clearFeedback } = useCardFeedback();
  async function archive(treatment: StudentTreatmentCardData) {
    setCandidate(null); setPendingId(treatment.id); clearFeedback(treatment.id);
    try {
      const response = await fetch(`/api/student-treatments/${encodeURIComponent(treatment.id)}`, { method: "DELETE" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "Tratamentul nu a putut fi arhivat.");
      setTreatments((items) => items.filter((item) => item.id !== treatment.id)); router.refresh();
    } catch (caught) { showFeedback(treatment.id, { type: "error", message: caught instanceof Error ? caught.message : "Tratamentul nu a putut fi arhivat." }); }
    finally { setPendingId(null); }
  }
  return <>
    <h1 className="sr-only">{ui("Tratamente")}</h1>
    <div className="card-adjacent flex flex-col sm:items-end">
      <Button asChild><Link href="/cont/tratamente/nou"><Plus />{ui("Adaugă tratament")}</Link></Button>
    </div>
    {!hasStudentProfile ? <p className="rounded-2xl border p-4 text-sm text-muted-foreground">{ui("Completează mai întâi profilul profesional.")}</p> : null}
    {treatments.length ? <div className="grid gap-4 lg:grid-cols-2">{treatments.map((treatment) => <StudentTreatmentCard key={treatment.id} treatment={treatment} isPending={pendingId === treatment.id} isDisabled={pendingId !== null} feedback={feedbackById[treatment.id] ?? null} onArchive={setCandidate} />)}</div> : <Card className="border-dashed"><CardContent className="flex flex-col items-center py-12 text-center"><Stethoscope className="mb-3 size-6" /><h2 className="font-semibold">{ui("Nu ai adăugat niciun tratament")}</h2></CardContent></Card>}
    {candidate ? (
      <StudentResourceArchiveDialog
        resource="treatment"
        onCancel={() => setCandidate(null)}
        onConfirm={() => void archive(candidate)}
      />
    ) : null}
  </>;
}
