import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CmsImage } from "@/components/cms-image";
import { ContentBody } from "@/components/content-body";
import { ContentGallery } from "@/components/content-gallery";
import { getContentBySlug, getStaticContentParams } from "@/lib/api";
import { contentString, contentNumber } from "@/lib/types";

export const dynamicParams = false;
export async function generateStaticParams() { return getStaticContentParams("EQUIPMENT"); }

export async function generateMetadata({params}:{params:Promise<{slug:string}>}):Promise<Metadata>{const {slug}=await params;const item=await getContentBySlug("EQUIPMENT",slug);return {title:item?.title||"Năng lực thiết bị"};}
export default async function EquipmentDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const item = await getContentBySlug("EQUIPMENT", slug);
  if (!item) notFound();

  const quantityLabel = contentString(item, "quantityLabel");
  const technicalSpecs = contentString(item, "technicalSpecs");
  const verificationNote = contentString(item, "verificationNote");
  const coverImage = contentString(item, "coverImageUrl");

  return <>
    <section className="page-hero">
      <div className="container">
        <div className="eyebrow">{contentString(item, "category")}</div>
        <h1>{item.title}</h1>
        {item.summary && <p>{item.summary}</p>}
      </div>
    </section>
    <div className="container equipment-detail-media">
      {coverImage
        ? <div className="article-cover"><CmsImage source={coverImage} alt={contentString(item, "coverImageAlt") || item.title} sizes="100vw" /></div>
        : <div className="equipment-image-pending">Hình ảnh thiết bị đang được cập nhật</div>}
    </div>
    <section className="section">
      <div className="container content-list equipment-detail-content">
        <dl className="project-facts">
          {contentString(item, "equipmentCode") && <><dt>Mã thiết bị</dt><dd>{contentString(item, "equipmentCode")}</dd></>}
          {contentString(item, "model") && <><dt>Model / nhận diện</dt><dd>{contentString(item, "model")}</dd></>}
          {contentString(item, "manufacturer") && <><dt>Hãng / xuất xứ</dt><dd>{contentString(item, "manufacturer")}</dd></>}
          {(quantityLabel || contentNumber(item, "quantity") !== null) && <><dt>Số lượng theo danh mục</dt><dd>{quantityLabel || `${contentNumber(item, "quantity")} ${contentString(item, "unit")}`}</dd></>}
          {contentString(item, "condition") && <><dt>Tình trạng</dt><dd>{contentString(item, "condition")}</dd></>}
        </dl>
        <ContentBody html={contentString(item, "bodyHtml") || contentString(item, "description")} />
        {technicalSpecs && <section className="equipment-spec-note"><h2>Thông tin thông số kỹ thuật</h2><p>{technicalSpecs}</p></section>}
        {verificationNote && <p className="equipment-verification-note"><strong>Lưu ý xác minh:</strong> {verificationNote}</p>}
        <ContentGallery item={item} />
      </div>
    </section>
  </>;
}
