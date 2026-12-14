import type { SiteContent } from "@/lib/types";

const COMBINED_TESTING_SLUG = "thi-nghiem-vat-lieu";
const COMBINED_TESTING_TITLE = "Thí nghiệm & Kiểm định chất lượng";

function isTestingService(item: SiteContent) {
  const title = item.title.toLocaleLowerCase("vi");
  return (title.includes("thí nghiệm") && title.includes("vật liệu")) || title.includes("kiểm định chất lượng");
}

export function mergeTestingServiceCards(items: SiteContent[]) {
  const testingItems = items.filter(isTestingService);
  if (testingItems.length < 2) {
    return items.map((item) => isTestingService(item)
      ? { ...item, slug: COMBINED_TESTING_SLUG, title: COMBINED_TESTING_TITLE }
      : item);
  }

  const primary = testingItems.find((item) => item.slug === COMBINED_TESTING_SLUG)
    ?? testingItems.find((item) => item.title.toLocaleLowerCase("vi").includes("kiểm định") && item.title.toLocaleLowerCase("vi").includes("thí nghiệm"))
    ?? testingItems[0];

  return items.flatMap((item) => {
    if (!isTestingService(item)) return [item];
    if (item.id !== primary.id) return [];
    const summary = testingItems.map((service) => service.summary?.trim()).filter((value): value is string => Boolean(value));
    const uniqueSummary = [...new Set(summary)];
    return [{
      ...primary,
      slug: COMBINED_TESTING_SLUG,
      title: COMBINED_TESTING_TITLE,
      summary: uniqueSummary.length > 1 ? uniqueSummary.join(" ") : primary.summary,
    }];
  });
}
