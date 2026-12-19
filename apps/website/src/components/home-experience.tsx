"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import styles from "./home-experience.module.css";

const experience = [
  { years: 16, label: "Tư vấn quy hoạch – Kiểm định chất lượng – Chứng nhận sự phù hợp" },
  { years: 16, label: "Khảo sát địa chất – Địa hình" },
  { years: 3, label: "Thi công công trình xử lý nền đất yếu" },
] as const;

const formatYears = (value: number) => String(value).padStart(2, "0");

export default function HomeExperience() {
  const sectionRef = useRef<HTMLElement>(null);
  const [counts, setCounts] = useState<number[]>(() => experience.map(({ years }) => years));

  useEffect(() => {
    const section = sectionRef.current;
    if (!section || !("IntersectionObserver" in window)) return;

    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (motion.matches) return;

    let frame = 0;
    const observer = new IntersectionObserver((entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;

      observer.disconnect();
      if (motion.matches) return;

      const start = performance.now();
      setCounts(experience.map(() => 0));

      const step = (now: number) => {
        const progress = Math.min((now - start) / 1400, 1);
        const eased = 1 - Math.pow(1 - progress, 3);
        setCounts(experience.map(({ years }) => Math.floor(years * eased)));
        if (progress < 1) frame = requestAnimationFrame(step);
      };

      frame = requestAnimationFrame(step);
    }, { threshold: 0.2 });

    observer.observe(section);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <section ref={sectionRef} className={styles.section} aria-labelledby="home-experience-heading">
      <div className={styles.inner}>
        <div className={styles.panel}>
          <div className={styles.header}>
            <div>
              <h2 id="home-experience-heading">Kinh nghiệm hoạt động xây dựng</h2>
              <p className={styles.source}>Theo hồ sơ năng lực năm 2026</p>
            </div>
            <Link className={styles.link} href="/gioi-thieu">Giới thiệu công ty ↗</Link>
          </div>

          <ul className={styles.grid}>
            {experience.map(({ years, label }, index) => (
              <li className={styles.item} key={label}>
                <div className={styles.metric}>
                  <span className={styles.number} aria-hidden="true">{formatYears(counts[index])}</span>
                  <span className={styles.unit} aria-hidden="true">năm</span>
                  <span className={styles.srOnly}>{years} năm kinh nghiệm</span>
                </div>
                <p className={styles.label}>{label}</p>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
