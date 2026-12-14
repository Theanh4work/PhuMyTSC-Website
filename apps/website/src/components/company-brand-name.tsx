type CompanyBrandNameProps = {
  name?: string;
  className?: string;
};

export function CompanyBrandName({ name = "Công ty CP Xây dựng DV-TM Phú Mỹ", className = "" }: CompanyBrandNameProps) {
  const highlight = "Phú Mỹ";
  const position = name.lastIndexOf(highlight);
  if (position < 0) return <span className={`company-brand-name ${className}`.trim()}>{name}</span>;

  const sourcePrefix = name.slice(0, position).trimEnd();
  const prefix = sourcePrefix.toLocaleLowerCase("vi").includes("công ty cổ phần xây dựng dịch vụ thương mại")
    ? "Công ty CP Xây dựng DV-TM"
    : sourcePrefix;
  const suffix = name.slice(position + highlight.length);
  return <span className={`company-brand-name ${className}`.trim()}>
    <span className="company-brand-prefix">{prefix}</span>
    <span className="company-brand-highlight"><span aria-hidden="true">|</span><strong>{highlight}</strong>{suffix}</span>
  </span>;
}
