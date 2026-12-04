import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

export const socialPreviewSize = { width: 1200, height: 630 } as const;

export async function createSocialPreviewImage() {
  const [photo, logo] = await Promise.all([
    readFile(join(process.cwd(), "public/social-preview-fieldwork.jpg")),
    readFile(join(process.cwd(), "public/logo-phumy-tsc.png")),
  ]);
  const photoSrc = `data:image/jpeg;base64,${photo.toString("base64")}`;
  const logoSrc = `data:image/png;base64,${logo.toString("base64")}`;

  return new ImageResponse(
    <div style={{ width: "100%", height: "100%", display: "flex", position: "relative", overflow: "hidden", background: "#0b1725", color: "#fff", fontFamily: "Arial, sans-serif" }}>
      <img src={photoSrc} alt="Đội ngũ Phú Mỹ TSC thực hiện khảo sát địa chất" style={{ position: "absolute", top: 0, right: 0, width: 730, height: 630, objectFit: "cover", objectPosition: "center" }} />
      <div style={{ position: "absolute", top: 0, left: 0, width: 795, height: 630, background: "linear-gradient(90deg, #0b1725 0%, #0b1725 51%, rgba(11,23,37,.91) 67%, rgba(11,23,37,0) 100%)" }} />
      <div style={{ position: "absolute", top: 42, right: 42, width: 660, height: 546, border: "1px solid rgba(242,139,50,.58)" }} />
      <div style={{ position: "absolute", left: 68, top: 56, width: 485, height: 520, display: "flex", flexDirection: "column", alignItems: "flex-start" }}>
        <div style={{ width: 78, height: 60, padding: 5, borderRadius: 4, background: "#fff", display: "flex", alignItems: "center", justifyContent: "center" }}>
          <img src={logoSrc} alt="Logo Phú Mỹ TSC" style={{ width: 68, height: 50, objectFit: "contain" }} />
        </div>
        <div style={{ marginTop: 23, width: 46, height: 3, background: "#f28b32" }} />
        <div style={{ marginTop: 19, color: "#f5a04f", fontSize: 15, fontWeight: 700, letterSpacing: 2.2, lineHeight: 1.3 }}>
          KHẢO SÁT · THÍ NGHIỆM · TƯ VẤN
        </div>
        <div style={{ marginTop: 14, display: "flex", flexDirection: "column", color: "#fff", fontSize: 35, fontWeight: 700, letterSpacing: -0.7, lineHeight: 1.17 }}>
          <span>CÔNG TY CỔ PHẦN</span>
          <span>XÂY DỰNG DỊCH VỤ</span>
          <span>THƯƠNG MẠI PHÚ MỸ</span>
        </div>
        <div style={{ marginTop: 13, maxWidth: 425, color: "#cbd5df", fontSize: 17, lineHeight: 1.45 }}>
          Khảo sát xây dựng, thí nghiệm chuyên ngành và tư vấn kỹ thuật công trình.
        </div>
        <div style={{ marginTop: 20, padding: "12px 18px", display: "flex", alignItems: "center", background: "#f28b32", color: "#101f32", fontSize: 14, fontWeight: 700, letterSpacing: 0.6 }}>
          KHÁM PHÁ NĂNG LỰC&nbsp; ↗
        </div>
        <div style={{ position: "absolute", left: 0, bottom: 0, color: "#aebbc9", fontSize: 12, fontWeight: 700, letterSpacing: 1.8 }}>
          PHUMYTSC.VN
        </div>
      </div>
    </div>,
    { ...socialPreviewSize },
  );
}
