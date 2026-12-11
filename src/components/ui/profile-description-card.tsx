import { TranslatableDescription, type DescriptionText } from "@/components/translations/translatable-description";
import { Card, CardContent, CardHeader } from "@/components/ui/card";

export function ProfileDescriptionCard({ headingId, title, content }: {
  headingId: string;
  title: string;
  content: DescriptionText;
}) {
  if (!content.original?.trim()) return null;

  return (
    <section aria-labelledby={headingId} className="max-w-3xl">
      <Card size="sm" className="gap-2">
        <CardHeader>
          <h2 id={headingId} className="text-xl font-semibold">{title}</h2>
        </CardHeader>
        <CardContent>
          <TranslatableDescription content={content} className="whitespace-pre-line break-words text-base text-muted-foreground" />
        </CardContent>
      </Card>
    </section>
  );
}
