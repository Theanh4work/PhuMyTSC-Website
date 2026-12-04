import Link from "next/link";
import { CmsImage } from "@/components/cms-image";
import { contentString, type SiteContent } from "@/lib/types";

export function NewsCard({ item }: { item: SiteContent }) {
  const href = `/tin-tuc/${item.slug}`;
  return <article className="news-card">
    <Link className="news-image" href={href}><CmsImage source={contentString(item, "coverImageUrl")} alt={contentString(item, "coverImageAlt") || item.title} sizes="(max-width: 700px) 100vw, 33vw" /></Link>
    <div className="news-copy"><div className="eyebrow">{contentString(item, "category") || "TIN TỨC"}{item.publishedAt ? ` · ${new Date(item.publishedAt).toLocaleDateString("vi-VN")}` : ""}</div><h2><Link href={href}>{item.title}</Link></h2>{item.summary && <p>{item.summary}</p>}<Link className="text-link" href={href}>ĐỌC TIẾP ↗</Link></div>
  </article>;
}
