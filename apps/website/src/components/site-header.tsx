"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useState } from "react";
import type { MenuItem, SiteContent } from "@/lib/types";
import { contentString } from "@/lib/types";
import { CompanyBrandName } from "@/components/company-brand-name";

function internalHref(href?: string) {
  if (!href || href === "#") return "/";
  if (href.startsWith("/") || /^(https?:|mailto:|tel:)/i.test(href)) return href;
  return `/${href.replace(/^\/+/, "")}`;
}

export function SiteHeader({ menu, company }: { menu: MenuItem[]; company: SiteContent | null }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const pathname = usePathname();
  const email = contentString(company, "email");
  const phone = contentString(company, "phone");
  const brandName = contentString(company, "brandName") || company?.title || "";
  const hasContactMenuItem = menu.some((item) => internalHref(item.content.href).replace(/\/$/, "") === "/lien-he");
  return (
    <>
      {(email || phone) && <div className="topbar"><div className="container topbar-inner"><span>{email && <>✉ {email}</>}{email && phone && " · "}{phone && <>☎ {phone}</>}</span><CompanyBrandName name={brandName} className="topbar-company" /></div></div>}
      <header className="site-header"><div className="container header-inner">
        <Link className="brand" href="/" aria-label="Phú Mỹ TSC - Trang chủ"><Image className="brand-logo" src="/logo-phumy-tsc.png" alt="Phú Mỹ TSC Corp" width={255} height={190} priority unoptimized /></Link>
        <button className="mobile-menu-toggle" type="button" aria-label={menuOpen ? "Đóng điều hướng" : "Mở điều hướng"} aria-expanded={menuOpen} onClick={() => setMenuOpen((open) => !open)}>{menuOpen ? "×" : "☰"}</button>
        <nav className={`main-nav${menuOpen ? " mobile-open" : ""}`} aria-label="Điều hướng chính">
          {menu.map((item) => {
            const href = internalHref(item.content.href);
            const active = href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
            const isContact = href.replace(/\/$/, "") === "/lien-he";
            return <Link className={`nav-item${active ? " active" : ""}${isContact ? " nav-contact" : ""}`} key={item.id} href={href} aria-current={active ? "page" : undefined} onClick={() => setMenuOpen(false)}>{item.title}{isContact && <span className="nav-contact-arrow" aria-hidden="true">↗</span>}</Link>;
          })}
        </nav>
        {!hasContactMenuItem && <Link className="button button-orange header-cta" href="/lien-he" onClick={() => setMenuOpen(false)}>LIÊN HỆ <span aria-hidden="true">↗</span></Link>}
      </div></header>
    </>
  );
}
