import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ContentBody } from "@/components/content-body";
import { CmsImage } from "@/components/cms-image";
import { ContentGallery } from "@/components/content-gallery";
import { getContentBySlug, getStaticContentParams } from "@/lib/api";
import { contentString } from "@/lib/types";

export const dynamicParams = false;
export async function generateStaticParams() { return getStaticContentParams("NEWS", "id"); }

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const item = await getContentBySlug("NEWS", id);
  return { title: item?.title || "Tin tức" };
}

export default async function NewsDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const item = await getContentBySlug("NEWS", id);
  if (!item) notFound();
  return <><section className="page-hero"><div className="container"><div className="eyebrow">{contentString(item, "category") || "TIN TỨC"}</div><h1>{item.title}</h1>{item.summary && <p>{item.summary}</p>}</div></section>{contentString(item, "coverImageUrl") && <div className="container article-cover"><CmsImage source={contentString(item, "coverImageUrl")} alt={contentString(item, "coverImageAlt") || item.title} sizes="100vw" /></div>}<article className="container article"><ContentBody html={contentString(item, "bodyHtml")} /><ContentGallery item={item} /></article></>;
}
