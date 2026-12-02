import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ContentBody } from "@/components/content-body";
import { getContentPage } from "@/lib/api";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const page = await getContentPage(slug);
  return { title: page?.title || "Phú Mỹ TSC" };
}

export default async function ContentPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const page = await getContentPage(slug);
  if (!page) notFound();
  return <><section className="page-hero"><div className="container"><div className="eyebrow">PHU MY TSC</div><h1>{page.title}</h1></div></section><section className="section"><div className="container content-list">{page.items.map((item) => <article className="content-card" key={item.id}><h2>{item.title}</h2>{item.summary && <p className="lead">{item.summary}</p>}<ContentBody html={item.bodyHtml} /></article>)}</div></section></>;
}
