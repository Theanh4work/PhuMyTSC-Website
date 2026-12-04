import type { Metadata } from "next";
import { getContent } from "@/lib/api";
import { NewsExplorer } from "@/components/news-explorer";

export const metadata: Metadata = { title: "Tin tức & hoạt động" };
export default async function NewsPage() {
  const news = await getContent("NEWS");
  return <><section className="page-hero"><div className="container"><div className="eyebrow">TIN TỨC</div><h1>Tin tức & hoạt động</h1><p>Tìm kiếm và lọc các bài viết, album hoạt động của Phú Mỹ TSC.</p></div></section><section className="section"><NewsExplorer items={news} /></section></>;
}
