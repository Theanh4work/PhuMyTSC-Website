"use client";

import { useMemo, useState } from "react";
import { NewsCard } from "@/components/news-card";
import { ContentPagination, PAGE_SIZE } from "@/components/content-pagination";
import { FilterTabs } from "@/components/filter-tabs";
import { contentString, type SiteContent } from "@/lib/types";

function topicOf(item: SiteContent) {
  const text = `${item.title} ${item.summary || ""}`.toLocaleLowerCase("vi");
  if (/thí nghiệm|phòng thí nghiệm|vật liệu/.test(text)) return "Thí nghiệm";
  if (/thủy|hải văn|đo sâu|sông|biển/.test(text)) return "Thủy hải văn";
  if (/địa hình|uav|đo đạc/.test(text)) return "Địa hình & UAV";
  if (/địa chất|công trình|khảo sát/.test(text)) return "Khảo sát";
  return contentString(item, "category") || "Khác";
}

export function NewsExplorer({ items }: { items: SiteContent[] }) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("Tất cả");
  const [page, setPage] = useState(1);
  const categories = useMemo(() => Array.from(new Set(items.map(topicOf))).sort((a, b) => a.localeCompare(b, "vi")), [items]);
  const filtered = items.filter((item) => {
    const searchable = `${item.title} ${item.summary || ""} ${contentString(item, "category")}`.toLocaleLowerCase("vi");
    return (!query || searchable.includes(query.toLocaleLowerCase("vi"))) && (category === "Tất cả" || topicOf(item) === category);
  });
  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const visibleItems = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const updateQuery = (value: string) => { setQuery(value); setPage(1); };
  const updateCategory = (value: string) => { setCategory(value); setPage(1); };

  return <>
    <div className="container content-filters">
      <label className="content-search">Tìm tin tức<input type="search" value={query} onChange={(event) => updateQuery(event.target.value)} placeholder="Nhập tiêu đề hoặc từ khóa" /></label>
      <FilterTabs label="Lọc tin theo chủ đề" options={["Tất cả", ...categories]} value={category} onChange={updateCategory} />
      <p className="filter-result-count">{filtered.length} bài viết</p>
    </div>
    <div className="container news-grid">{visibleItems.map((item) => <NewsCard key={item.id} item={item} />)}{filtered.length === 0 && <p className="empty-state">{items.length === 0 ? "Chưa có bài viết được xác minh và xuất bản." : "Không tìm thấy bài viết phù hợp."}</p>}</div>
    <div className="container"><ContentPagination page={page} pageCount={pageCount} totalItems={filtered.length} onPageChange={setPage} /></div>
  </>;
}
