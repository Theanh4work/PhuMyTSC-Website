import { createSocialPreviewImage, socialPreviewSize } from "@/lib/social-preview-image";

export const alt = "Phú Mỹ TSC — khảo sát xây dựng, thí nghiệm chuyên ngành và tư vấn kỹ thuật công trình";
export const size = socialPreviewSize;
export const contentType = "image/png";
export const dynamic = "force-static";

export default function OpenGraphImage() {
  return createSocialPreviewImage();
}
