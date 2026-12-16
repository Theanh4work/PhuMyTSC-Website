import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { OrganizationChart } from "@/components/organization-chart";

const pageTitle = "Sơ đồ tổ chức công ty";
const pageDescription = "Tìm hiểu cơ cấu tổ chức và mối quan hệ quản lý, phối hợp giữa các bộ phận của Công ty CP Xây dựng DV-TM Phú Mỹ.";

export const metadata: Metadata = {
  title: { absolute: "Sơ đồ tổ chức công ty | Phú Mỹ" },
  description: pageDescription,
  alternates: { canonical: "/gioi-thieu/so-do-to-chuc" },
  openGraph: { title: "Sơ đồ tổ chức công ty | Phú Mỹ", description: pageDescription, url: "/gioi-thieu/so-do-to-chuc", type: "website" },
};

export default function OrganizationPage() {
  return <div className="team-page">
    <section className="page-hero page-hero-photo">
      <div className="page-hero-media" aria-hidden="true">
        <Image src="/social-preview-fieldwork.jpg" alt="" fill priority sizes="100vw" />
      </div>
      <div className="container">
        <nav className="team-breadcrumb" aria-label="Breadcrumb"><ol>
          <li><Link href="/">Trang chủ</Link></li>
          <li><Link href="/gioi-thieu">Giới thiệu</Link></li>
          <li><Link href="/gioi-thieu/doi-ngu-nhan-su">Đội ngũ nhân sự</Link></li>
          <li aria-current="page">Sơ đồ tổ chức</li>
        </ol></nav>
        <p className="eyebrow">ORGANIZATIONAL STRUCTURE</p>
        <h1>{pageTitle}</h1>
        <p>{pageDescription}</p>
      </div>
    </section>

    <section className="team-organization-section section" aria-labelledby="organization-section-title">
      <div className="container">
        <div className="team-section-heading team-organization-heading">
          <div><p className="eyebrow">CƠ CẤU VÀ QUAN HỆ PHỐI HỢP</p><h2 id="organization-section-title">Sơ đồ tổ chức công ty</h2></div>
          <p>Các đường nối thể hiện cấp quản lý và mối quan hệ phối hợp theo cơ cấu tổ chức được cung cấp.</p>
        </div>
        <OrganizationChart />
      </div>
    </section>
  </div>;
}
