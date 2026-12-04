import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ContentBody } from "@/components/content-body";
import { getContentBySlug, getStaticContentParams } from "@/lib/api";
import { contentString } from "@/lib/types";

export const dynamicParams = false;
export async function generateStaticParams() { return getStaticContentParams("PAGE"); }

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const page = await getContentBySlug("PAGE", slug);
  return { title: page?.title || "Phú Mỹ TSC" };
}

export default async function ContentPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const page = await getContentBySlug("PAGE", slug);
  if (!page) notFound();
  return <><section className="page-hero"><div className="container"><div className="eyebrow">PHU MY TSC</div><h1>{page.title}</h1>{page.summary && <p>{page.summary}</p>}</div></section><section className="section"><div className="container"><ContentBody html={contentString(page, "bodyHtml")} /></div></section></>;
}
