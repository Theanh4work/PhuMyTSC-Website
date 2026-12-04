"use client";

export const PAGE_SIZE = 6;

export function ContentPagination({
  page,
  pageCount,
  totalItems,
  pageSize = PAGE_SIZE,
  onPageChange,
}: {
  page: number;
  pageCount: number;
  totalItems: number;
  pageSize?: number;
  onPageChange: (page: number) => void;
}) {
  if (totalItems <= pageSize) return null;
  const firstItem = (page - 1) * pageSize + 1;
  const lastItem = Math.min(page * pageSize, totalItems);
  return <nav className="content-pagination" aria-label="Phân trang danh sách">
    <button type="button" onClick={() => onPageChange(page - 1)} disabled={page <= 1}>← Trước</button>
    <span aria-live="polite">Trang <strong>{page}</strong> / {pageCount} · Hiển thị {firstItem}–{lastItem} trên {totalItems}</span>
    <button type="button" onClick={() => onPageChange(page + 1)} disabled={page >= pageCount}>Tiếp →</button>
  </nav>;
}
