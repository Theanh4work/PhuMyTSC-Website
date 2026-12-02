import Link from "next/link";

export function SiteFooter() {
  return <footer className="site-footer"><div className="container footer-grid">
    <div><div className="footer-brand">PHU MY TSC</div><p>Đồng hành cùng chất lượng công trình bằng năng lực khảo sát, thí nghiệm và dịch vụ kỹ thuật chuyên ngành.</p></div>
    <div><h2>KHÁM PHÁ</h2><Link href="/ve-chung-toi">Về chúng tôi</Link><Link href="/linh-vuc">Lĩnh vực hoạt động</Link><Link href="/du-an">Dự án</Link></div>
    <div><h2>THÔNG TIN</h2><Link href="/tin-tuc">Tin tức & sự kiện</Link><Link href="/chung-chi">Chứng chỉ</Link><Link href="/tuyen-dung">Tuyển dụng</Link></div>
    <div><h2>LIÊN HỆ</h2><p>740/1 Bình Giã, Vũng Tàu<br />0254 3622 233<br />phumytsc@gmail.com</p></div>
  </div><div className="container copyright">© 2026 PHU MY TSC · ENGINEERING & SERVICES</div></footer>;
}
