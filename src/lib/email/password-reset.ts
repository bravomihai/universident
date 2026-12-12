import "server-only";

import { Resend } from "resend";
import { createBrandedEmailHtml } from "@/lib/email/branded-template";

type SendPasswordResetMessageOptions = {
  email: string;
  name: string;
  resetUrl: string;
};

const resetNotice = "Linkul expiră într-o oră. Ignoră mesajul dacă nu ai cerut resetarea.";

function createPasswordResetEmailText({
  name,
  resetUrl,
}: Omit<SendPasswordResetMessageOptions, "email">) {
  return [
    `Salut, ${name}! Resetează-ți parola.`,
    `Resetează parola: ${resetUrl}`,
    "",
    resetNotice,
  ].join("\n");
}

function createPasswordResetEmailHtml({
  name,
  resetUrl,
}: Omit<SendPasswordResetMessageOptions, "email">) {
  return createBrandedEmailHtml({
    title: "Resetează parola",
    message: `Salut, ${name}! Resetează-ți parola.`,
    actionLabel: "Resetează parola",
    actionUrl: resetUrl,
    notice: resetNotice,
  });
}

export async function sendPasswordResetMessage({
  email,
  name,
  resetUrl,
}: SendPasswordResetMessageOptions) {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const from = process.env.EMAIL_FROM?.trim();

  if (!apiKey || !from) {
    throw new Error("EMAIL_DELIVERY_NOT_CONFIGURED");
  }

  const resend = new Resend(apiKey);
  const { error } = await resend.emails.send({
    from,
    to: email,
    subject: "Resetare parolă pentru Universident",
    html: createPasswordResetEmailHtml({
      name,
      resetUrl,
    }),
    text: createPasswordResetEmailText({
      name,
      resetUrl,
    }),
  });

  if (error) {
    throw new Error("EMAIL_DELIVERY_FAILED");
  }
}
