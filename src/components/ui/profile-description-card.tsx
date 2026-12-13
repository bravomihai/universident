import { TranslatableDescription, type DescriptionText } from "@/components/translations/translatable-description";
import { Card, CardContent } from "@/components/ui/card";

export function ProfileDescriptionCard({ content }: { content: DescriptionText }) {
  if (!content.original?.trim()) return null;

  return (
    <Card size="sm" className="max-w-3xl">
      <CardContent>
        <TranslatableDescription content={content} className="whitespace-pre-line break-words text-base text-muted-foreground" />
      </CardContent>
    </Card>
  );
}
