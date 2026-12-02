import Link from "next/link";
import type { MenuItem } from "@/lib/types";

function internalHref(href: string) {
  if (!href || href === "#") return "/";
  if (href.startsWith("/")) return href;
  if (/^(https?:|mailto:|tel:)/i.test(href)) return href;
  return `/${href.replace(/^\/+/, "")}`;
}

export function SiteHeader({ menu }: { menu: MenuItem[] }) {
  const activeMenu = menu.length ? menu : [
    { id: -1, label: "Trang chủ", href: "/", children: [] },
    { id: -2, label: "Về chúng tôi", href: "/ve-chung-toi", children: [] },
    { id: -3, label: "Lĩnh vực", href: "/linh-vuc", children: [] },
    { id: -4, label: "Dự án", href: "/du-an", children: [] },
    { id: -5, label: "Tin tức", href: "/tin-tuc", children: [] },
    { id: -6, label: "Chứng chỉ", href: "/chung-chi", children: [] },
    { id: -7, label: "Đối tác", href: "/doi-tac", children: [] },
    { id: -8, label: "Tuyển dụng", href: "/tuyen-dung", children: [] },
  ];
  return (
    <>
      <div className="topbar"><div className="container topbar-inner"><span>✉ phumytsc@gmail.com · ☎ 0254 3622 233</span><span>VŨNG TÀU · ENGINEERING & TECHNICAL SERVICES</span></div></div>
      <header className="site-header"><div className="container header-inner">
        <Link className="brand" href="/"><span className="brand-mark">PM</span><span>PHU MY TSC<small>ENGINEERING & SERVICES</small></span></Link>
        <nav className="main-nav" aria-label="Điều hướng chính">
          {activeMenu.map((item) => <div className="nav-item" key={item.id}>
            <Link href={internalHref(item.href)}>{item.label}</Link>
            {item.children.length > 0 && <div className="nav-dropdown">{item.children.map((child) => <Link key={child.id} href={internalHref(child.href)}>{child.label}</Link>)}</div>}
          </div>)}
        </nav>
        <Link className="button button-orange header-cta" href="/lien-he">LIÊN HỆ NGAY ↗</Link>
      </div></header>
    </>
  );
}
