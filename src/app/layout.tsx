import type { Metadata, Viewport } from "next";
import { Montserrat } from "next/font/google";
import Script from "next/script";
import { BranchPreferenceProvider } from "@/components/branch/BranchPreference";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import TrustStats from "@/components/layout/TrustStats";
import FloatingWhatsApp from "@/components/layout/FloatingWhatsApp";
import { pageSeo, siteOrigin } from "@/lib/seo";
import "./globals.css";
import AnalyticsConsent from "@/components/telemetry/AnalyticsConsent";

const montserrat = Montserrat({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
  display: "swap",
  variable: "--font-montserrat",
});

export const metadata: Metadata = {
  metadataBase: new URL(siteOrigin),
  ...pageSeo("/"),
  other: {
    "agent:endpoint": `${siteOrigin}/.well-known/search?q={query}`,
    "agent:instructions": "Search the public clinic website by general keywords for treatments, location and appointment information. Results are Markdown and include source links. Do not send personal or medical details.",
    "agent:method": "GET",
    "agent:documentation": `${siteOrigin}/.well-known/search/docs`,
  },
};

export const viewport: Viewport = {
  themeColor: "#2e2d2b",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={montserrat.variable}>
      <body>
        <a href="#main" className="visually-hidden">
          Skip to content
        </a>
        <BranchPreferenceProvider>
        <Header />
        <main id="main">{children}</main>
        <TrustStats />
        <Footer />
        <FloatingWhatsApp />
        <AnalyticsConsent />
        <Script src="/agent-search.js" strategy="afterInteractive" />
        </BranchPreferenceProvider>
      </body>
    </html>
  );
}
