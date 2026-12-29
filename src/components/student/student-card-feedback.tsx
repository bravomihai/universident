import { useUiFeedback } from "@/components/layout/language-provider";
import { FormNotice } from "@/components/ui/form-notice";

export type StudentCardFeedback = {
  type: "success" | "error";
  message: string;
};

type StudentCardFeedbackMessageProps = {
  feedback: StudentCardFeedback | null;
};

export function StudentCardFeedbackMessage({
  feedback,
}: StudentCardFeedbackMessageProps) {
  const localizeFeedback = useUiFeedback();
  return (
    <div className="min-h-10">
      {feedback?.type === "error" ? (
        <FormNotice>{localizeFeedback(feedback.message)}</FormNotice>
      ) : feedback ? (
        <p role="status" aria-live="polite" className="rounded-xl border bg-muted/30 px-3 py-2 text-sm text-foreground">
          {localizeFeedback(feedback.message)}
        </p>
      ) : null}
    </div>
  );
}
