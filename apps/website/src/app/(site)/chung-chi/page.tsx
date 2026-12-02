import type { Metadata } from "next";
import { getCertificates } from "@/lib/api";
import { CmsImage } from "@/components/cms-image";

export const metadata: Metadata = { title: "Chứng chỉ năng lực" };

export default async function CertificatesPage() {
  const items = await getCertificates();
  return <><section className="page-hero"><div className="container"><div className="eyebrow">CAPABILITY & COMPLIANCE</div><h1>Chứng chỉ & hồ sơ năng lực</h1><p>Các chứng nhận được đồng bộ từ hệ thống CMS.</p></div></section><section className="section"><div className="container certificate-grid">{items.map((item) => <article className="certificate-card" key={item.id}><div className="certificate-image"><CmsImage source={item.imageUrl} alt={item.name} sizes="(max-width: 700px) 100vw, 25vw" /></div><span>✓</span><h2>{item.name}</h2><p>{item.issuer}</p><p>{item.description}</p></article>)}{items.length === 0 && <p className="empty-state">Chưa có chứng chỉ được cấu hình cho website này.</p>}</div></section></>;
}
