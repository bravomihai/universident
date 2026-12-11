"use client";

import { useEffect } from "react";
import { useRouter } from "@/components/navigation/use-app-router";

export function TranslationRefresh() {
  const router = useRouter();
  useEffect(() => {
    let count = 0;
    const timer = window.setInterval(() => {
      if (document.visibilityState !== "visible") return;
      router.refresh();
      if (++count === 5) window.clearInterval(timer);
    }, 7_000);
    return () => window.clearInterval(timer);
  }, [router]);
  return null;
}
