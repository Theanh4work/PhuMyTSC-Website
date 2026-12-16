"use client";

import Image from "next/image";
import { createPortal } from "react-dom";
import { useEffect, useRef, useState } from "react";
import { resolveCmsImage } from "@/components/cms-image";

export type PreviewImage = { src: string; alt?: string; caption?: string };

export function DocumentPreviewGallery({ title, images, mode = "grid", documentUrl }: {
  title: string;
  images: PreviewImage[];
  mode?: "grid" | "document";
  documentUrl?: string;
}) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const activeImage = activeIndex === null ? null : images[activeIndex];
  const imageSrc = (image: PreviewImage) => image.src.startsWith("/") ? image.src : resolveCmsImage(image.src);

  useEffect(() => {
    if (activeIndex === null) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setActiveIndex(null);
        window.setTimeout(() => triggerRef.current?.focus(), 0);
      }
      if (event.key === "ArrowRight") setActiveIndex((current) => current === null ? 0 : (current + 1) % images.length);
      if (event.key === "ArrowLeft") setActiveIndex((current) => current === null ? 0 : (current - 1 + images.length) % images.length);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [activeIndex, images.length]);

  if (!images.length) return null;

  const open = (index: number, trigger: HTMLButtonElement) => {
    triggerRef.current = trigger;
    setActiveIndex(index);
  };
  const close = () => {
    setActiveIndex(null);
    window.setTimeout(() => triggerRef.current?.focus(), 0);
  };
  const move = (direction: number) => setActiveIndex((current) => current === null ? 0 : (current + direction + images.length) % images.length);

  return <>
    {mode === "document" ? <div className="document-preview-gallery">
      <button className="document-preview-cover" type="button" onClick={(event) => open(0, event.currentTarget)} aria-label={`Xem tài liệu ${title}`}>
        {imageSrc(images[0]) ? <Image src={imageSrc(images[0])!} alt={images[0].alt || title} fill sizes="(max-width: 700px) 100vw, 360px" unoptimized /> : <span>Chưa có ảnh xem trước</span>}
        <span className="document-preview-cover-action">XEM {images.length} TRANG ↗</span>
      </button>
      {images.length > 1 && <div className="document-preview-thumbnails" aria-label={`Chọn trang xem trước của ${title}`}>
        {images.map((image, index) => <button type="button" className="document-preview-thumb" key={`${image.src}-${index}`} onClick={(event) => open(index, event.currentTarget)} aria-label={`Xem trang ${index + 1}`}>
          {imageSrc(image) && <Image src={imageSrc(image)!} alt={image.alt || `${title} — trang ${index + 1}`} width={68} height={96} loading="lazy" unoptimized />}
          <span>{index + 1}</span>
        </button>)}
      </div>}
    </div> : <div className="content-gallery-grid">
      {images.map((image, index) => <figure className="content-gallery-item" key={`${image.src}-${index}`}>
        <button className="content-gallery-image preview-image-button" type="button" onClick={(event) => open(index, event.currentTarget)} aria-label={`Xem ảnh ${index + 1} của ${title}`}>
          {imageSrc(image) ? <Image src={imageSrc(image)!} alt={image.alt || title} fill sizes="(max-width: 700px) 100vw, 50vw" unoptimized /> : <span>Ảnh đang cập nhật</span>}
          <span className="preview-image-hint">XEM ẢNH ↗</span>
        </button>
        {image.caption && <figcaption>{image.caption}</figcaption>}
      </figure>)}
    </div>}

    {activeImage && activeIndex !== null && typeof document !== "undefined" && createPortal(<div className="document-preview-backdrop" onClick={(event) => { if (event.target === event.currentTarget) close(); }}>
      <section className="document-preview-modal" role="dialog" aria-modal="true" aria-label={`Xem ${title}`}>
        <header className="document-preview-header">
          <div><h2>{title}</h2><p>{activeImage.caption || `Trang ${activeIndex + 1} / ${images.length}`}</p></div>
          {documentUrl && <a className="document-preview-download" href={documentUrl} target="_blank" rel="noreferrer">TẢI PDF ↗</a>}
          <button className="document-preview-close" type="button" onClick={close} aria-label="Đóng xem trước">×</button>
        </header>
        <div className={`document-preview-stage${images.length === 1 ? " single-page" : ""}`}>
          {images.length > 1 && <button className="document-preview-nav previous" type="button" onClick={() => move(-1)} aria-label="Trang trước">‹</button>}
          <div className="document-preview-page">
            {imageSrc(activeImage) ? <Image src={imageSrc(activeImage)!} alt={activeImage.alt || `${title} — trang ${activeIndex + 1}`} fill sizes="90vw" unoptimized priority /> : <span>Ảnh đang cập nhật</span>}
          </div>
          {images.length > 1 && <button className="document-preview-nav next" type="button" onClick={() => move(1)} aria-label="Trang tiếp theo">›</button>}
        </div>
        <footer className="document-preview-footer">
          <span>{activeIndex + 1} / {images.length}</span>
          {images.length > 1 && <div className="document-preview-modal-thumbnails" aria-label="Danh sách các trang">
            {images.map((image, index) => <button type="button" className={index === activeIndex ? "selected" : ""} key={`${image.src}-modal-${index}`} onClick={() => setActiveIndex(index)} aria-label={`Đến trang ${index + 1}`} aria-current={index === activeIndex ? "page" : undefined}>
              {imageSrc(image) && <Image src={imageSrc(image)!} alt="" width={54} height={76} loading="lazy" unoptimized />}
            </button>)}
          </div>}
        </footer>
      </section>
    </div>, document.body)}
  </>;
}
