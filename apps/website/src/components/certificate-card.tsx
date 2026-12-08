import { contentString, type SiteContent } from "@/lib/types";
import { DocumentPreviewGallery } from "@/components/document-preview-gallery";

function displayDate(value: string) {
  const date = new Date(`${value.slice(0, 10)}T00:00:00`);
  return Number.isNaN(date.getTime()) ? value : new Intl.DateTimeFormat("vi-VN").format(date);
}

function scanPages(item: SiteContent) {
  const pages = item.content.scanPageUrls;
  const sources = [contentString(item, "coverImageUrl"), ...(Array.isArray(pages) ? pages : [])];
  return Array.from(new Set(sources.filter((source): source is string => typeof source === "string" && source.trim().length > 0)));
}

export function CertificateCard({ item }: { item: SiteContent }) {
  const pages = scanPages(item);
  const previewImages = pages.map((src, index) => ({ src, alt: `${contentString(item, "coverImageAlt") || item.title} — trang ${index + 1}`, caption: `Trang ${index + 1} / ${pages.length}` }));
  const issuer = contentString(item, "issuingAuthority");
  const issueDate = contentString(item, "issueDate");
  const expiryDate = contentString(item, "expiryDate");

  return <article className="certificate-card" key={item.id}>
    <div className="certificate-image"><DocumentPreviewGallery title={item.title} images={previewImages} mode="document" documentUrl={contentString(item, "documentUrl") || undefined} /></div>
    <div className="certificate-copy"><div className="certificate-meta"><span>{contentString(item, "category") || "HỒ SƠ PHÁP LÝ"}</span>{contentString(item, "certificateNumber") && <span>SỐ {contentString(item, "certificateNumber")}</span>}</div>
      <h2>{item.title}</h2><p>{item.summary}</p>
      {(issuer || issueDate || expiryDate) && <dl className="certificate-details">
        {issuer && <div><dt>Cơ quan cấp</dt><dd>{issuer}</dd></div>}
        {issueDate && <div><dt>Ngày cấp</dt><dd>{displayDate(issueDate)}</dd></div>}
        {expiryDate && <div><dt>Hiệu lực đến</dt><dd>{displayDate(expiryDate)}</dd></div>}
      </dl>}
    </div>
  </article>;
}
