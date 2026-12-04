import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ContentBody } from "@/components/content-body";
import { CmsImage } from "@/components/cms-image";
import { getContentBySlug, getStaticContentParams } from "@/lib/api";
import { contentString } from "@/lib/types";

export const dynamicParams = false;
export async function generateStaticParams() { return getStaticContentParams("SERVICE"); }

export async function generateMetadata({params}:{params:Promise<{slug:string}>}):Promise<Metadata>{const {slug}=await params;const item=await getContentBySlug("SERVICE",slug);return {title:item?.title||"Lĩnh vực hoạt động"};}
export default async function ServiceDetailPage({params}:{params:Promise<{slug:string}>}){const {slug}=await params;const item=await getContentBySlug("SERVICE",slug);if(!item)notFound();return <><section className="page-hero"><div className="container"><div className="eyebrow">LĨNH VỰC HOẠT ĐỘNG</div><h1>{item.title}</h1>{item.summary&&<p>{item.summary}</p>}</div></section>{contentString(item,"coverImageUrl")&&<div className="container article-cover"><CmsImage source={contentString(item,"coverImageUrl")} alt={contentString(item,"coverImageAlt")||item.title} sizes="100vw"/></div>}<section className="section"><div className="container"><ContentBody html={contentString(item,"bodyHtml")}/></div></section></>}
