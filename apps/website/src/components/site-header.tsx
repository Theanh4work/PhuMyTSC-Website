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
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const [aboutMenuState, setAboutMenuState] = useState({ pathname, open: false });
  const [locationOpen, setLocationOpen] = useState(false);
  const aboutMenuOpen = aboutMenuState.pathname === pathname && aboutMenuState.open;
  const setAboutMenuOpen = (open: boolean) => setAboutMenuState({ pathname, open });
  const email = contentString(company, "email");
  const phone = contentString(company, "phone");
  const headOffice = contentString(company, "headOffice");
  const northernOffice = contentString(company, "hanoiOffice");
  const brandName = contentString(company, "brandName") || company?.title || "";
  const hasContactMenuItem = menu.some((item) => internalHref(item.content.href).replace(/\/$/, "") === "/lien-he");
  return (
    <>
      {(email || phone || headOffice || northernOffice || brandName) && <div className="topbar"><div className="container topbar-inner">
        <div className="topbar-main">
          <span className="topbar-contact">{email && <>✉ {email}</>}{email && phone && " · "}{phone && <>☎ {phone}</>}</span>
          <div className="topbar-brand-actions">
            {brandName && <CompanyBrandName name={brandName} className="topbar-company" />}
            {(headOffice || northernOffice) && <div className={`topbar-location${locationOpen ? " is-open" : ""}`} onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setLocationOpen(false); }}>
              <button className="topbar-location-trigger" type="button" aria-haspopup="true" aria-expanded={locationOpen} onClick={() => setLocationOpen((open) => !open)}>
                <svg aria-hidden="true" viewBox="0 0 24 24" fill="none"><path d="M19 10.2c0 5.1-7 11.1-7 11.1s-7-6-7-11.1a7 7 0 1 1 14 0Z" stroke="currentColor" strokeWidth="1.8"/><circle cx="12" cy="10" r="2.2" stroke="currentColor" strokeWidth="1.8"/></svg>
                <span>Vị trí</span><span className="topbar-location-caret" aria-hidden="true">⌄</span>
              </button>
              <div className="topbar-location-menu" role="menu" aria-label="Chọn địa điểm công ty">
                {headOffice && <a role="menuitem" href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(headOffice)}`} target="_blank" rel="noopener noreferrer" onClick={() => setLocationOpen(false)}><span>Trụ sở chính</span><small>{headOffice}</small><b aria-hidden="true">↗</b></a>}
                {northernOffice && <a role="menuitem" href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(northernOffice)}`} target="_blank" rel="noopener noreferrer" onClick={() => setLocationOpen(false)}><span>Chi nhánh miền Bắc</span><small>{northernOffice}</small><b aria-hidden="true">↗</b></a>}
              </div>
            </div>}
          </div>
        </div>
      </div></div>}
      <header className="site-header"><div className="container header-inner">
        <Link className="brand" href="/" aria-label="Phú Mỹ TSC - Trang chủ"><Image className="brand-logo" src="/logo-phumy-tsc.png" alt="Phú Mỹ TSC Corp" width={255} height={190} priority unoptimized /></Link>
        <button className="mobile-menu-toggle" type="button" aria-label={menuOpen ? "Đóng điều hướng" : "Mở điều hướng"} aria-expanded={menuOpen} onClick={() => setMenuOpen((open) => !open)}>{menuOpen ? "×" : "☰"}</button>
        <nav className={`main-nav${menuOpen ? " mobile-open" : ""}`} aria-label="Điều hướng chính">
          {menu.map((item) => {
            const href = internalHref(item.content.href);
            const active = href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
            const isContact = href.replace(/\/$/, "") === "/lien-he";
            const isAbout = href.replace(/\/$/, "") === "/gioi-thieu";
            const parentLink = <Link key={item.id} className={`nav-item${active ? " active" : ""}${isContact ? " nav-contact" : ""}`} href={href} aria-current={active ? "page" : undefined} onClick={() => { setMenuOpen(false); setAboutMenuOpen(false); }}>{item.title}{isContact && <span className="nav-contact-arrow" aria-hidden="true">↗</span>}</Link>;
            if (isAbout) return <div
              className={`nav-menu-group${active ? " is-active" : ""}${aboutMenuOpen ? " is-open" : ""}`}
              key={item.id}
              onMouseEnter={() => setAboutMenuOpen(true)}
              onMouseLeave={() => setAboutMenuOpen(false)}
              onFocusCapture={() => setAboutMenuOpen(true)}
              onBlurCapture={(event) => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setAboutMenuOpen(false); }}
            >
              {parentLink}
              <div className="nav-dropdown nav-about-dropdown" aria-label="Các trang giới thiệu">
                <Link className="nav-subitem" href="/gioi-thieu/doi-ngu-nhan-su" aria-current={pathname === "/gioi-thieu/doi-ngu-nhan-su" ? "page" : undefined} onClick={(event) => { setMenuOpen(false); setAboutMenuOpen(false); event.currentTarget.blur(); }}>
                  <span>Đội ngũ nhân sự</span><small>Our People</small>
                </Link>
                <Link className="nav-subitem" href="/gioi-thieu/so-do-to-chuc" aria-current={pathname === "/gioi-thieu/so-do-to-chuc" ? "page" : undefined} onClick={(event) => { setMenuOpen(false); setAboutMenuOpen(false); event.currentTarget.blur(); }}>
                  <span>Sơ đồ tổ chức</span><small>Organization Chart</small>
                </Link>
              </div>
            </div>;
            return parentLink;
          })}
        </nav>
        {!hasContactMenuItem && <Link className="button button-orange header-cta" href="/lien-he" onClick={() => setMenuOpen(false)}>LIÊN HỆ <span aria-hidden="true">↗</span></Link>}
      </div></header>
    </>
  );
}
