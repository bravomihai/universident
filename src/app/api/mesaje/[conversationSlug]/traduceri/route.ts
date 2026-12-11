import { authorizeChat, chatJson, readChatJson } from "@/lib/chat/http";
import { ChatError, chatErrorResponse } from "@/lib/chat/errors";
import { chatAppointment } from "@/lib/chat/service";
import { isLanguage } from "@/lib/language/language";
import { prisma } from "@/lib/prisma";
import { getChatTranslation } from "@/lib/translations/content";
import { UserRateLimiter } from "@/lib/api/user-rate-limit";

const rateLimiter = new UserRateLimiter(30, 60_000);

export async function POST(request: Request, { params }: { params: Promise<{ conversationSlug: string }> }) {
  const auth = await authorizeChat(request, true);
  if (!auth.ok) return auth.response;

  try {
    const body = await readChatJson(request);
    const id = body && typeof body === "object" && "messageId" in body ? body.messageId : null;
    if (typeof id !== "string" || !/^[a-z0-9_-]{10,64}$/i.test(id)) {
      return chatJson({ error: "Mesajul indicat nu este valid." }, 400);
    }
    const language = body && typeof body === "object" && "language" in body ? body.language : null;
    if (typeof language !== "string" || !isLanguage(language)) {
      return chatJson({ error: "Limba de traducere nu este disponibilă." }, 400);
    }
    const appointment = await chatAppointment((await params).conversationSlug, auth.user);
    const message = await prisma.chatMessage.findFirst({
      where: { id, appointmentId: appointment.id },
      select: { id: true, text: true },
    });
    if (!message) return chatJson({ error: "Mesajul nu este disponibil." }, 404);

    const translation = await getChatTranslation(message, language, () => {
      if (!rateLimiter.consume(auth.user.id).allowed) {
        throw new ChatError("TRANSLATION_RATE_LIMIT", "Încearcă traducerea din nou peste un minut.", 429);
      }
    });
    return chatJson({ translation, language });
  } catch (error) {
    if (error instanceof Error && error.message === "TRANSLATION_IN_PROGRESS") {
      return chatJson({ code: "TRANSLATION_IN_PROGRESS" }, 409);
    }
    return chatErrorResponse(error);
  }
}
