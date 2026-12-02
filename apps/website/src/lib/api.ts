import "server-only";
import type { Banner, Certificate, ContentPage, MenuItem, NewsDetail, NewsItem } from "@/lib/types";

const apiBase = (process.env.API_BASE_URL || "http://127.0.0.1:8080").replace(/\/$/, "");

async function get<T>(path: string): Promise<T | null> {
  try {
    const response = await fetch(`${apiBase}${path}`, {
      headers: { accept: "application/json" },
      next: { revalidate: 60 },
    });
    if (!response.ok) return null;
    return (await response.json()) as T;
  } catch {
    return null;
  }
}

export async function getMenu() {
  return (await get<MenuItem[]>("/api/v1/site/menu")) ?? [];
}

export async function getNews() {
  return (await get<NewsItem[]>("/api/v1/news")) ?? [];
}

export async function getNewsDetail(id: string) {
  return get<NewsDetail>(`/api/v1/news/${encodeURIComponent(id)}`);
}

export async function getCertificates() {
  return (await get<Certificate[]>("/api/v1/certificates")) ?? [];
}

export async function getBanners() {
  return (await get<Banner[]>("/api/v1/banners")) ?? [];
}

export async function getContentPage(action: string) {
  return get<ContentPage>(`/api/v1/site/pages/${encodeURIComponent(action)}`);
}
