import assert from "node:assert/strict";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

import { ChangeEmailForm } from "@/components/account/change-email-form";
import { PasswordBreachWarning } from "@/components/auth/password-breach-warning";
import { LanguageProvider } from "@/components/layout/language-provider";
import { uiMessages } from "@/lib/language/ui-messages";

for (const language of ["ro", "en", "fr"] as const) {
  const ui = uiMessages(language);

  test(`email errors appear once between the last input and submit button (${language})`, () => {
    const children = createElement(ChangeEmailForm, { currentEmail: "demo@example.invalid", invalidLink: true });
    const props = { language, children };
    const markup = renderToStaticMarkup(createElement(LanguageProvider, props));
    const message = ui("Linkul de verificare nu este valid sau a expirat.");
    assert.equal(markup.split(message).length, 2);
    assert.ok(markup.lastIndexOf("<input") < markup.indexOf(message));
    assert.match(markup, /<p [^>]*role="alert"[^>]*bg-red-[^>]*>[^<]+<\/p><button [^>]*type="submit"/);
  });

  test(`breach advice is a localized, icon-free, nonblocking warning (${language})`, () => {
    const children = createElement(PasswordBreachWarning);
    const props = { language, children };
    const markup = renderToStaticMarkup(createElement(LanguageProvider, props));
    assert.match(markup, /role="status"/);
    assert.match(markup, /bg-amber-/);
    assert.doesNotMatch(markup, /<svg/);
    assert.ok(markup.includes(ui("Această parolă a apărut într-o breșă de date. Îți recomandăm să o schimbi.")));
  });
}
