"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { CmsImage } from "@/components/cms-image";
import { ContentPagination, PAGE_SIZE } from "@/components/content-pagination";
import { FilterTabs } from "@/components/filter-tabs";
import { contentString, type SiteContent } from "@/lib/types";

export function CatalogExplorer({ items, hrefPrefix, noun, searchPlaceholder, filterLabel }: {
  items: SiteContent[];
  hrefPrefix: string;
  noun: string;
  searchPlaceholder: string;
  filterLabel: string;
}) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("Tất cả");
  const [page, setPage] = useState(1);
  const categories = useMemo(() => Array.from(new Set(items.map((item) => contentString(item, "category") || "Khác"))).sort((a, b) => a.localeCompare(b, "vi")), [items]);
  const filtered = items.filter((item) => {
    const itemCategory = contentString(item, "category") || "Khác";
    const searchable = `${item.title} ${item.summary || ""} ${itemCategory}`.toLocaleLowerCase("vi");
    return (!query || searchable.includes(query.toLocaleLowerCase("vi"))) && (category === "Tất cả" || itemCategory === category);
  });
  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const visibleItems = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const updateQuery = (value: string) => { setQuery(value); setPage(1); };
  const updateCategory = (value: string) => { setCategory(value); setPage(1); };

  return <>
    <div className="container content-filters">
      <label className="content-search">Tìm {noun}<input type="search" value={query} onChange={(event) => updateQuery(event.target.value)} placeholder={searchPlaceholder} /></label>
      <FilterTabs label={filterLabel} options={["Tất cả", ...categories]} value={category} onChange={updateCategory} />
      <p className="filter-result-count">{filtered.length} {noun}</p>
    </div>
    <div className="container service-grid">{visibleItems.map((item) => <article className="service-card" key={item.id}>
      <Link className="catalog-card-image" href={`${hrefPrefix}/${item.slug}`}><CmsImage source={contentString(item, "coverImageUrl")} alt={contentString(item, "coverImageAlt") || item.title} sizes="(max-width: 700px) 100vw, 33vw" /></Link>
      <div className="catalog-card-category">{contentString(item, "category") || "Khác"}</div>
      <h2><Link href={`${hrefPrefix}/${item.slug}`}>{item.title}</Link></h2>
      {item.summary && <p>{item.summary}</p>}
      <Link className="text-link" href={`${hrefPrefix}/${item.slug}`}>XEM CHI TIẾT ↗</Link>
    </article>)}{filtered.length === 0 && <p className="empty-state">{items.length === 0 ? `Chưa có ${noun} được xác minh và xuất bản.` : `Không tìm thấy ${noun} phù hợp.`}</p>}</div>
    <div className="container"><ContentPagination page={page} pageCount={pageCount} totalItems={filtered.length} onPageChange={setPage} /></div>
  </>;
}
