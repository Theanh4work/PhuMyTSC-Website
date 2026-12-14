type CompanyBrandNameProps = {
  name?: string;
  className?: string;
};

export function CompanyBrandName({ name = "Công ty CP Xây dựng DV-TM Phú Mỹ", className = "" }: CompanyBrandNameProps) {
  const highlight = "Phú Mỹ";
  const position = name.lastIndexOf(highlight);
  if (position < 0) return <span className={`company-brand-name ${className}`.trim()}>{name}</span>;

  return <span className={`company-brand-name ${className}`.trim()}>
    {name.slice(0, position)}<strong>{highlight}</strong>{name.slice(position + highlight.length)}
  </span>;
}
