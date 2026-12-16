import Image from "next/image";
import type { MouseEvent } from "react";
import { resolveCmsImage } from "@/components/cms-image";
import type { Personnel } from "@/data/personnel";

export function PersonnelPortrait({ person, large = false }: { person: Personnel; large?: boolean }) {
  const source = resolveCmsImage(person.imageUrl);
  if (!source) {
    return <div className={`personnel-portrait-placeholder${large ? " is-large" : ""}`} role="img" aria-label={`Ảnh chân dung của ${person.fullName} chưa được cung cấp`}>
      <svg aria-hidden="true" viewBox="0 0 64 64" fill="none"><circle cx="32" cy="22" r="11"/><path d="M11 57c1.6-12 9.5-18 21-18s19.4 6 21 18" strokeWidth="2.5" strokeLinecap="round"/></svg>
      <span>Ảnh chân dung đang cập nhật</span>
    </div>;
  }
  return <div className={`personnel-portrait${large ? " is-large" : ""}`}>
    <Image src={source} alt={person.imageAlt || `Chân dung ${person.fullName}`} fill sizes={large ? "(max-width: 720px) 90vw, 420px" : "(max-width: 720px) 90vw, 320px"} unoptimized />
  </div>;
}

export function PersonnelCard({ person, featured = false, onOpen }: {
  person: Personnel;
  featured?: boolean;
  onOpen: (event: MouseEvent<HTMLButtonElement>) => void;
}) {
  return <article className={`personnel-card${featured ? " is-featured" : ""}`}>
    <div className="personnel-card-photo"><PersonnelPortrait person={person} /></div>
    <div className="personnel-card-copy">
      <h3>{person.fullName}</h3>
      <p className="personnel-position">{person.positionVi}</p>
      <p className="personnel-position-en">{person.positionEn}</p>
      {person.qualification && <p className="personnel-qualification">{person.qualification}</p>}
      {person.departmentLabel && <p className="personnel-department-label">{person.departmentLabel}</p>}
      <button className="personnel-profile-link" type="button" onClick={onOpen} aria-label={`Xem hồ sơ ${person.fullName}`}>
        Xem hồ sơ <span aria-hidden="true">↗</span>
      </button>
    </div>
  </article>;
}
