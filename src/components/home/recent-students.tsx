import { getLanguage, getTranslations } from "@/lib/language/server";
import { unstable_rethrow } from "next/navigation";
import { TranslationRefresh } from "@/components/translations/translation-refresh";
import { PublicStudentDirectoryGrid } from "@/components/public-students/public-student-directory-grid";
import { Card, CardContent } from "@/components/ui/card";
import { listPublicStudentDirectory } from "@/lib/public-students/public-student-directory";

const HOME_STUDENT_LIMIT = 8;

export async function RecentStudents({ excludedUserId }: { excludedUserId?: string }) {
  const t = await getTranslations();
  const language = await getLanguage();
  let directory;
  try {
    directory = await listPublicStudentDirectory({ page: 1, sort: "recent", excludedUserId, language });
  } catch (error) {
    unstable_rethrow(error);
    console.error("Home public profiles unavailable:", error instanceof Error ? error.name : "UnknownError");
    return <p className="home-profile-empty">{t("Profilurile nu se pot încărca momentan.", "Profiles are temporarily unavailable.", "Les profils sont momentanément indisponibles.")}</p>;
  }

  if (!directory.results.length) {
    return (
      <Card className="border-dashed bg-muted/15">
        <CardContent className="py-6 text-center text-muted-foreground">
          {t("Momentan nu există profiluri publicate.", "No profiles have been published yet.", "Aucun profil n’a encore été publié.")}
        </CardContent>
      </Card>
    );
  }

  return <>
    {directory.translationPending ? <TranslationRefresh key={language} /> : null}
    <PublicStudentDirectoryGrid students={directory.results.slice(0, HOME_STUDENT_LIMIT)} heading="h3" />
  </>;
}

export async function RecentStudentsLoading() {
  const t = await getTranslations();
  return <p className="home-profile-empty" role="status">{t("Se încarcă profilurile…", "Loading profiles…", "Chargement des profils…")}</p>;
}
