import Link from "next/link";

export default function NotFound() {
  return <main className="not-found"><h1>Không tìm thấy nội dung</h1><p>Trang chưa được CMS cấu hình hoặc đường dẫn không tồn tại.</p><Link href="/">Về trang chủ</Link></main>;
}
