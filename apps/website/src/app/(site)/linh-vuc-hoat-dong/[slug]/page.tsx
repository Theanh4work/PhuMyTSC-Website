import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ContentBody } from "@/components/content-body";
import { CmsImage } from "@/components/cms-image";
import { getContent } from "@/lib/api";
import { contentString } from "@/lib/types";
import { CompanyProjectDirectory } from "@/components/company-project-directory";
import { mergeTestingServiceCards } from "@/lib/service-display";

export const dynamicParams = false;
const projectCategoryByServiceSlug: Record<string, "geotechnical" | "topographic" | "hydrographic" | "testing" | "construction"> = {
  "khao-sat-dia-ky-thuat": "geotechnical",
  "khao-sat-dia-hinh": "topographic",
  "khao-sat-thuy-hai-van": "hydrographic",
  "thi-nghiem-vat-lieu": "testing",
  "tu-van-xay-dung": "construction",
};
async function getServiceBySlug(slug: string) {
  return mergeTestingServiceCards(await getContent("SERVICE")).find((item) => item.slug === slug) ?? null;
}

export async function generateStaticParams() {
  const services = mergeTestingServiceCards(await getContent("SERVICE"));
  return services.map((item) => ({ slug: item.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const item = await getServiceBySlug(slug);
  return { title: item?.title || "Lĩnh vực hoạt động" };
}

export default async function ServiceDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const item = await getServiceBySlug(slug);
  if (!item) notFound();

  const projectCategory = projectCategoryByServiceSlug[slug];
  if (projectCategory) return <CompanyProjectDirectory categoryId={projectCategory} />;

  return <>
    <section className="page-hero"><div className="container"><div className="eyebrow">LĨNH VỰC HOẠT ĐỘNG</div><h1>{item.title}</h1>{item.summary && <p>{item.summary}</p>}</div></section>
    {contentString(item, "coverImageUrl") && <div className="container article-cover"><CmsImage source={contentString(item, "coverImageUrl")} alt={contentString(item, "coverImageAlt") || item.title} sizes="100vw" /></div>}
    <section className="section"><div className="container"><ContentBody html={contentString(item, "bodyHtml")} /></div></section>
  </>;
}
