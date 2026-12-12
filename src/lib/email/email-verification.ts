import "server-only";

import { Resend } from "resend";

import { createBrandedEmailHtml } from "@/lib/email/branded-template";

type SendEmailVerificationMessageOptions = {
  email: string;
  name: string;
  verificationUrl: string;
};

const confirmationMessage = "Confirmă această adresă de email.";
const verificationNotice = "Linkul expiră într-o oră. Ignoră mesajul dacă nu ai cerut verificarea.";

function createVerificationEmailText({
  name,
  verificationUrl,
}: Omit<SendEmailVerificationMessageOptions, "email">) {
  return [
    `Salut, ${name}! ${confirmationMessage}`,
    verificationUrl,
    "",
    verificationNotice,
  ].join("\n");
}

function createVerificationEmailHtml({
  name,
  verificationUrl,
}: Omit<SendEmailVerificationMessageOptions, "email">) {
  return createBrandedEmailHtml({
    title: "Verifică adresa de email",
    message: `Salut, ${name}! ${confirmationMessage}`,
    actionLabel: "Confirmă adresa",
    actionUrl: verificationUrl,
    notice: verificationNotice,
  });
}

export async function sendEmailVerificationMessage({
  email,
  name,
  verificationUrl,
}: SendEmailVerificationMessageOptions) {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const from = process.env.EMAIL_FROM?.trim();

  if (!apiKey || !from) {
    throw new Error("EMAIL_DELIVERY_NOT_CONFIGURED");
  }

  const resend = new Resend(apiKey);
  const { error } = await resend.emails.send({
    from,
    to: email,
    subject: "Verifică adresa de email pentru Universident",
    html: createVerificationEmailHtml({
      name,
      verificationUrl,
    }),
    text: createVerificationEmailText({
      name,
      verificationUrl,
    }),
  });

  if (error) {
    throw new Error("EMAIL_DELIVERY_FAILED");
  }
}
