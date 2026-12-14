import type { Metadata } from "next";
import { getContent } from "@/lib/api";
import { CatalogExplorer } from "@/components/catalog-explorer";
import { CompanyProjectDirectory } from "@/components/company-project-directory";

export const metadata: Metadata = { title: "Lĩnh vực hoạt động" };

export default async function ServicesPage() {
  const items = await getContent("SERVICE");
  return <>
    <section className="page-hero"><div className="container"><div className="eyebrow">NĂNG LỰC CHUYÊN MÔN</div><h1>Lĩnh vực hoạt động</h1><p>Tìm kiếm và lọc các lĩnh vực được quản lý từ CMS, đã xác minh để công bố.</p></div></section>
    <section className="section"><CatalogExplorer items={items} hrefPrefix="/linh-vuc-hoat-dong" noun="lĩnh vực" searchPlaceholder="Tên lĩnh vực hoặc nội dung chuyên môn" filterLabel="Lọc lĩnh vực theo nhóm" /></section>
    <CompanyProjectDirectory />
  </>;
}
