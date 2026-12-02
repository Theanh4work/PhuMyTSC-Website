import Image from "next/image";

export function resolveCmsImage(source: string | null) {
  if (!source) return null;
  if (/^https?:\/\//i.test(source)) return source;
  const base = process.env.NEXT_PUBLIC_R2_PUBLIC_URL;
  if (!base) return null;
  const normalized = source.replace(/^\/+/, "");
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
  if (!src) return <span className="image-placeholder">PHU MY TSC</span>;
  return <Image src={src} alt={alt} fill sizes={sizes} priority={priority} className={className} unoptimized={!process.env.NEXT_PUBLIC_CMS_IMAGE_HOST} />;
}
