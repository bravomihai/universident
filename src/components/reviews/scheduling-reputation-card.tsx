import { getUiMessages } from "@/lib/language/server";
import { CancellationReputationLabel } from "@/components/reviews/cancellation-reputation-label";
import { Card, CardContent } from "@/components/ui/card";

export async function SchedulingReputationCard({
  count,
  description,
  value,
}: {
  count: number;
  description: string;
  value: string;
}) {
  const ui = await getUiMessages();
  return (
    <Card size="sm" className="py-3">
      <CardContent className="heading-actions flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4">
        <div className="min-w-0">
          <p className="font-medium">{ui("Reputație de programare")}</p>
          <p className="text-xs text-muted-foreground">{description}</p>
        </div>
        <CancellationReputationLabel count={count} value={value} />
      </CardContent>
    </Card>
  );
}
