import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ContentBody } from "@/components/content-body";
import { CmsImage } from "@/components/cms-image";
import { ContentGallery } from "@/components/content-gallery";
import { getContentBySlug, getStaticContentParams } from "@/lib/api";
import { contentNumber, contentString } from "@/lib/types";

export const dynamicParams = false;
export async function generateStaticParams() { return getStaticContentParams("PROJECT"); }

export async function generateMetadata({params}:{params:Promise<{slug:string}>}):Promise<Metadata>{const {slug}=await params;const item=await getContentBySlug("PROJECT",slug);return {title:item?.title||"Dự án"};}
export default async function ProjectDetailPage({params}:{params:Promise<{slug:string}>}){
  const {slug}=await params; const item=await getContentBySlug("PROJECT",slug); if(!item)notFound();
  const from=contentNumber(item,"yearStart"),to=contentNumber(item,"yearEnd"); const location=contentString(item,"location"),investor=contentString(item,"investor"),scope=contentString(item,"workScope");
  return <><section className="page-hero"><div className="container"><div className="eyebrow">DỰ ÁN{from&&` · ${from===to?from:[from,to].filter(Boolean).join("–")}`}</div><h1>{item.title}</h1>{item.summary&&<p>{item.summary}</p>}</div></section>{contentString(item,"coverImageUrl")&&<div className="container article-cover"><CmsImage source={contentString(item,"coverImageUrl")} alt={contentString(item,"coverImageAlt")||item.title} sizes="100vw"/></div>}<section className="section"><article className="container content-list project-case-study"><dl className="project-facts">{investor&&<><dt>Chủ đầu tư</dt><dd>{investor}</dd></>}{location&&<><dt>Địa điểm</dt><dd>{location}</dd></>}{scope&&<><dt>Hạng mục Phú Mỹ đảm nhiệm</dt><dd>{scope}</dd></>}</dl><ContentBody html={contentString(item,"bodyHtml")}/><ContentGallery item={item}/></article></section></>;
}
