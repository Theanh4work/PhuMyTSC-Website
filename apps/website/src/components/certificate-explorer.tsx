"use client";

import { useMemo, useState } from "react";
import { CertificateCard } from "@/components/certificate-card";
import { ContentPagination, PAGE_SIZE } from "@/components/content-pagination";
import { FilterTabs } from "@/components/filter-tabs";
import { contentString, type SiteContent } from "@/lib/types";

const prioritySlugs = [
  "giay-chung-nhan-dang-ky-doanh-nghiep",
  "dang-ky-doanh-nghiep",
  "nang-luc-hoat-dong-xay-dung",
  "cong-bo-nang-luc-hoat-dong-thi-nghiem-chuyen-nganh-xay-dung",
  "giay-phep-do-dac-ban-do",
  "chung-nhan-thi-nghiem-chuyen-nganh",
  "quyet-dinh-iso-17025-ban-chi-dao",
  "quyet-dinh-ap-dung-tcvn-iso-17025",
  "quyet-dinh-thanh-lap-phong-thi-nghiem",
  "quyet-dinh-bo-nhiem-truong-phong-thi-nghiem",
  "giay-chung-nhan-dang-ky-hoat-dong-chi-nhanh-mien-bac",
];

export function CertificateExplorer({ items }: { items: SiteContent[] }) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("Tất cả");
  const [page, setPage] = useState(1);
  const orderedItems = useMemo(() => [...items].sort((left, right) => {
    const leftPriority = prioritySlugs.indexOf(left.slug);
    const rightPriority = prioritySlugs.indexOf(right.slug);
    return (leftPriority < 0 ? prioritySlugs.length : leftPriority) - (rightPriority < 0 ? prioritySlugs.length : rightPriority);
  }), [items]);
  const categories = useMemo(() => Array.from(new Set(orderedItems.map((item) => contentString(item, "category") || "Hồ sơ khác"))).sort((a, b) => a.localeCompare(b, "vi")), [orderedItems]);
  const filtered = orderedItems.filter((item) => {
    const itemCategory = contentString(item, "category") || "Hồ sơ khác";
    const searchable = `${item.title} ${item.summary || ""} ${itemCategory} ${contentString(item, "certificateNumber")} ${contentString(item, "issuingAuthority")}`.toLocaleLowerCase("vi");
    return (!query || searchable.includes(query.toLocaleLowerCase("vi"))) && (category === "Tất cả" || itemCategory === category);
  });
  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const visibleItems = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const updateQuery = (value: string) => { setQuery(value); setPage(1); };
  const updateCategory = (value: string) => { setCategory(value); setPage(1); };

  return <>
    <div className="container content-filters">
      <label className="content-search">Tìm hồ sơ<input type="search" value={query} onChange={(event) => updateQuery(event.target.value)} placeholder="Tên hồ sơ, số hiệu hoặc cơ quan cấp" /></label>
      <FilterTabs label="Lọc hồ sơ theo nhóm" options={["Tất cả", ...categories]} value={category} onChange={updateCategory} />
      <p className="filter-result-count">{filtered.length} hồ sơ</p>
    </div>
    <div className="container certificate-grid">{visibleItems.map((item) => <CertificateCard item={item} key={item.id} />)}{filtered.length === 0 && <p className="empty-state">{items.length === 0 ? "Chưa có hồ sơ được xác minh và phê duyệt để công bố." : "Không tìm thấy hồ sơ phù hợp."}</p>}</div>
    <div className="container"><ContentPagination page={page} pageCount={pageCount} totalItems={filtered.length} onPageChange={setPage} /></div>
  </>;
}
