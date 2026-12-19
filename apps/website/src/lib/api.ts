import "server-only";
import type { MenuItem, SiteContent } from "@/lib/types";
import snapshotJson from "@/data/site-content.json";

const apiBase = (process.env.API_BASE_URL || "http://127.0.0.1:8080").replace(/\/$/, "");
const staticBuild = process.env.NEXT_STATIC_EXPORT === "true";
type ContentType = "COMPANY" | "PAGE" | "SERVICE" | "PROJECT" | "EQUIPMENT" | "CERTIFICATE" | "PARTNER" | "NEWS" | "JOB" | "MENU";
type PublicSnapshot = Record<ContentType, SiteContent[]>;
const snapshot = snapshotJson as unknown as PublicSnapshot;

function applyProjectVisualOverrides(item: SiteContent): SiteContent {
  if (item.slug !== "cau-cat-lai-ppp") return item;
  const fallbackProject = snapshot.PROJECT.find((candidate) => candidate.slug === item.slug);
  if (!fallbackProject) return item;
  return {
    ...item,
    content: {
      ...item.content,
      coverImageUrl: fallbackProject.content.coverImageUrl,
      coverImageAlt: fallbackProject.content.coverImageAlt,
    },
  };
}

async function get<T>(path: string): Promise<{ available: boolean; data: T | null }> {
  if (staticBuild) return { available: false, data: null };
  try {
    const response = await fetch(`${apiBase}${path}`, {
      headers: { accept: "application/json" },
      next: { revalidate: 60, tags: ["site-content"] },
    });
    if (!response.ok) return { available: response.status === 404, data: null };
    return { available: true, data: (await response.json()) as T };
  } catch {
    return { available: false, data: null };
  }
}

export async function getContent(type: ContentType) {
  const routes: Record<ContentType, string> = {
    COMPANY: "/company", PAGE: "/site/pages", SERVICE: "/services", PROJECT: "/projects",
    EQUIPMENT: "/equipment", CERTIFICATE: "/certificates", PARTNER: "/partners", NEWS: "/news", JOB: "/jobs", MENU: "/site/menu",
  };
  const result = await get<SiteContent[]>(`/api/v1${routes[type]}`);
  const items = result.available ? result.data ?? [] : snapshot[type] ?? [];
  return type === "PROJECT" ? items.map(applyProjectVisualOverrides) : items;
}

export async function getStaticContentParams(type: ContentType, parameterName: "slug" | "id" = "slug") {
  const rows = await getContent(type);
  const params = rows.map((item) => ({ [parameterName]: item.slug }));
  // Next's static export requires one generated route even for an empty dataset.
  // The reserved route resolves to notFound() and is never shown as business content.
  return params.length ? params : [{ [parameterName]: "__no-public-content__" }];
}

export async function getMenu() {
  const items = await getContent("MENU") as MenuItem[];
  return items.sort((left, right) => Number(left.content.sortOrder ?? 999) - Number(right.content.sortOrder ?? 999));
}

export async function getCompany() {
  const items = await getContent("COMPANY");
  const company = items[0] ?? null;
  const fallbackLetter = snapshot.COMPANY[0]?.content.welcomeLetterHtml;
  if (!company) return null;
  return {
    ...company,
    content: {
      ...company.content,
      website: "phumytsc.vn",
      email: "info@phumytsc.vn",
      ...(!company.content.welcomeLetterHtml && typeof fallbackLetter === "string"
        ? { welcomeLetterHtml: fallbackLetter }
        : {}),
    },
  };
}

export async function getContentBySlug(type: "PAGE" | "SERVICE" | "PROJECT" | "EQUIPMENT" | "NEWS" | "JOB", slug: string) {
  const route: Record<typeof type, string> = {
    PAGE: "/site/pages", SERVICE: "/services", PROJECT: "/projects", EQUIPMENT: "/equipment", NEWS: "/news", JOB: "/jobs",
  };
  const result = await get<SiteContent>(`/api/v1${route[type]}/${encodeURIComponent(slug)}`);
  const item = result.available ? result.data : (snapshot[type] ?? []).find((candidate) => candidate.slug === slug) ?? null;
  return item && type === "PROJECT" ? applyProjectVisualOverrides(item) : item;
}
