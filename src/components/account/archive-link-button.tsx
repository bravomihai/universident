import { Archive } from "lucide-react";

import Link from "@/components/navigation/app-link";
import { Button } from "@/components/ui/button";
import { NavigationChevron } from "@/components/ui/navigation-chevron";

export function ArchiveLinkButton({ href, label }: { href: string; label: string }) {
  return (
    <div className="flex justify-center">
      <Button asChild variant="outline">
        <Link href={href} prefetch={false}>
          <Archive aria-hidden="true" />
          {label}
          <NavigationChevron className="text-muted-foreground" />
        </Link>
      </Button>
    </div>
  );
}
