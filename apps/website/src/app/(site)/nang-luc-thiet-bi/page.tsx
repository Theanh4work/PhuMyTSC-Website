import type { Metadata } from "next";
import { getContent } from "@/lib/api";
import { CatalogExplorer } from "@/components/catalog-explorer";

export const metadata: Metadata = { title: "Năng lực thiết bị" };

export default async function EquipmentPage() {
  const items = await getContent("EQUIPMENT");
  return <>
    <section className="page-hero"><div className="container"><div className="eyebrow">THIẾT BỊ & PHÒNG THÍ NGHIỆM</div><h1>Năng lực thiết bị</h1><p>Tìm kiếm thiết bị và lọc theo nhóm năng lực đã được xác minh.</p></div></section>
    <section className="section"><CatalogExplorer items={items} hrefPrefix="/nang-luc-thiet-bi" noun="thiết bị" searchPlaceholder="Tên thiết bị hoặc nhóm năng lực" filterLabel="Lọc thiết bị theo nhóm" /></section>
  </>;
}
