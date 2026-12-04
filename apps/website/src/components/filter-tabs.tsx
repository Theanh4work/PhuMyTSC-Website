"use client";

export function FilterTabs({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: string[];
  value: string;
  onChange: (value: string) => void;
}) {
  return <div className="filter-tabs" role="group" aria-label={label}>
    {options.map((option) => <button
      className={`filter-tab${value === option ? " selected" : ""}`}
      key={option}
      type="button"
      aria-pressed={value === option}
      onClick={() => onChange(option)}
    >{option}</button>)}
  </div>;
}
