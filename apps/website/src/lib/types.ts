export type MenuItem = {
  id: number;
  label: string;
  href: string;
  children: MenuItem[];
};

export type NewsItem = {
  id: number;
  title: string;
  summary: string;
  publishedAt: string | null;
  category: string | null;
  imageUrl: string | null;
};

export type NewsDetail = NewsItem & { bodyHtml: string };

export type Certificate = {
  id: number;
  name: string;
  issuer: string | null;
  description: string | null;
  imageUrl: string | null;
};

export type Banner = { id: number; title: string; description: string | null; imageUrl: string | null; href: string | null };

export type ContentPage = {
  action: string;
  title: string;
  items: Array<{ id: number; title: string; summary: string; bodyHtml: string; imageUrl: string | null }>;
};
