import type { Metadata } from "next";
import Link from "next/link";
import { getCompany, getContent } from "@/lib/api";
import { contentString } from "@/lib/types";
import { CmsImage } from "@/components/cms-image";
import { CertificateExplorer } from "@/components/certificate-explorer";
import { ContentBody } from "@/components/content-body";
import { CompanyBrandName } from "@/components/company-brand-name";

export const metadata: Metadata = { title: "Giới thiệu Phú Mỹ TSC" };

function dateLabel(value: string) {
  const date = new Date(`${value.slice(0, 10)}T00:00:00`);
  return Number.isNaN(date.getTime()) ? value : new Intl.DateTimeFormat("vi-VN").format(date);
}

export default async function AboutPage() {
  const [company, certificates] = await Promise.all([getCompany(), getContent("CERTIFICATE")]);
  const facts = company ? [
    ["Tên pháp lý", company.title],
    ["Tên giao dịch", contentString(company, "tradeName")],
    ["Mã số doanh nghiệp", contentString(company, "businessId")],
    ["Ngày thành lập", contentString(company, "establishedOn") ? dateLabel(contentString(company, "establishedOn")) : ""],
    ["Trụ sở", contentString(company, "headOffice")],
    ["Văn phòng đại diện", contentString(company, "hanoiOffice")],
    ["Điện thoại", contentString(company, "phone")],
    ["Email", contentString(company, "email")],
    ["Website", contentString(company, "website")],
  ].filter((fact) => fact[1]) : [];
  const image = contentString(company, "coverImageUrl");
  const tradeName = contentString(company, "tradeName") || "PHU MY TSC CORP";
  const brandName = contentString(company, "brandName");
  const aboutIntro = contentString(company, "aboutIntro") || contentString(company, "mission");
  const tradeNameIndex = aboutIntro.indexOf(tradeName);
  const aboutIntroBefore = tradeNameIndex >= 0 ? aboutIntro.slice(0, tradeNameIndex) : aboutIntro;
  const aboutIntroAfter = tradeNameIndex >= 0 ? aboutIntro.slice(tradeNameIndex + tradeName.length) : "";
  const welcomeLetterHtml = contentString(company, "welcomeLetterHtml");
  const principles = company ? ([
    ["vision", "Tầm nhìn", "01"],
    ["mission", "Sứ mệnh", "02"],
    ["businessPhilosophy", "Triết lý hoạt động", "03"],
  ] as const).map(([key, title, number]) => ({ title, number, text: contentString(company, key) })).filter((item) => item.text) : [];

  return <>
    <section className="about-hero">
      <div className="container about-hero-grid">
        <div className="about-intro-copy"><div className="eyebrow">HỒ SƠ DOANH NGHIỆP · PHÚ MỸ TSC</div>
          <h1>{brandName ? <CompanyBrandName name={brandName} /> : tradeName}</h1>
          <p className="about-lead">{aboutIntroBefore}{tradeNameIndex >= 0 && <strong>{tradeName}</strong>}{aboutIntroAfter}</p>
          <div className="about-actions"><Link className="button button-orange" href="/du-an">XEM DỰ ÁN ↗</Link><Link className="about-text-link" href="/chung-chi-phap-ly">HỒ SƠ NĂNG LỰC ↗</Link></div>
          <div className="about-establishment"><span className="about-establishment-mark" aria-hidden="true">PM</span><span><strong>Thành lập {contentString(company, "establishedOn") ? dateLabel(contentString(company, "establishedOn")) : ""}</strong><small>Theo hồ sơ doanh nghiệp</small></span></div>
        </div>
        <figure className="about-feature-image"><div className="about-feature-image-inner"><CmsImage source={image || null} alt={contentString(company, "coverImageAlt") || "Hoạt động khảo sát của Phú Mỹ TSC trong hồ sơ năng lực 2026"} sizes="(max-width: 900px) 100vw, 52vw" priority /></div><figcaption><span>HÌNH ẢNH DOANH NGHIỆP</span><span>Hồ sơ năng lực Phú Mỹ TSC · 2026</span></figcaption></figure>
      </div>
    </section>

    <section className="about-letter-section">
      <div className="container">
        <div className="about-letter-heading"><div className="eyebrow">LỜI TRI ÂN & CAM KẾT</div><h2>Thư ngỏ</h2></div>
        <div className="about-letter-card"><ContentBody html={welcomeLetterHtml || "<p>Thư ngỏ đang được cập nhật.</p>"} /></div>
      </div>
    </section>

    <section className="about-principles-section"><div className="container"><div className="about-section-heading"><div><div className="eyebrow">ĐỊNH HƯỚNG PHÁT TRIỂN</div><h2>Giá trị được xây dựng từ chuyên môn</h2></div><p>Tầm nhìn, sứ mệnh và triết lý hoạt động của Phú Mỹ TSC theo hồ sơ năng lực năm 2026.</p></div>
      <div className="company-values about-principles">{principles.map((item) => <article key={item.number}><span className="principle-number">{item.number}</span><h3>{item.title}</h3><p>{item.text}</p></article>)}{principles.length === 0 && <p className="empty-state">Thông tin định hướng đang được cập nhật trong CMS.</p>}</div>
    </div></section>


    <section className="section about-profile-section"><div className="container about-profile-grid"><div className="about-profile-heading"><div className="eyebrow">THÔNG TIN CÔNG TY</div><h2>Thông tin pháp lý & liên hệ</h2><p>Các thông tin dưới đây được lấy từ hồ sơ doanh nghiệp đang xuất bản.</p><Link className="text-link" href="/lien-he">LIÊN HỆ PHÚ MỸ TSC ↗</Link></div>
      {facts.length ? <dl className="company-facts about-company-facts">{facts.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl> : <div className="empty-state">Chưa có hồ sơ công ty được xác minh để công khai.</div>}
    </div></section>
    <section className="section about-certificates-section">
      <div className="container certificate-intro"><div><div className="eyebrow">CHỨNG CHỈ & HỒ SƠ PHÁP LÝ</div><h2>Năng lực được xác lập bằng hồ sơ</h2></div><div className="about-certificates-action"><p>{certificates.length} hồ sơ đã xác minh đang được công bố.</p><Link className="text-link" href="/chung-chi-phap-ly">XEM TOÀN BỘ HỒ SƠ ↗</Link></div></div>
      <CertificateExplorer items={certificates} />
    </section>

  </>;
}
