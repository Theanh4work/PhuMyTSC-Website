import type { Metadata } from "next";
import { IBM_Plex_Sans } from "next/font/google";
import "./site.css";

const ibmPlexSans = IBM_Plex_Sans({
  variable: "--font-ibm-plex-sans",
  weight: ["400", "500", "600"],
  subsets: ["latin", "vietnamese"],
  display: "swap",
});

const siteTitle = "Phú Mỹ TSC | Khảo sát · Thí nghiệm · Tư vấn kỹ thuật";
const siteDescription = "Khảo sát xây dựng, thí nghiệm chuyên ngành và tư vấn kỹ thuật công trình.";
const siteUrl = new URL(process.env.NEXT_PUBLIC_SITE_URL || "https://www.phumytsc.vn/");

export const metadata: Metadata = {
  metadataBase: siteUrl,
  applicationName: "Phú Mỹ TSC",
  title: { default: siteTitle, template: "%s | Phú Mỹ TSC" },
  description: siteDescription,
  openGraph: {
    type: "website",
    locale: "vi_VN",
    siteName: "Phú Mỹ TSC",
    url: siteUrl.toString(),
    title: siteTitle,
    description: siteDescription,
  },
  twitter: {
    card: "summary_large_image",
    title: siteTitle,
    description: siteDescription,
  },
  robots: { index: true, follow: true },
  icons: {
    icon: "/logo-phumy-tsc.png",
    shortcut: "/logo-phumy-tsc.png",
    apple: "/logo-phumy-tsc.png",
  },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="vi" className={ibmPlexSans.variable}><body>{children}</body></html>;
}
