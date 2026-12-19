import type { Metadata } from "next";
import { IBM_Plex_Sans } from "next/font/google";
import { SITE_DESCRIPTION, SITE_NAME, SITE_ORIGIN, SITE_TITLE } from "@/lib/site-seo";
import "./site.css";

const ibmPlexSans = IBM_Plex_Sans({
  variable: "--font-ibm-plex-sans",
  weight: ["400", "500", "600"],
  subsets: ["latin", "vietnamese"],
  display: "swap",
});

const siteUrl = new URL(SITE_ORIGIN);

export const metadata: Metadata = {
  metadataBase: siteUrl,
  applicationName: SITE_NAME,
  title: { default: SITE_TITLE, template: "%s | Phú Mỹ TSC" },
  description: SITE_DESCRIPTION,
  alternates: { canonical: SITE_ORIGIN },
  openGraph: {
    type: "website",
    locale: "vi_VN",
    siteName: SITE_NAME,
    url: siteUrl.toString(),
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
  },
  twitter: {
    card: "summary_large_image",
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
  },
  robots: { index: true, follow: true },
  icons: {
    icon: "/logo-phumy-tsc.png",
    shortcut: "/logo-phumy-tsc.png",
    apple: "/logo-phumy-tsc.png",
  },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const organizationJsonLd = {
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": `${SITE_ORIGIN}/#organization`,
    name: "Công ty CP Xây dựng DV-TM Phú Mỹ",
    alternateName: SITE_NAME,
    url: SITE_ORIGIN,
    logo: `${SITE_ORIGIN}/logo-phumy-tsc.png`,
    email: "info@phumytsc.vn",
    telephone: "+84-254-3622255",
    address: {
      "@type": "PostalAddress",
      streetAddress: "Số 740/1 đường Bình Giã, Phường Rạch Dừa",
      addressLocality: "TP. Hồ Chí Minh",
      addressCountry: "VN",
    },
    contactPoint: {
      "@type": "ContactPoint",
      contactType: "customer service",
      email: "info@phumytsc.vn",
      telephone: "+84-254-3622255",
      availableLanguage: "Vietnamese",
    },
  };

  return <html lang="vi" className={ibmPlexSans.variable}><body>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationJsonLd).replace(/</g, "\\u003c") }} />
    {children}
  </body></html>;
}
