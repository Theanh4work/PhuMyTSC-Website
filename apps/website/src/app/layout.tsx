import type { Metadata } from "next";
import "./site.css";

export const metadata: Metadata = {
  title: { default: "Phú Mỹ TSC | Engineering & Services", template: "%s | Phú Mỹ TSC" },
  description: "Khảo sát xây dựng, thí nghiệm chuyên ngành và tư vấn kỹ thuật công trình.",
  icons: {
    icon: "/logo-phumy-tsc.png",
    shortcut: "/logo-phumy-tsc.png",
    apple: "/logo-phumy-tsc.png",
  },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="vi"><body>{children}</body></html>;
}
