import { contentString, type SiteContent } from "@/lib/types";
import { CmsImage, resolveCmsImage } from "@/components/cms-image";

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
  const image = pages[0] || null;
  const imageHref = resolveCmsImage(image);
  const issuer = contentString(item, "issuingAuthority");
  const issueDate = contentString(item, "issueDate");
  const expiryDate = contentString(item, "expiryDate");

  return <article className="certificate-card" key={item.id}>
    <a className="certificate-image" href={imageHref || undefined} target={imageHref ? "_blank" : undefined} rel={imageHref ? "noreferrer" : undefined} aria-label={imageHref ? `Mở bản scan: ${item.title}` : undefined}>
      <CmsImage source={image} alt={contentString(item, "coverImageAlt") || item.title} sizes="(max-width: 700px) 100vw, 50vw" />
      {imageHref && <span className="certificate-image-action">XEM BẢN SCAN <span aria-hidden="true">↗</span></span>}
    </a>
    <div className="certificate-copy"><div className="certificate-meta"><span>{contentString(item, "category") || "HỒ SƠ PHÁP LÝ"}</span>{contentString(item, "certificateNumber") && <span>SỐ {contentString(item, "certificateNumber")}</span>}</div>
      <h2>{item.title}</h2><p>{item.summary}</p>
      {(issuer || issueDate || expiryDate) && <dl className="certificate-details">
        {issuer && <div><dt>Cơ quan cấp</dt><dd>{issuer}</dd></div>}
        {issueDate && <div><dt>Ngày cấp</dt><dd>{displayDate(issueDate)}</dd></div>}
        {expiryDate && <div><dt>Hiệu lực đến</dt><dd>{displayDate(expiryDate)}</dd></div>}
      </dl>}
      {pages.length > 1 && <div className="certificate-scan-pages" aria-label={`Các trang scan của ${item.title}`}>
        {pages.map((source, index) => {
          const href = resolveCmsImage(source);
          return <a className="certificate-scan-thumb" href={href || undefined} target={href ? "_blank" : undefined} rel={href ? "noreferrer" : undefined} key={source} aria-label={`Mở trang ${index + 1} của ${item.title}`}>
            <CmsImage source={source} alt={`${item.title} — trang ${index + 1}`} sizes="120px" />
            <span>TRANG {index + 1}</span>
          </a>;
        })}
      </div>}
    </div>
  </article>;
}
