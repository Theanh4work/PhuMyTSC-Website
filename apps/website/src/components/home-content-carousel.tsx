"use client";

import Link from "next/link";
import { CmsImage } from "@/components/cms-image";
import { contentString, type SiteContent } from "@/lib/types";

export function HomeContentCarousel({ items, type }: { items: SiteContent[]; type: "equipment" | "certificate" }) {
  const isEquipment = type === "equipment";
  const cards = items.filter((item) => contentString(item, "coverImageUrl"));
  if (!cards.length) return null;
  const href = isEquipment ? (item: SiteContent) => `/nang-luc-thiet-bi/${item.slug}` : () => "/chung-chi-phap-ly";

  return <div className={`home-carousel ${isEquipment ? "equipment-carousel" : "certificate-carousel"}`} aria-label={isEquipment ? "Thiết bị tiêu biểu" : "Chứng chỉ tiêu biểu"}>
    <div className="home-carousel-track">
      {[0, 1].map((copy) => <div className="home-carousel-group" key={copy} aria-hidden={copy === 1}>
        {cards.map((item) => <article className="home-carousel-card" key={`${copy}-${item.id}`}>
          <Link className="home-carousel-image" href={href(item)} tabIndex={copy === 1 ? -1 : undefined}>
            <CmsImage source={contentString(item, "coverImageUrl")} alt={contentString(item, "coverImageAlt") || item.title} sizes="300px" />
          </Link>
          <div className="home-carousel-copy">
            <span>{contentString(item, "category") || (isEquipment ? "Thiết bị" : "Hồ sơ năng lực")}</span>
            <h3><Link href={href(item)} tabIndex={copy === 1 ? -1 : undefined}>{item.title}</Link></h3>
            <p>{item.summary}</p>
          </div>
        </article>)}
      </div>)}
    </div>
  </div>;
}
