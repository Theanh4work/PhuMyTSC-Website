"use client";

import { useEffect, useState } from "react";

function ArrowUpIcon() {
  return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19V5m-7 7 7-7 7 7" /></svg>;
}

export function FloatingActions() {
  const [showScrollTop, setShowScrollTop] = useState(false);

  useEffect(() => {
    const updateVisibility = () => setShowScrollTop(window.scrollY > 360);
    updateVisibility();
    window.addEventListener("scroll", updateVisibility, { passive: true });
    return () => window.removeEventListener("scroll", updateVisibility);
  }, []);

  function scrollToTop() {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      window.scrollTo(0, 0);
      return;
    }
    const startingPosition = window.scrollY;
    const startedAt = performance.now();
    const duration = 1200;
    const animate = (now: number) => {
      const progress = Math.min((now - startedAt) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      window.scrollTo(0, Math.round(startingPosition * (1 - eased)));
      if (progress < 1) requestAnimationFrame(animate);
    };
    requestAnimationFrame(animate);
  }

  return <>
    <div className="floating-contact-actions" aria-label="Thông tin liên hệ sẽ được cập nhật">
      <button className="floating-contact-button messenger" type="button" disabled title="Messenger — sẽ bổ sung sau" aria-label="Messenger, thông tin liên hệ sẽ bổ sung sau">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.6c-5.4 0-9.4 3.7-9.4 8.8 0 2.6 1.1 4.9 3.1 6.4v3.6l3.4-1.9c.9.3 1.9.5 2.9.5 5.4 0 9.4-3.7 9.4-8.7S17.4 2.6 12 2.6Z"/><path d="m6.9 14.3 4-4.3 2.7 2.1 3.5-2.1-4 4.3-2.7-2.1-3.5 2.1Z"/></svg>
      </button>
      <button className="floating-contact-button zalo" type="button" disabled title="Zalo — sẽ bổ sung sau" aria-label="Zalo, thông tin liên hệ sẽ bổ sung sau">Zalo</button>
      <button className="floating-contact-button phone" type="button" disabled title="Điện thoại — sẽ bổ sung sau" aria-label="Điện thoại, thông tin liên hệ sẽ bổ sung sau">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7.1 3.2 9.7 7l-1.8 2.2a15 15 0 0 0 6.9 6.9l2.2-1.8 3.8 2.6-.8 3.1a2 2 0 0 1-2.1 1.5A18.9 18.9 0 0 1 2.5 5.9 2 2 0 0 1 4 3.8l3.1-.6Z"/></svg>
      </button>
    </div>
    <button className={`floating-scroll-top${showScrollTop ? " visible" : ""}`} type="button" onClick={scrollToTop} disabled={!showScrollTop} aria-label="Cuộn lên đầu trang" title="Lên đầu trang"><ArrowUpIcon /></button>
  </>;
}
