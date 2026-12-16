export type ContentData = Record<string, unknown>;

export type SiteContent = {
  id: number;
  contentType: string;
  slug: string;
  title: string;
  summary: string | null;
  content: ContentData;
  status: "DRAFT" | "PUBLISHED" | "ARCHIVED";
  verificationStatus: "PENDING" | "VERIFIED" | "REJECTED";
  visibility: "PUBLIC" | "INTERNAL";
  publishedAt: string | null;
};

export type MenuItem = SiteContent & { content: ContentData & { href?: string; sortOrder?: number } };

export function contentString(item: SiteContent | null | undefined, key: string): string {
  const value = item?.content?.[key];
  return typeof value === "string" ? value : "";
}

export function contentNumber(item: SiteContent | null | undefined, key: string): number | null {
  const value = item?.content?.[key];
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

export function isInternalPublicationNote(value: string | null | undefined): boolean {
  const normalized = value?.toLocaleLowerCase("vi") ?? "";
  return normalized.includes("cần công ty xác nhận trước khi công bố")
    || normalized.includes("ghi chú nội bộ")
    || normalized.includes("chưa được phê duyệt để công bố");
}
