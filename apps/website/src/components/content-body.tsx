import sanitizeHtml from "isomorphic-dompurify";

export function ContentBody({ html }: { html: string }) {
  const cleanHtml = sanitizeHtml.sanitize(html || "", {
    USE_PROFILES: { html: true },
    FORBID_TAGS: ["style", "script", "iframe", "object", "embed"],
  });
  return <div className="rich-content" dangerouslySetInnerHTML={{ __html: cleanHtml }} />;
}
