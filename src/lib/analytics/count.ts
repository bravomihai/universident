import "server-only";
import { headers } from "next/headers";
import { after } from "next/server";
import { prisma } from "@/lib/prisma";
import { isPageRequest } from "./page-request";

export async function countPageRequest(metric: "home" | "directory" | "patientForm") {
  if (!isPageRequest(await headers())) return;
  const time = new Date();
  after(async () => {
    try {
      await prisma.$executeRaw`
        INSERT INTO "daily_count" ("day", "metric", "count")
        VALUES ((${time}::timestamptz AT TIME ZONE 'Europe/Bucharest')::date, ${metric}, 1)
        ON CONFLICT ("day", "metric") DO UPDATE SET "count" = "daily_count"."count" + 1
      `;
    } catch {
      console.warn("Daily page count unavailable.");
    }
  });
}
