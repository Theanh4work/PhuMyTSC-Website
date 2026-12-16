import type { Metadata } from "next";
import Link from "next/link";
import { CmsImage } from "@/components/cms-image";
import { getCompany, getContent, getContentBySlug } from "@/lib/api";
import { contentNumber, contentString, isInternalPublicationNote } from "@/lib/types";
import { HomeContentCarousel } from "@/components/home-content-carousel";
import { CompanyBrandName } from "@/components/company-brand-name";
import { mergeTestingServiceCards } from "@/lib/service-display";
import { ContentBody } from "@/components/content-body";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
};

export default async function HomePage() {
  const [company, home, services, projects, equipment, certificates, news] = await Promise.all([
    getCompany(), getContentBySlug("PAGE", "trang-chu"), getContent("SERVICE"), getContent("PROJECT"),
    getContent("EQUIPMENT"), getContent("CERTIFICATE"), getContent("NEWS"),
  ]);
  const serviceCards = mergeTestingServiceCards(services);
  const brandName = contentString(company, "brandName");
  const heroTitle = contentString(home, "heroTitle") || brandName || company?.title || "Hồ sơ năng lực";
  const usesCompanyBrand = heroTitle.toLocaleLowerCase("vi").includes("công ty") && heroTitle.toLocaleLowerCase("vi").includes("phú mỹ");
  const summaryCandidate = home?.summary || company?.summary || "";
  const heroSummary = isInternalPublicationNote(summaryCandidate) ? "" : summaryCandidate;
  const heroImage = contentString(home, "coverImageUrl") || contentString(company, "coverImageUrl");
  const welcomeLetterHtml = contentString(company, "welcomeLetterHtml");
  return <>
    <section className="hero">
      {heroImage && <div className="hero-image-wrap"><CmsImage source={heroImage} alt={contentString(home, "coverImageAlt") || heroTitle} priority sizes="100vw" /></div>}
      <div className="container hero-content"><div className="eyebrow">PHU MY TSC</div><h1>{usesCompanyBrand ? <CompanyBrandName name={heroTitle} /> : heroTitle}</h1>{heroSummary && <p>{heroSummary}</p>}
        <div className="hero-actions"><Link className="button button-orange" href="/linh-vuc-hoat-dong">KHÁM PHÁ LĨNH VỰC ↗</Link><Link className="button button-outline" href="/lien-he">LIÊN HỆ</Link></div>
      </div>
    </section>
    {welcomeLetterHtml && <section className="about-letter-section home-letter-section">
      <div className="container">
        <div className="about-letter-heading"><div className="eyebrow">LỜI TRI ÂN & CAM KẾT</div><h2>Thư ngỏ</h2></div>
        <div className="about-letter-card"><ContentBody html={welcomeLetterHtml} /></div>
      </div>
    </section>}
    {serviceCards.length > 0 && <section className="section"><div className="container section-heading"><div><div className="eyebrow">LĨNH VỰC</div><h2>Dịch vụ chuyên môn</h2></div><Link className="text-link" href="/linh-vuc-hoat-dong">XEM TẤT CẢ ↗</Link></div><div className="container service-grid">{serviceCards.slice(0, 6).map((item) => <article className="service-card" key={item.id}><Link className="service-card-media" href={`/linh-vuc-hoat-dong/${item.slug}`}><CmsImage source={contentString(item,"coverImageUrl")} alt={contentString(item,"coverImageAlt")||item.title} sizes="(max-width:700px) 100vw, 33vw"/></Link><div className="service-card-copy"><span className="service-icon" aria-hidden="true">⌖</span><h3><Link href={`/linh-vuc-hoat-dong/${item.slug}`}>{item.title}</Link></h3><p>{item.summary}</p><Link className="text-link" href={`/linh-vuc-hoat-dong/${item.slug}`}>TÌM HIỂU ↗</Link></div></article>)}</div></section>}
    {projects.length > 0 && <section className="section section-soft"><div className="container section-heading"><div><div className="eyebrow">KINH NGHIỆM DỰ ÁN</div><h2>Dự án tiêu biểu</h2></div><Link className="text-link" href="/du-an">Tất cả dự án ↗</Link></div><div className="container news-grid">{projects.slice(0, 6).map((item) => <article className="news-card" key={item.id}><Link className="news-image" href={`/du-an/${item.slug}`}><CmsImage source={contentString(item, "coverImageUrl")} alt={contentString(item, "coverImageAlt") || item.title} sizes="(max-width: 700px) 100vw, 33vw" /></Link><div className="news-copy"><div className="project-card-meta">{[contentNumber(item, "yearStart"), contentNumber(item, "yearEnd")].filter((value) => value !== null).join("–")}</div><h2><Link href={`/du-an/${item.slug}`}>{item.title}</Link></h2>{item.summary && <p>{item.summary}</p>}<Link className="text-link" href={`/du-an/${item.slug}`}>Xem chi tiết ↗</Link></div></article>)}</div></section>}
    {equipment.length > 0 && <section className="section home-carousel-section"><div className="container section-heading"><div><div className="eyebrow">NĂNG LỰC</div><h2>Thiết bị & phòng thí nghiệm</h2></div><Link className="text-link" href="/nang-luc-thiet-bi">XEM THIẾT BỊ ↗</Link></div><div className="container"><HomeContentCarousel items={equipment} type="equipment" /></div></section>}
    {certificates.length > 0 && <section className="section section-soft home-carousel-section"><div className="container section-heading"><div><div className="eyebrow">PHÁP LÝ & NĂNG LỰC</div><h2>Chứng chỉ</h2></div><Link className="text-link" href="/chung-chi-phap-ly">XEM HỒ SƠ ↗</Link></div><div className="container"><HomeContentCarousel items={certificates} type="certificate" /></div></section>}
    {news.length > 0 && <section className="section"><div className="container section-heading"><div><div className="eyebrow">CẬP NHẬT</div><h2>Tin tức & hoạt động</h2></div><Link className="text-link" href="/tin-tuc">TẤT CẢ TIN TỨC ↗</Link></div><div className="container news-grid">{news.slice(0, 3).map((item) => <article className="news-card" key={item.id}><Link className="news-image" href={`/tin-tuc/${item.slug}`}><CmsImage source={contentString(item, "coverImageUrl")} alt={contentString(item, "coverImageAlt") || item.title} sizes="(max-width: 700px) 100vw, 33vw" /></Link><div className="news-copy"><h2><Link href={`/tin-tuc/${item.slug}`}>{item.title}</Link></h2><p>{item.summary}</p></div></article>)}</div></section>}
    {!home && services.length === 0 && projects.length === 0 && equipment.length === 0 && certificates.length === 0 && news.length === 0 && <section className="section"><div className="container empty-state">Nội dung trên website sẽ hiển thị sau khi được xác minh và xuất bản trong CMS.</div></section>}
    <section className="contact-band"><div className="container contact-band-inner"><div><h2>Liên hệ Phú Mỹ TSC</h2><p>Gửi yêu cầu để trao đổi với công ty.</p></div><Link className="button button-dark" href="/lien-he">LIÊN HỆ ↗</Link></div></section>
  </>;
}
