import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "@/components/navigation/app-link";

import { publicStudentDirectoryHref, type StudentDirectorySort } from "@/lib/public-students/public-student-directory-order";
import { Button } from "@/components/ui/button";
import { translator, type Language } from "@/lib/language/language";
import {
  publicStudentPaginationItems,
  publicStudentSearchHref,
} from "@/lib/public-students/public-student-search-pagination";

type PublicStudentPaginationProps = {
  page: number;
  totalPages: number;
  language?: Language;
} & (
  | { treatmentSlug: string; citySlug: string; sort?: never }
  | { treatmentSlug?: never; citySlug?: never; sort?: StudentDirectorySort }
);

function PaginationList({ page, totalPages, treatmentSlug, citySlug, sort, compact, language = "ro" }: PublicStudentPaginationProps & { compact: boolean }) {
  const t = translator(language);
  const href = (target: number) => treatmentSlug && citySlug
    ? publicStudentSearchHref(treatmentSlug, citySlug, target)
    : publicStudentDirectoryHref(target, sort);
  return (
    <ul className={`${compact ? "flex sm:hidden" : "hidden sm:flex"} items-center justify-center gap-1`}>
      <li>
        {page > 1 ? (
          <Button asChild variant="outline" size="icon">
            <Link href={href(page - 1)} prefetch={false} rel="prev" aria-label={t("Pagina anterioară", "Previous page", "Page précédente")}>
              <ChevronLeft aria-hidden="true" />
            </Link>
          </Button>
        ) : (
          <Button type="button" variant="outline" size="icon" disabled aria-label={t("Pagina anterioară", "Previous page", "Page précédente")}>
            <ChevronLeft aria-hidden="true" />
          </Button>
        )}
      </li>
      {publicStudentPaginationItems(page, totalPages, compact).map((item) => (
        <li key={item}>
          {typeof item === "number" ? (
            <Button asChild variant={item === page ? "default" : "outline"} size="icon" className="tabular-nums">
              <Link
                href={href(item)}
                prefetch={false}
                aria-label={item === page
                  ? t(`Pagina ${item}, pagina curentă`, `Page ${item}, current page`, `Page ${item}, page actuelle`)
                  : t(`Pagina ${item}`, `Page ${item}`, `Page ${item}`)}
                aria-current={item === page ? "page" : undefined}
              >
                {item}
              </Link>
            </Button>
          ) : (
            <span className="inline-flex h-11 w-5 items-center justify-center text-muted-foreground">
              <span aria-hidden="true">…</span>
              <span className="sr-only">{t("Pagini intermediare", "Skipped pages", "Pages intermédiaires")}</span>
            </span>
          )}
        </li>
      ))}
      <li>
        {page < totalPages ? (
          <Button asChild variant="outline" size="icon">
            <Link href={href(page + 1)} prefetch={false} rel="next" aria-label={t("Pagina următoare", "Next page", "Page suivante")}>
              <ChevronRight aria-hidden="true" />
            </Link>
          </Button>
        ) : (
          <Button type="button" variant="outline" size="icon" disabled aria-label={t("Pagina următoare", "Next page", "Page suivante")}>
            <ChevronRight aria-hidden="true" />
          </Button>
        )}
      </li>
    </ul>
  );
}

export function PublicStudentPagination(props: PublicStudentPaginationProps) {
  if (props.totalPages <= 1) return null;
  const t = translator(props.language ?? "ro");
  return (
    <nav aria-label={t("Paginarea rezultatelor", "Results pagination", "Pagination des résultats")} className="flex justify-center">
      <PaginationList {...props} compact />
      <PaginationList {...props} compact={false} />
    </nav>
  );
}
