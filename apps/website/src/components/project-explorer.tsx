"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { CmsImage } from "@/components/cms-image";
import { ContentPagination, PAGE_SIZE } from "@/components/content-pagination";
import { FilterTabs } from "@/components/filter-tabs";
import { contentNumber, contentString, type SiteContent } from "@/lib/types";

export function ProjectExplorer({ items }: { items: SiteContent[] }) {
  const [query, setQuery] = useState("");
  const [year, setYear] = useState("");
  const [scope, setScope] = useState("Tất cả lĩnh vực");
  const [page, setPage] = useState(1);
  const scopes = useMemo(() => Array.from(new Set(items.flatMap((item) => contentString(item, "workScope").split(/[,;]+/).map((value) => value.trim()).filter(Boolean)))).sort((a, b) => a.localeCompare(b, "vi")), [items]);
  const years = useMemo(() => Array.from(new Set(items.flatMap((item) => [contentNumber(item, "yearStart"), contentNumber(item, "yearEnd")].filter((value): value is number => value !== null)))).sort((a, b) => b - a), [items]);
  const filtered = items.filter((item) => {
    const search = `${item.title} ${item.summary || ""} ${contentString(item, "workScope")} ${contentString(item, "location")}`.toLocaleLowerCase("vi");
    const starts = contentNumber(item, "yearStart");
    const ends = contentNumber(item, "yearEnd");
    const itemScopes = contentString(item, "workScope").split(/[,;]+/).map((value) => value.trim());
    const selectedYear = Number(year);
    const matchesYear = !year || (starts !== null && ends !== null && selectedYear >= starts && selectedYear <= ends);
    return (!query || search.includes(query.toLocaleLowerCase("vi"))) && (scope === "Tất cả lĩnh vực" || itemScopes.includes(scope)) && matchesYear;
  });
  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const visibleItems = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const updateQuery = (value: string) => { setQuery(value); setPage(1); };
  const updateYear = (value: string) => { setYear(value); setPage(1); };
  const updateScope = (value: string) => { setScope(value); setPage(1); };

  return <>
    <div className="container content-filters">
      <label className="content-search">Tìm dự án<input type="search" value={query} onChange={(event) => updateQuery(event.target.value)} placeholder="Tên dự án, hạng mục hoặc địa điểm" /></label>
      <FilterTabs label="Lọc dự án theo lĩnh vực" options={["Tất cả lĩnh vực", ...scopes]} value={scope} onChange={updateScope} />
      <div className="project-year-filter"><label htmlFor="project-year">Năm thực hiện</label><select id="project-year" value={year} onChange={(event) => updateYear(event.target.value)}><option value="">Tất cả năm</option>{years.map((value) => <option key={value}>{value}</option>)}</select></div>
      <p className="filter-result-count">{filtered.length} dự án</p>
    </div>
    <div className="container news-grid">{visibleItems.map((item) => <article className="news-card" key={item.id}><Link className="news-image" href={`/du-an/${item.slug}`}><CmsImage source={contentString(item, "coverImageUrl")} alt={contentString(item, "coverImageAlt") || item.title} sizes="(max-width: 700px) 100vw, 33vw" /></Link><div className="news-copy"><div className="eyebrow">{[contentNumber(item, "yearStart"), contentNumber(item, "yearEnd")].filter((value) => value !== null).join("–")}</div><h2><Link href={`/du-an/${item.slug}`}>{item.title}</Link></h2>{item.summary && <p>{item.summary}</p>}<Link className="text-link" href={`/du-an/${item.slug}`}>CHI TIẾT ↗</Link></div></article>)}{filtered.length === 0 && <p className="empty-state">{items.length === 0 ? "Chưa có dự án được xác minh và xuất bản." : "Không tìm thấy dự án phù hợp."}</p>}</div>
    <div className="container"><ContentPagination page={page} pageCount={pageCount} totalItems={filtered.length} onPageChange={setPage} /></div>
  </>;
}
