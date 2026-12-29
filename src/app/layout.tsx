import { headers } from "next/headers";
import type { Metadata } from "next";
import { Figtree, Geist_Mono } from "next/font/google";

import { socialMetadata } from "@/lib/seo/metadata";
import { NavigationProvider } from "@/components/navigation/navigation-provider";
import { SiteHeader } from "@/components/layout/site-header";
import { SiteFooter } from "@/components/layout/site-footer";
import { BrandFaviconLinks } from "@/components/layout/brand-favicon-links";

import { ThemeProvider } from "@/components/theme/theme-provider";
import { ThemeFavicon } from "@/components/theme/theme-favicon";
import { ChatNotificationsProvider } from "@/components/chat/chat-notifications-provider";
import { LanguageProvider } from "@/components/layout/language-provider";
import { getLanguage, getUiMessages } from "@/lib/language/server";
import { translator } from "@/lib/language/language";

import "./globals.css";
import "./site-theme.css";
import "./ui-system.css";
import "./chat-layout.css";

const figtree = Figtree({
  variable: "--font-figtree",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export async function generateMetadata(): Promise<Metadata> {
  const ui = await getUiMessages();
  const description = ui("Universident conectează pacienții cu studenți la medicină dentară, pentru tratamente sub supervizare.");
  return {
    applicationName: "Universident",
    appleWebApp: { title: "Universident", capable: false },
    title: {
      default: "Universident",
      template: "%s | Universident",
    },
    description,
    ...socialMetadata(await getLanguage(), "Universident", description),
  };
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const language = await getLanguage();
  const t = translator(language);

  return (
    <html
      lang={language}
      suppressHydrationWarning
      className={`${figtree.variable} ${geistMono.variable} h-full antialiased`}
    >
      <head>
        <BrandFaviconLinks />
      </head>
      <body className="universident-app flex min-h-full flex-col" spellCheck={false}>
        <a className="skip-to-content" href="#main-content">
          {t("Mergi la conținut", "Skip to content", "Aller au contenu")}
        </a>
        <ThemeProvider
          nonce={(await headers()).get("x-nonce") ?? undefined}
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          <LanguageProvider language={language}>
            <NavigationProvider>
              <ThemeFavicon />
              <ChatNotificationsProvider>
                <SiteHeader />
                {children}
                <SiteFooter />
              </ChatNotificationsProvider>
            </NavigationProvider>
          </LanguageProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
