"use client";

import { useSyncExternalStore } from "react";
import { isLanguage, languageCookie } from "@/lib/language/language";
import { uiMessages } from "@/lib/language/ui-messages";
import Link from "@/components/navigation/app-link";
import "./global-error.css";

type GlobalErrorProps = {
  reset: () => void;
};

function readLanguage() {
  const documentLanguage = document.documentElement.lang;
  try {
    const savedLanguage = localStorage.getItem(languageCookie) ?? undefined;
    if (isLanguage(savedLanguage)) return savedLanguage;
  } catch {
    // The document may still expose the active locale.
  }
  return isLanguage(documentLanguage) ? documentLanguage : "ro";
}

const subscribe = () => () => {};
const serverLanguage = () => "ro" as const;

export default function GlobalError({ reset }: GlobalErrorProps) {
  const language = useSyncExternalStore(subscribe, readLanguage, serverLanguage);
  const ui = uiMessages(language);
  return (
    <html lang={language} className="global-error-page">
      <body>
        <main id="main-content">
          <section>
            <p className="global-error-brand">Universident</p>
            <h1>{ui("A apărut o problemă neașteptată")}</h1>
            <p className="global-error-description">
              {ui("Încearcă să reîncarci pagina. Dacă problema persistă, revino puțin mai târziu.")}
            </p>
            <div className="global-error-actions">
              <button type="button" onClick={reset}>{ui("Încearcă din nou")}</button>
              <Link href="/">{ui("< Înapoi acasă")}</Link>
            </div>
          </section>
        </main>
      </body>
    </html>
  );
}
