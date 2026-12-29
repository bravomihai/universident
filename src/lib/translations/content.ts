import "server-only";

import { createHash, randomUUID } from "node:crypto";
import { Prisma } from "@/generated/prisma/client";
import type { Language } from "@/lib/language/language";
import { prisma } from "@/lib/prisma";
import { parseTranslation, requestTranslation, translatedText, type TranslationResult } from "./provider";

type SourceKey = "studentProfileId" | "patientProfileId" | "studentTreatmentId" | "reviewId";
export type TranslationSource = { field: SourceKey; id: string; original: string | null };
export type LocalizedText = { original: string | null; text: string | null; lang: Language | undefined; originalLanguage?: Language; translation: string | null; pending: boolean };
const leaseMs = 30_000;

export function contentSourceHash(original: string) {
  return createHash("sha256").update(original).digest("hex");
}

export async function loadContentTranslations(
  sources: readonly TranslationSource[],
  language: Language,
) {
  const records = sources.flatMap(({ field, id, original }) => {
    if (!original?.trim()) return [];
    const sourceHash = contentSourceHash(original);
    return [{ id: `${field}:${id}:${sourceHash}`, sourceHash, [field]: id }];
  });
  const rows = records.length ? await prisma.contentTranslation.findMany({
    where: { id: { in: records.map(({ id }) => id) } },
    select: { id: true, result: true, dueAt: true },
  }) : [];
  const byId = new Map(rows.map((row) => [row.id, row]));
  const missing = records.filter(({ id }) => !byId.has(id));
  if (missing.length && process.env.OPENAI_API_KEY?.trim()) {
    try {
      await prisma.contentTranslation.createMany({ data: missing, skipDuplicates: true });
    } catch (error) {
      // The parent can be deleted after the authorized page has loaded.
      if (!(error instanceof Prisma.PrismaClientKnownRequestError) || error.code !== "P2003") throw error;
    }
  }
  return sources.map(({ field, id, original }): LocalizedText => {
    if (!original?.trim()) return { original, text: original, lang: undefined, translation: null, pending: false };
    const row = byId.get(`${field}:${id}:${contentSourceHash(original)}`);
    const result = parseTranslation(row?.result, [language]);
    const translation = translatedText(result, language, original);
    const lang = result?.sourceLanguage === "und" ? undefined : result?.sourceLanguage;
    return {
      original,
      text: translation ?? original,
      lang: translation ? language : lang,
      originalLanguage: lang,
      translation,
      pending: !!process.env.OPENAI_API_KEY?.trim() && !result && (!row || row.dueAt.getTime() < Date.now() + 60_000),
    };
  });
}

// Keep one lease per message version and requested language. Only the chat route
// calls this path, after establishing the viewer's access to the original.
export async function getChatTranslation(
  message: { id: string; text: string },
  language: Language,
  beforeProvider: () => Promise<void>,
) {
  const sourceHash = contentSourceHash(message.text);
  const id = `chat-v2:chatMessageId:${message.id}:${sourceHash}:${language}`;
  const cached = await prisma.contentTranslation.findUnique({ where: { id }, select: { result: true } });
  const cachedResult = parseTranslation(cached?.result, [language]);
  if (cachedResult) return translatedText(cachedResult, language, message.text);

  if (!cached) {
    await prisma.$executeRaw`
      INSERT INTO "content_translation" ("id", "sourceHash", "chatMessageId", "targetLanguage")
      SELECT ${id}, ${sourceHash}, "id", ${language}
      FROM "chat_message" WHERE "id" = ${message.id} AND "text" = ${message.text}
      ON CONFLICT ("id") DO NOTHING
    `;
  }

  const leaseToken = randomUUID();
  const now = new Date();
  const lease = await prisma.contentTranslation.updateMany({
    where: {
      id,
      chatMessage: { text: message.text },
      result: { equals: Prisma.DbNull },
      OR: [{ leaseUntil: null }, { leaseUntil: { lte: now } }],
    },
    data: { leaseToken, leaseUntil: new Date(now.getTime() + leaseMs) },
  });
  if (!lease.count) {
    const updated = await prisma.contentTranslation.findUnique({ where: { id }, select: { result: true } });
    const result = parseTranslation(updated?.result, [language]);
    if (result) return translatedText(result, language, message.text);
    throw new Error("TRANSLATION_IN_PROGRESS");
  }

  try {
    await beforeProvider();
    const result = await requestTranslation(message.text, [language]);
    const completed = await completeTranslation(id, leaseToken, result);
    if (!completed.count) throw new Error("TRANSLATION_UNAVAILABLE");
    return translatedText(result, language, message.text);
  } catch (error) {
    await prisma.contentTranslation.updateMany({ where: { id, leaseToken }, data: { leaseToken: null, leaseUntil: null } });
    throw error;
  }
}

export async function completeTranslation(id: string, leaseToken: string, result: TranslationResult) {
  return prisma.contentTranslation.updateMany({
    where: { id, leaseToken },
    data: { result, leaseToken: null, leaseUntil: null },
  });
}
