import { getTranslations } from "@/lib/language/server";

export async function OperatorContact() {
  const t = await getTranslations();
  const name = process.env.OPERATOR_NAME?.trim();
  const taxId = process.env.OPERATOR_TAX_ID?.trim();
  const address = process.env.OPERATOR_ADDRESS?.trim();

  return (
    <span>
      {t("Administrarea platformei", "Platform management", "Gestion de la plateforme")}
      {name && <> · {name}{taxId && ` · ${t("Cod fiscal", "Tax ID", "Identifiant fiscal")} ${taxId}`}{address && ` · ${address}`}</>}
      {" · "}<a href="mailto:contact@universident.ro" className="underline underline-offset-4">contact@universident.ro</a>
    </span>
  );
}
