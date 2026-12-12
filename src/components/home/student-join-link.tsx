import { getTranslations } from "@/lib/language/server";
import Link from "@/components/navigation/app-link";
import { headers } from "next/headers";
import { Button } from "@/components/ui/button";
import { NavigationChevron } from "@/components/ui/navigation-chevron";
import { auth } from "@/lib/auth";
import { studentJoinDestination } from "@/lib/auth/student-signup";

export async function StudentJoinLink() {
  const t = await getTranslations();
  const session = await auth.api.getSession({ headers: await headers() });
  const destination = studentJoinDestination(session?.user.role);
  const label = session?.user.role === "STUDENT"
    ? t(destination.label, "Open your account", "Accéder à votre compte")
    : t(destination.label, "Join as a student", "S’inscrire comme étudiant");

  return (
    <Button asChild size="lg" className="home-primary-action">
      <Link href={destination.href}>
        {label}
        <NavigationChevron />
      </Link>
    </Button>
  );
}
