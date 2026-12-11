import { TranslatableDescription, type DescriptionText } from "@/components/translations/translatable-description";
import { Card, CardContent } from "@/components/ui/card";

export function ProfileDescriptionCard({ headingId, title, content }: {
  headingId: string;
  title: string;
  content: DescriptionText;
}) {
  if (!content.original?.trim()) return null;

  return (
    <section aria-labelledby={headingId} className="max-w-3xl space-y-3">
      <h2 id={headingId} className="card-adjacent text-xl font-semibold">{title}</h2>
      <Card size="sm">
        <CardContent>
          <TranslatableDescription content={content} className="whitespace-pre-line break-words text-base text-muted-foreground" />
        </CardContent>
      </Card>
    </section>
  );
}
