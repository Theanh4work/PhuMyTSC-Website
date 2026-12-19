import type { MetadataRoute } from "next";
import { getContent } from "@/lib/api";
import type { SiteContent } from "@/lib/types";
import { SITE_ORIGIN } from "@/lib/site-seo";

export const dynamic = "force-static";

const staticPaths = [
  "/",
  "/gioi-thieu",
  "/gioi-thieu/doi-ngu-nhan-su",
  "/gioi-thieu/so-do-to-chuc",
  "/linh-vuc-hoat-dong",
  "/du-an",
  "/nang-luc-thiet-bi",
  "/chung-chi-phap-ly",
  "/tin-tuc",
  "/tuyen-dung",
  "/lien-he",
  "/tai-ho-so-nang-luc",
];

function isPubliclyIndexable(item: SiteContent) {
  return item.status === "PUBLISHED" && item.visibility === "PUBLIC" && item.verificationStatus === "VERIFIED";
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [services, projects, equipment, news, jobs] = await Promise.all([
    getContent("SERVICE"),
    getContent("PROJECT"),
    getContent("EQUIPMENT"),
    getContent("NEWS"),
    getContent("JOB"),
  ]);

  const dynamicPaths = [
    ...services.filter(isPubliclyIndexable).map((item) => `/linh-vuc-hoat-dong/${item.slug}`),
    ...projects.filter(isPubliclyIndexable).map((item) => `/du-an/${item.slug}`),
    ...equipment.filter(isPubliclyIndexable).map((item) => `/nang-luc-thiet-bi/${item.slug}`),
    ...news.filter(isPubliclyIndexable).map((item) => `/tin-tuc/${item.slug}`),
    ...jobs.filter(isPubliclyIndexable).map((item) => `/tuyen-dung/${item.slug}`),
  ];

  return [...new Set([...staticPaths, ...dynamicPaths])].map((path) => ({
    url: `${SITE_ORIGIN}${path === "/" ? "" : path}`,
    changeFrequency: path === "/" ? "weekly" : "monthly",
    priority: path === "/" ? 1 : staticPaths.includes(path) ? 0.7 : 0.6,
  }));
}
