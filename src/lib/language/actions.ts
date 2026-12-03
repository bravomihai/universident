"use server";

import { cookies } from "next/headers";

import { isLanguage, languageCookie } from "./language";

export async function changeLanguage(language: string) {
  if (!isLanguage(language)) return;

  (await cookies()).set(languageCookie, language, {
    httpOnly: true,
    maxAge: 60 * 60 * 24 * 365,
    path: "/",
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
  });
}
