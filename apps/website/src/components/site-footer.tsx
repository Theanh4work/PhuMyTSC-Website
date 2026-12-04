import Link from "next/link";
import type { SiteContent } from "@/lib/types";
import { contentString } from "@/lib/types";

export function SiteFooter({ company }: { company: SiteContent | null }) {
  const address = contentString(company, "headOffice");
  const phone = contentString(company, "phone");
  const email = contentString(company, "email");
  const mapQuery = encodeURIComponent(address || "Phú Mỹ TSC, Việt Nam");
  return <footer className="site-footer"><div className="container footer-grid">
    <div><div className="footer-brand">{company?.title || "PHU MY TSC"}</div><p>{company?.summary || ""}</p></div>
    <div><h2>KHÁM PHÁ</h2><Link href="/gioi-thieu">Giới thiệu</Link><Link href="/linh-vuc-hoat-dong">Lĩnh vực hoạt động</Link><Link href="/du-an">Dự án</Link><Link href="/nang-luc-thiet-bi">Năng lực thiết bị</Link></div>
    <div><h2>THÔNG TIN</h2><Link href="/tin-tuc">Tin tức</Link><Link href="/chung-chi-phap-ly">Chứng chỉ & pháp lý</Link><Link href="/tuyen-dung">Tuyển dụng</Link><Link href="/tai-ho-so-nang-luc">Hồ sơ năng lực</Link></div>
    <div><h2>LIÊN HỆ</h2>{address && <p>{address}</p>}{phone && <p>{phone}</p>}{email && <p>{email}</p>}<iframe className="footer-map" title="Bản đồ vị trí Phú Mỹ TSC" src={`https://maps.google.com/maps?q=${mapQuery}&output=embed`} loading="lazy" referrerPolicy="no-referrer-when-downgrade" /></div>
  </div><div className="container copyright">© {new Date().getFullYear()} {company?.title || "PHU MY TSC"}</div></footer>;
}
