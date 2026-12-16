"use client";

import { useEffect, useRef } from "react";
import type { RefObject } from "react";
import type { Personnel } from "@/data/personnel";
import { PersonnelPortrait } from "@/components/personnel-card";

export function PersonnelProfileDialog({ person, onClose, returnFocusRef }: {
  person: Personnel | null;
  onClose: () => void;
  returnFocusRef: RefObject<HTMLElement | SVGElement | null>;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!person || !dialog) return;
    const previousOverflow = document.body.style.overflow;
    const returnTarget = returnFocusRef.current;
    if (!dialog.open) dialog.showModal();
    document.body.style.overflow = "hidden";
    closeButtonRef.current?.focus();
    return () => {
      if (dialog.open) dialog.close();
      document.body.style.overflow = previousOverflow;
      returnTarget?.focus();
    };
  }, [person, returnFocusRef]);

  if (!person) return null;
  const education = person.education.filter(Boolean);
  const certificates = person.certificates.filter(Boolean);

  return <dialog ref={dialogRef} className="personnel-dialog" aria-labelledby="personnel-dialog-title" onCancel={(event) => { event.preventDefault(); onClose(); }} onClick={(event) => { if (event.target === event.currentTarget) onClose(); }}>
    <div className="personnel-dialog-inner">
      <button ref={closeButtonRef} className="personnel-dialog-close" type="button" onClick={onClose} aria-label="Đóng hồ sơ">×</button>
      <div className="personnel-dialog-photo"><PersonnelPortrait person={person} large /></div>
      <div className="personnel-dialog-copy">
        <p className="eyebrow">HỒ SƠ NHÂN SỰ</p>
        <h2 id="personnel-dialog-title">{person.fullName}</h2>
        <p className="personnel-dialog-position">{person.positionVi}</p>
        <p className="personnel-position-en">{person.positionEn}</p>
        {person.qualification && <section><h3>Trình độ chuyên môn</h3><p>{person.qualification}</p></section>}
        {education.length > 0 && <section><h3>Đào tạo</h3><ul>{education.map((item) => <li key={item}>{item}</li>)}</ul></section>}
        {certificates.length > 0 && <section><h3>Chứng chỉ chuyên môn</h3><ul>{certificates.map((item) => <li key={item}>{item}</li>)}</ul></section>}
      </div>
    </div>
  </dialog>;
}
