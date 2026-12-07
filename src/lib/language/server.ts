import "server-only";

import { cookies } from "next/headers";
import { cache } from "react";

import { isLanguage, languageCookie, translator } from "./language";
import { uiMessages } from "./ui-messages";

export const getLanguage = cache(async () => {
  const value = (await cookies()).get(languageCookie)?.value;
  return isLanguage(value) ? value : "ro";
});

export async function getTranslations() {
  return translator(await getLanguage());
}

export const getUiMessages = cache(async () => uiMessages(await getLanguage()));
