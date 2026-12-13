import { getUiMessages } from "@/lib/language/server";
import { privateRobots } from "@/lib/seo/metadata";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { PublicBookingPanel } from "@/components/public-students/public-booking-panel";
import { getPublicStudentProfile } from "@/lib/public-students/public-student-service";
import { parsePublicBookingLocation } from "@/lib/public-students/public-booking-location";

type Props = {
  params: Promise<{
    studentSlug: string;
    treatmentSlug: string;
    citySlug: string;
  }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export async function generateMetadata(): Promise<Metadata> {
  const ui = await getUiMessages();
  return { robots: privateRobots, title: ui("Calendar") };
}

export default async function StudentBookingPage({ params, searchParams }: Props) {
  const [{ studentSlug, treatmentSlug, citySlug }, query] = await Promise.all([params, searchParams]);
  const locationRouteKey = parsePublicBookingLocation(query.locatie);
  if (locationRouteKey === null) notFound();
  const profile = await getPublicStudentProfile(studentSlug);
  if (!profile) notFound();

  const treatment = profile.treatments.find(
    (item) => item.slug === treatmentSlug,
  );
  if (!treatment) notFound();

  const hasMatchingLocation = treatment.locations.some(
    (item) => item.city.slug === citySlug && (!locationRouteKey || item.routeKey === locationRouteKey),
  );
  if (!hasMatchingLocation) notFound();

  return (
    <main id="main-content" className="app-page flex justify-center px-4 sm:px-6">
      <div className="w-full max-w-6xl">
        <PublicBookingPanel
          key={`${profile.publicSlug}:${treatment.slug}:${citySlug}:${locationRouteKey ?? "all"}`}
          studentSlug={profile.publicSlug}
          university={profile.university}
          treatmentSlug={treatment.slug}
          citySlug={citySlug}
          locationRouteKey={locationRouteKey}
        />
      </div>
    </main>
  );
}
