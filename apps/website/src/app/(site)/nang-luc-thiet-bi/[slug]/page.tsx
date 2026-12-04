import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CmsImage } from "@/components/cms-image";
import { ContentBody } from "@/components/content-body";
import { getContentBySlug, getStaticContentParams } from "@/lib/api";
import { contentString, contentNumber } from "@/lib/types";

export const dynamicParams = false;
export async function generateStaticParams() { return getStaticContentParams("EQUIPMENT"); }

export async function generateMetadata({params}:{params:Promise<{slug:string}>}):Promise<Metadata>{const {slug}=await params;const item=await getContentBySlug("EQUIPMENT",slug);return {title:item?.title||"Năng lực thiết bị"};}
export default async function EquipmentDetailPage({params}:{params:Promise<{slug:string}>}){const {slug}=await params;const item=await getContentBySlug("EQUIPMENT",slug);if(!item)notFound();return <><section className="page-hero"><div className="container"><div className="eyebrow">{contentString(item,"category")}</div><h1>{item.title}</h1>{item.summary&&<p>{item.summary}</p>}</div></section>{contentString(item,"coverImageUrl")&&<div className="container article-cover"><CmsImage source={contentString(item,"coverImageUrl")} alt={contentString(item,"coverImageAlt")||item.title} sizes="100vw"/></div>}<section className="section"><div className="container content-list"><dl className="project-facts">{contentString(item,"model")&&<><dt>Model</dt><dd>{contentString(item,"model")}</dd></>}{contentString(item,"manufacturer")&&<><dt>Hãng sản xuất</dt><dd>{contentString(item,"manufacturer")}</dd></>}{contentNumber(item,"quantity")!==null&&<><dt>Số lượng</dt><dd>{contentNumber(item,"quantity")} {contentString(item,"unit")}</dd></>}{contentString(item,"condition")&&<><dt>Tình trạng</dt><dd>{contentString(item,"condition")}</dd></>}</dl><ContentBody html={contentString(item,"bodyHtml")||contentString(item,"description")}/></div></section></>}
