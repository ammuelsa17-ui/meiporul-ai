import React from "react";

export function BrandMark({ className = "h-8 w-8" }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 40 40"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <rect width="40" height="40" rx="10" fill="#0B192C" />
      <path
        d="M11 28V14L20 9L29 14V28"
        stroke="#087F8C"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="20" cy="18" r="3" fill="#D97706" />
      <path
        d="M14 25H26"
        stroke="#F7F8FA"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <circle cx="11" cy="28" r="2" fill="#F7F8FA" />
      <circle cx="29" cy="28" r="2" fill="#F7F8FA" />
    </svg>
  );
}

export function BrandLogo({
  compact = false,
  subtitle,
}: {
  compact?: boolean;
  subtitle?: string;
}) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <BrandMark className="h-8 w-8 shrink-0" />
      {!compact && (
        <span className="flex flex-col leading-tight">
          <span className="text-sm font-bold tracking-tight text-[var(--text-primary)]">
            MEIPORUL AI{" "}
            <span className="font-semibold text-[var(--action-primary)]">
              மெய்ப்பொருள்
            </span>
          </span>
          {subtitle && (
            <span className="text-[11px] font-medium text-[var(--text-muted)]">
              {subtitle}
            </span>
          )}
        </span>
      )}
    </span>
  );
}
