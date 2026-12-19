import Link from "next/link";
import type { SiteContent } from "@/lib/types";
import { contentString, isInternalPublicationNote } from "@/lib/types";
import { CompanyBrandName } from "@/components/company-brand-name";

export function SiteFooter({ company }: { company: SiteContent | null }) {
  const address = contentString(company, "headOffice");
  const northernAddress = contentString(company, "hanoiOffice");
  const workingHours = contentString(company, "workingHours") || "Thứ 2 – Thứ 6: 7:30–11:30, 13:45–17:30. Thứ 7: 7:30–11:30.";
  const phone = contentString(company, "phone");
  const email = contentString(company, "email");
  const brandName = contentString(company, "brandName") || company?.title || "PHU MY TSC";
  const companySummary = isInternalPublicationNote(company?.summary) ? "" : company?.summary;
  const mapQuery = encodeURIComponent(address || "Phú Mỹ TSC, Việt Nam");
  return <footer className="site-footer"><div className="container footer-grid">
    <div className="footer-company"><div className="footer-brand"><CompanyBrandName name={brandName} /></div>
      {address && <div className="footer-office"><strong>Trụ sở chính</strong><p className="footer-contact-line">{address}</p></div>}
      {northernAddress && <div className="footer-office"><strong>Chi nhánh miền Bắc</strong><p className="footer-contact-line">{northernAddress}</p></div>}
      {phone && <a className="footer-contact-line" href={`tel:${phone.replace(/[^+\d]/g, "")}`}>{phone}</a>}
      {email && <a className="footer-contact-line" href={`mailto:${email}`}>{email}</a>}
      <div className="footer-office footer-hours"><strong>Giờ làm việc</strong><p className="footer-contact-line">{workingHours}</p></div>
      {companySummary && <p className="footer-company-summary">{companySummary}</p>}
    </div>
    <div><h2>KHÁM PHÁ</h2><Link href="/gioi-thieu">Giới thiệu</Link><Link href="/linh-vuc-hoat-dong">Lĩnh vực hoạt động</Link><Link href="/du-an">Dự án</Link><Link href="/nang-luc-thiet-bi">Năng lực thiết bị</Link></div>
    <div><h2>THÔNG TIN</h2><Link href="/tin-tuc">Tin tức</Link><Link href="/chung-chi-phap-ly">Chứng chỉ & pháp lý</Link><Link href="/tuyen-dung">Tuyển dụng</Link><Link href="/tai-ho-so-nang-luc">Hồ sơ năng lực</Link></div>
    <div className="footer-location"><h2>VỊ TRÍ</h2><iframe className="footer-map" title="Bản đồ vị trí Phú Mỹ TSC" src={`https://maps.google.com/maps?q=${mapQuery}&output=embed`} loading="lazy" referrerPolicy="no-referrer-when-downgrade" /></div>
  </div><div className="container copyright">© {new Date().getFullYear()} <CompanyBrandName name={brandName} className="copyright-brand-name" /></div></footer>;
}
