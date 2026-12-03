"use client";

import { useTranslations } from "@/components/layout/language-provider";
import { useRouter } from "@/components/navigation/use-app-router";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { parseStudentDirectorySort, publicStudentDirectoryHref, studentDirectorySortOptions, type StudentDirectorySort } from "@/lib/public-students/public-student-directory-order";

export function PublicStudentDirectorySort({ sort }: { sort: StudentDirectorySort }) {
  const t = useTranslations();
  const router = useRouter();
  const labels = {
    recent: t(studentDirectorySortOptions.recent, "Recently updated", "Mis à jour récemment"),
    rating: t(studentDirectorySortOptions.rating, "Highest rated", "Les mieux notés"),
    completed: t(studentDirectorySortOptions.completed, "Most completed appointments", "Le plus de rendez-vous terminés"),
  } satisfies Record<StudentDirectorySort, string>;

  return (
    <Select
      value={sort}
      onValueChange={(value) => router.push(publicStudentDirectoryHref(1, parseStudentDirectorySort(value)))}
    >
      <SelectTrigger aria-label={t("Sortează studenții", "Sort students", "Trier les étudiants")}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {Object.entries(labels).map(([value, label]) => (
          <SelectItem key={value} value={value}>{label}</SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
