"use client";

import { usePathname } from "next/navigation";
import { useLayoutEffect, useRef, type ReactNode } from "react";
import Link from "@/components/navigation/app-link";
import { chatRulesPath } from "@/lib/account/policy-confirmations";

export function ResponsiveFooter({ children, year, rulesLabel }: {
  children: ReactNode;
  year: number;
  rulesLabel: string;
}) {
  const pathname = usePathname();
  const isChat = pathname === "/cont/mesaje"
    || (pathname.startsWith("/cont/mesaje/") && pathname !== chatRulesPath);
  const footer = useRef<HTMLElement>(null);
  const details = useRef<HTMLDivElement>(null);
  const compact = useRef<HTMLDivElement>(null);
  const copyright = useRef<HTMLSpanElement>(null);
  const compactLink = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    if (!isChat) return;

    const frame = footer.current;
    const fullRow = details.current;
    const shortRow = compact.current;
    const copyrightText = copyright.current;
    const shortLink = compactLink.current;
    if (!frame || !fullRow || !shortRow || !copyrightText || !shortLink) return;

    const updateLayout = () => {
      const styles = getComputedStyle(fullRow);
      const fullTextHeight = fullRow.getBoundingClientRect().height
        - Number.parseFloat(styles.paddingTop) - Number.parseFloat(styles.paddingBottom);
      const twoRowsHeight = 2 * Number.parseFloat(styles.lineHeight) + Number.parseFloat(styles.rowGap);
      const useCompact = fullTextHeight > twoRowsHeight + 1;
      frame.toggleAttribute("data-compact", useCompact);
      if (useCompact) {
        const gap = Number.parseFloat(getComputedStyle(shortRow).columnGap);
        const requiredWidth = copyrightText.getBoundingClientRect().width + gap + shortLink.getBoundingClientRect().width;
        shortRow.toggleAttribute("data-link-only", requiredWidth > shortRow.getBoundingClientRect().width);
      }
    };

    updateLayout();
    const observer = new ResizeObserver(updateLayout);
    observer.observe(fullRow);
    observer.observe(shortRow);
    observer.observe(copyrightText);
    observer.observe(shortLink);
    return () => {
      observer.disconnect();
      frame.removeAttribute("data-compact");
    };
  }, [isChat, rulesLabel]);

  return (
    <footer ref={footer} className="site-footer">
      <div ref={details} className="site-footer-bottom">
        <span>© {year} Universident</span>
        {children}
        {isChat ? <Link href={chatRulesPath} className="underline underline-offset-4">{rulesLabel}</Link> : null}
      </div>
      {isChat ? (
        <div className="site-footer-short px-4 py-1.5 text-xs text-muted-foreground sm:px-6">
          <div ref={compact} className="site-footer-short-row relative mx-auto flex max-w-6xl items-center justify-between gap-2 whitespace-nowrap">
            <span ref={copyright} className="site-footer-short-copyright shrink-0">© {year} Universident</span>
            <span ref={compactLink} className="shrink-0">
              <Link href={chatRulesPath} className="underline underline-offset-2">
                {rulesLabel}
              </Link>
            </span>
          </div>
        </div>
      ) : null}
    </footer>
  );
}
