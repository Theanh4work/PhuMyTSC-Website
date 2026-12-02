import Link from "next/link";
import type { NewsItem } from "@/lib/types";
import { CmsImage } from "@/components/cms-image";

export function NewsCard({ item }: { item: NewsItem }) {
  return <article className="news-card">
    <Link className="news-image" href={`/tin-tuc/${item.id}`}>
      <CmsImage source={item.imageUrl} alt={item.title} sizes="(max-width: 700px) 100vw, 33vw" />
    </Link>
    <div className="news-copy"><div className="eyebrow">{item.category || "TIN TỨC"} {item.publishedAt ? `· ${item.publishedAt}` : ""}</div><h2><Link href={`/tin-tuc/${item.id}`}>{item.title}</Link></h2><p>{item.summary}</p><Link className="text-link" href={`/tin-tuc/${item.id}`}>ĐỌC TIẾP ↗</Link></div>
  </article>;
}
