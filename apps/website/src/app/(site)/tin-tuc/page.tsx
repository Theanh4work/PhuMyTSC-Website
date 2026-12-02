import type { Metadata } from "next";
import { getNews } from "@/lib/api";
import { NewsCard } from "@/components/news-card";

export const metadata: Metadata = { title: "Tin tức" };

export default async function NewsPage() {
  const news = await getNews();
  return <><section className="page-hero"><div className="container"><div className="eyebrow">PHU MY TSC · MEDIA</div><h1>Tin tức & hoạt động</h1><p>Cập nhật từ hệ thống nội dung của Phú Mỹ.</p></div></section><section className="section"><div className="container news-grid">{news.map((item) => <NewsCard key={item.id} item={item} />)}{news.length === 0 && <p className="empty-state">Chưa có bài viết được cấu hình để hiển thị.</p>}</div></section></>;
}
