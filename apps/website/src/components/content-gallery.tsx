import { CmsImage } from "@/components/cms-image";
import type { SiteContent } from "@/lib/types";

type GalleryImage = { src: string; alt?: string; caption?: string };

function getGallery(item: SiteContent): GalleryImage[] {
  const value = item.content.galleryImages;
  if (Array.isArray(value)) {
    return value.filter((image): image is GalleryImage => typeof image === "object" && image !== null && typeof image.src === "string");
  }
  if (typeof value === "string") {
    try {
      const parsed: unknown = JSON.parse(value);
      return Array.isArray(parsed) ? parsed.filter((image): image is GalleryImage => typeof image === "object" && image !== null && typeof image.src === "string") : [];
    } catch {
      return [];
    }
  }
  return [];
}

export function ContentGallery({ item }: { item: SiteContent }) {
  const images = getGallery(item);
  if (!images.length) return null;
  return <section className="content-gallery" aria-label={`Hình ảnh ${item.title}`}>
    <h2>Hình ảnh</h2>
    <div className="content-gallery-grid">{images.map((image, index) => <figure className="content-gallery-item" key={`${image.src}-${index}`}>
      <div className="content-gallery-image"><CmsImage source={image.src} alt={image.alt || item.title} sizes="(max-width: 700px) 100vw, 50vw" /></div>
      {image.caption && <figcaption>{image.caption}</figcaption>}
    </figure>)}</div>
  </section>;
}
