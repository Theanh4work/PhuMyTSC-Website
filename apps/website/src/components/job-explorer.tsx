"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { ContentPagination, PAGE_SIZE } from "@/components/content-pagination";
import { FilterTabs } from "@/components/filter-tabs";
import { contentString, type SiteContent } from "@/lib/types";

const jobGroups = ["Tất cả", "Văn phòng", "Thí nghiệm", "Công trình", "Khác"];

function jobGroup(job: SiteContent) {
  const text = `${contentString(job, "department")} ${job.title}`.toLocaleLowerCase("vi");
  if (/thí nghiệm|phòng lab|laboratory|lab\b/.test(text)) return "Thí nghiệm";
  if (/công trình|hiện trường|khảo sát|xây dựng|trắc địa/.test(text)) return "Công trình";
  if (/văn phòng|hành chính|nhân sự|kế toán|kinh doanh|marketing/.test(text)) return "Văn phòng";
  return "Khác";
}

export function JobExplorer({ items }: { items: SiteContent[] }) {
  const [query, setQuery] = useState("");
  const [group, setGroup] = useState("Tất cả");
  const [page, setPage] = useState(1);
  const filtered = items.filter((job) => {
    const searchable = `${job.title} ${job.summary || ""} ${contentString(job, "department")} ${contentString(job, "location")} ${contentString(job, "employmentType")}`.toLocaleLowerCase("vi");
    return (!query || searchable.includes(query.toLocaleLowerCase("vi"))) && (group === "Tất cả" || jobGroup(job) === group);
  });
  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const visibleItems = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const updateQuery = (value: string) => { setQuery(value); setPage(1); };
  const updateGroup = (value: string) => { setGroup(value); setPage(1); };

  return <>
    <div className="container content-filters">
      <label className="content-search">Tìm vị trí<input type="search" value={query} onChange={(event) => updateQuery(event.target.value)} placeholder="Tên vị trí, phòng ban hoặc địa điểm" /></label>
      <FilterTabs label="Lọc việc làm theo nhóm" options={jobGroups} value={group} onChange={updateGroup} />
      <p className="filter-result-count">{filtered.length} vị trí</p>
    </div>
    <div className="container news-grid job-grid">{visibleItems.map((job) => <article className="service-card job-card" key={job.id}>
      {contentString(job, "imageUrl") && <Link className="job-card-poster" href={`/tuyen-dung/${job.slug}`} aria-label={`Xem tin ${job.title}`}><Image src={contentString(job, "imageUrl")} alt={`Thông tin tuyển dụng ${job.title}`} width={854} height={1280} unoptimized /></Link>}
      <div className="job-card-copy"><div className="eyebrow">{contentString(job, "department") || jobGroup(job)}{contentString(job, "location") && ` · ${contentString(job, "location")}`}</div>
      <h2><Link href={`/tuyen-dung/${job.slug}`}>{job.title}</Link></h2><p>{job.summary}</p>
      <div className="job-card-facts">{contentString(job, "quantity") && <span>{contentString(job, "quantity")} vị trí</span>}{contentString(job, "salary") && <span>{contentString(job, "salary")}</span>}</div>
      <Link className="text-link" href={`/tuyen-dung/${job.slug}`}>XEM VỊ TRÍ ↗</Link></div>
    </article>)}{filtered.length === 0 && <p className="empty-state">{items.length === 0 ? "Hiện chưa có tin tuyển dụng đã xác minh và xuất bản." : "Không tìm thấy vị trí phù hợp."}</p>}</div>
    <div className="container"><ContentPagination page={page} pageCount={pageCount} totalItems={filtered.length} onPageChange={setPage} /></div>
  </>;
}
