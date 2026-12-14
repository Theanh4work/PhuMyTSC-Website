"use client";

import { useMemo, useState } from "react";
import { ContentPagination } from "@/components/content-pagination";
import { FilterTabs } from "@/components/filter-tabs";
import projectData from "@/data/company-projects.json";

type Project = (typeof projectData.projects)[number];
type Category = (typeof projectData.categories)[number];
type CategoryTabValue = Category["id"] | "all";

const PAGE_SIZES = [10, 20, 50] as const;
const CATEGORY_TABS: { value: CategoryTabValue; label: string }[] = [
  { value: "all", label: "Tất cả" },
  { value: "geotechnical", label: "Địa kỹ thuật" },
  { value: "topographic", label: "Địa hình" },
  { value: "hydrographic", label: "Hải văn" },
  { value: "testing", label: "Thí nghiệm & Kiểm định" },
  { value: "construction", label: "Tư vấn" },
];

function yearSortValue(value: string | null) {
  if (!value) return Number.NEGATIVE_INFINITY;
  const years = value.match(/\d{4}/g);
  return years ? Number(years[years.length - 1]) : Number.NEGATIVE_INFINITY;
}

function displayValue(value: string | null | undefined) {
  return value?.trim() || "—";
}

export function CompanyProjectDirectory({ categoryId: initialCategoryId }: { categoryId?: Category["id"] }) {
  const [categoryId, setCategoryId] = useState<CategoryTabValue>(initialCategoryId ?? "all");
  const [query, setQuery] = useState("");
  const [year, setYear] = useState("");
  const [grade, setGrade] = useState("");
  const [pageSize, setPageSize] = useState<(typeof PAGE_SIZES)[number]>(10);
  const [page, setPage] = useState(1);
  const [activeGradeHelp, setActiveGradeHelp] = useState<string | null>(null);

  const category = projectData.categories.find((item) => item.id === categoryId);
  const activeCategoryTab = CATEGORY_TABS.find((item) => item.value === categoryId) ?? CATEGORY_TABS[0];
  const categoryLabel = category?.label ?? "Tất cả lĩnh vực";
  const categoryProjects = useMemo(() => projectData.projects
    .filter((item) => categoryId === "all" || item.categoryIds.includes(categoryId))
    .map((item, index) => ({ item, index }))
    .sort((a, b) => yearSortValue(b.item.year) - yearSortValue(a.item.year) || a.index - b.index)
    .map(({ item }) => item), [categoryId]);

  const years = useMemo(() => [...new Set(categoryProjects.map((item) => item.year).filter((item): item is string => Boolean(item)))], [categoryProjects]);
  const grades = useMemo(() => [...new Set(categoryProjects.map((item) => item.sourceGrade).filter((item): item is string => Boolean(item)))], [categoryProjects]);
  const filteredProjects = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase("vi");
    return categoryProjects.filter((item) => {
      const searchable = `${item.name} ${item.investor ?? ""} ${item.work ?? ""}`.toLocaleLowerCase("vi");
      return (!normalizedQuery || searchable.includes(normalizedQuery))
        && (!year || item.year === year)
        && (!grade || (item.sourceGrade || "—") === grade);
    });
  }, [categoryProjects, grade, query, year]);

  const pageCount = Math.max(1, Math.ceil(filteredProjects.length / pageSize));
  const visibleProjects = filteredProjects.slice((page - 1) * pageSize, page * pageSize);
  const gradeReference = projectData.gradeReference;
  const gradeText = activeGradeHelp ? (gradeReference.grades as Record<string, { label: string; tooltip: string }>)[activeGradeHelp] : null;
  const resetPage = () => setPage(1);

  const changeCategory = (label: string) => {
    const next = CATEGORY_TABS.find((item) => item.label === label);
    if (!next) return;
    setCategoryId(next.value);
    setYear("");
    setGrade("");
    setPage(1);
    setActiveGradeHelp(null);
  };

  return <section className="section section-soft project-directory" aria-labelledby="company-projects-title">
    <div className="container">
      <div className="section-heading">
        <div>
          <div className="eyebrow">KINH NGHIỆM THỰC HIỆN</div>
          <h2 id="company-projects-title">Danh sách công trình theo lĩnh vực</h2>
        </div>
        <p>{category ? `${categoryProjects.length} công trình thuộc lĩnh vực ${category.label}.` : `${projectData.projects.length} hồ sơ công trình duy nhất trong 5 lĩnh vực. Một mã công trình có thể thuộc nhiều lĩnh vực.`}</p>
      </div>

      <div className="project-directory-controls">
        <FilterTabs
          label="Chọn danh mục công trình"
          options={CATEGORY_TABS.map((item) => item.label)}
          value={activeCategoryTab.label}
          onChange={changeCategory}
        />
        <div className="project-directory-filters">
          <label className="content-search">Tìm công trình
            <input type="search" value={query} onChange={(event) => { setQuery(event.target.value); resetPage(); }} placeholder="Tên công trình, chủ đầu tư hoặc nội dung công việc" />
          </label>
          <label className="project-select-label">Năm thực hiện
            <select value={year} onChange={(event) => { setYear(event.target.value); resetPage(); }}>
              <option value="">Tất cả các năm</option>
              {years.map((item) => <option key={item} value={item}>{item}</option>)}
            </select>
          </label>
          <label className="project-select-label">Cấp công trình
            <select value={grade} onChange={(event) => { setGrade(event.target.value); resetPage(); }}>
              <option value="">Tất cả cấp</option>
              {grades.map((item) => <option key={item} value={item}>{item}</option>)}
              {categoryProjects.some((item) => !item.sourceGrade) && <option value="—">—</option>}
            </select>
          </label>
          <label className="project-select-label project-page-size">Số dòng
            <select value={pageSize} onChange={(event) => { setPageSize(Number(event.target.value) as (typeof PAGE_SIZES)[number]); resetPage(); }}>
              {PAGE_SIZES.map((size) => <option key={size} value={size}>{size} dòng</option>)}
            </select>
          </label>
        </div>
        <p className="filter-result-count" aria-live="polite">{filteredProjects.length} công trình trong danh mục “{activeCategoryTab.label}”</p>
        {gradeText && <div className="project-grade-help" role="status">
          <p>{gradeText.tooltip}</p>
          <a href={gradeReference.url} target="_blank" rel="noreferrer">Nguồn: Bộ Xây dựng, Thông tư {gradeReference.document} ↗</a>
          <button type="button" onClick={() => setActiveGradeHelp(null)} aria-label="Đóng giải thích cấp công trình">×</button>
        </div>}
      </div>

      <div className="project-directory-table-wrap" role="region" aria-label={`Bảng công trình: ${categoryLabel}`} tabIndex={0}>
        <table className="project-directory-table">
          <caption>{categoryLabel} · {filteredProjects.length} công trình</caption>
          <thead><tr>
            <th scope="col">STT</th>
            <th scope="col">Tên công trình</th>
            <th scope="col">Chủ đầu tư</th>
            <th scope="col">Nội dung công việc</th>
            <th scope="col">Năm thực hiện</th>
            <th scope="col">Cấp công trình</th>
          </tr></thead>
          <tbody>
            {visibleProjects.map((item, index) => {
              const gradeKey = item.grade || "unknown";
              const help = (gradeReference.grades as Record<string, { label: string; tooltip: string }>)[gradeKey] ?? gradeReference.grades.unknown;
              const displayGrade = item.sourceGrade || "—";
              return <tr key={item.id}>
                <td data-label="STT">{(page - 1) * pageSize + index + 1}</td>
                <td data-label="Tên công trình" className="project-name-cell">{item.name}</td>
                <td data-label="Chủ đầu tư">{displayValue(item.investor)}</td>
                <td data-label="Nội dung công việc">{displayValue(item.work)}</td>
                <td data-label="Năm thực hiện">{displayValue(item.year)}</td>
                <td data-label="Cấp công trình">
                  <button
                    className="project-grade-trigger"
                    type="button"
                    title={`${help.tooltip} Nguồn: Bộ Xây dựng, Thông tư ${gradeReference.document}.`}
                    aria-label={`${displayGrade}. Chạm để xem giải thích theo Thông tư ${gradeReference.document}`}
                    aria-expanded={activeGradeHelp === gradeKey}
                    onClick={() => setActiveGradeHelp(activeGradeHelp === gradeKey ? null : gradeKey)}
                  >{displayGrade}<span aria-hidden="true">ⓘ</span></button>
                </td>
              </tr>;
            })}
            {visibleProjects.length === 0 && <tr><td className="project-empty" colSpan={6}>Không tìm thấy công trình phù hợp với từ khóa và bộ lọc.</td></tr>}
          </tbody>
        </table>
      </div>

      <ContentPagination page={page} pageCount={pageCount} totalItems={filteredProjects.length} pageSize={pageSize} onPageChange={setPage} />
    </div>
  </section>;
}
