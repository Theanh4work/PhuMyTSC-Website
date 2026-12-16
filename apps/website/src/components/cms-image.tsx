import Image from "next/image";

export function resolveCmsImage(source: string | null) {
  if (!source) return null;
  if (/^https?:\/\//i.test(source)) return source;
  const normalized = source.replace(/^\/+/, "");
  if (["documents/", "services/", "news/", "projects/", "equipment/", "personnel/"].some((prefix) => normalized.startsWith(prefix))) return `/${normalized}`;
  const base = process.env.NEXT_PUBLIC_R2_PUBLIC_URL;
  // The verified dossier assets are bundled locally, so they work without an R2 host.
  if (!base && normalized.startsWith("dossier/")) return `/${normalized}`;
  if (!base) return null;
  const key = normalized.startsWith("loadimage/")
    ? `token/${normalized.substring("loadimage/".length)}`
    : normalized.startsWith("token/")
      ? normalized
      : normalized.includes("/") ? normalized : `token/${normalized}`;
  return `${base.replace(/\/$/, "")}/${key.split("/").map(encodeURIComponent).join("/")}`;
}

export function CmsImage({ source, alt, className, priority = false, sizes = "100vw" }: {
  source: string | null; alt: string; className?: string; priority?: boolean; sizes?: string;
}) {
  const src = resolveCmsImage(source);
  if (!src) return <span className="image-placeholder" aria-label="Chưa có hình ảnh">Ảnh đang cập nhật</span>;
  return <Image src={src} alt={alt} fill sizes={sizes} priority={priority} className={className} unoptimized={process.env.NEXT_STATIC_EXPORT === "true" || !process.env.NEXT_PUBLIC_R2_IMAGE_HOST} />;
}
