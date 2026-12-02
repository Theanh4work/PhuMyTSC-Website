import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getNewsDetail } from "@/lib/api";
import { ContentBody } from "@/components/content-body";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const news = await getNewsDetail(id);
  return { title: news?.title || "Tin tức" };
}

export default async function NewsDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const item = await getNewsDetail(id);
  if (!item) notFound();
  return <><section className="page-hero"><div className="container"><div className="eyebrow">{item.category || "TIN TỨC"} {item.publishedAt ? `· ${item.publishedAt}` : ""}</div><h1>{item.title}</h1><p>{item.summary}</p></div></section><article className="container article"><ContentBody html={item.bodyHtml} /></article></>;
}
