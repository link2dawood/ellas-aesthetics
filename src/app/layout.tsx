import type { Metadata, Viewport } from "next";
import { Montserrat } from "next/font/google";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import FloatingWhatsApp from "@/components/layout/FloatingWhatsApp";
import { site } from "@/data/site";
import { siteOrigin } from "@/lib/seo";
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
  title: {
    default: `${site.name} — Advanced Aesthetic & Skin Care`,
    template: `%s — ${site.name}`,
  },
  description:
    "Laser, PRP, facials and skin care at three clinics in Multan, Karachi and Bahawalpur. Open 11 AM – 10 PM.",
  openGraph: {
    title: `${site.name} — Advanced Aesthetic & Skin Care`,
    description:
      "Laser, PRP, facials and skin care at three clinics in Multan, Karachi and Bahawalpur.",
    type: "website",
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
        <Header />
        <main id="main">{children}</main>
        <Footer />
        <FloatingWhatsApp />
        <AnalyticsConsent />
      </body>
    </html>
  );
}
