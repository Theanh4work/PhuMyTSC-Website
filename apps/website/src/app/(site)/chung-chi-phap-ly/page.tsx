import type { Metadata } from "next";
import { getContent } from "@/lib/api";
import { CertificateExplorer } from "@/components/certificate-explorer";

export const metadata: Metadata = { title: "Chứng chỉ & hồ sơ pháp lý" };

export default async function CertificatesPage() {
  const items = await getContent("CERTIFICATE");
  return <>
    <section className="page-hero"><div className="container"><div className="eyebrow">NĂNG LỰC & PHÁP LÝ</div><h1>Chứng chỉ & hồ sơ pháp lý</h1><p>Tìm kiếm hồ sơ theo tên, số hiệu hoặc nhóm; chọn ảnh để xem từng trang scan.</p></div></section>
    <section className="section certificate-section">
      <div className="container certificate-intro"><div><div className="eyebrow">HỒ SƠ DOANH NGHIỆP</div><h2>Tài liệu năng lực đã xác minh</h2></div><p>{items.length} hồ sơ đang được công bố từ hồ sơ năng lực và tài liệu công ty.</p></div>
      <CertificateExplorer items={items} />
    </section>
  </>;
}
