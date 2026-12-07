import Link from "@/components/navigation/app-link";
import { privacyNoticePath } from "@/lib/account/policy-confirmations";
import { getTranslations } from "@/lib/language/server";

export async function SiteFooter() {
  const t = await getTranslations();
  return (
    <footer className="site-footer">
      <div className="site-footer-bottom">
        <span>© {new Date().getFullYear()} Universident</span>
        <address className="flex flex-wrap gap-x-4 gap-y-1 not-italic">
          <a href="https://www.instagram.com/universident.ro/" className="underline underline-offset-4">
            Instagram: @universident.ro
          </a>
          <a href="mailto:contact@universident.ro" className="underline underline-offset-4">
            {t("Email: contact@universident.ro", "Email: contact@universident.ro", "E-mail : contact@universident.ro")}
          </a>
        </address>
        <Link href={privacyNoticePath} className="underline underline-offset-4">
          {t("Informare despre datele personale", "Privacy notice", "Notice de confidentialité")}
        </Link>
        <span>{t("Platformă de conectare, nu furnizor de servicii medicale.", "A platform that connects patients and students. It does not provide medical services.", "Une plateforme de mise en relation qui ne fournit pas de soins médicaux.")}</span>
      </div>
    </footer>
  );
}
