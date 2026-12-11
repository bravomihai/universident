import { processContentTranslations } from "@/lib/translations/worker";
import { isAuthorizedWorker } from "@/lib/worker/authorize";

export const runtime = "nodejs";
export const maxDuration = 30;

export async function POST(request: Request) {
  if (!isAuthorizedWorker(request)) {
    return Response.json({ error: "Acces nepermis." }, { status: 401 });
  }
  const headers = { "Cache-Control": "no-store" };
  try {
    return Response.json(await processContentTranslations(), { headers });
  } catch {
    return Response.json({ error: "Procesarea traducerilor nu este disponibilă." }, { status: 503, headers });
  }
}
