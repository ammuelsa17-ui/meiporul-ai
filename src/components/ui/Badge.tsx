import React from "react";
import { cn } from "@/lib/cn";

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: "default" | "teal" | "amber" | "info" | "outline";
}

export function Badge({
  variant = "default",
  className,
  ...props
}: BadgeProps) {
  const styles: Record<NonNullable<BadgeProps["variant"]>, string> = {
    default: "bg-[var(--bg-subtle)] text-[var(--text-secondary)] border border-[var(--border-subtle)]",
    teal: "bg-[var(--status-info-bg)] text-[var(--status-info-text)] border border-[var(--action-primary)]/30",
    amber:
      "bg-[var(--status-warning-bg)] text-[var(--status-warning-text)] border border-[var(--status-warning-border)]",
    info: "bg-[var(--status-info-bg)] text-[var(--status-info-text)] border border-[var(--status-info-border)]",
    outline:
      "border border-[var(--border-default)] bg-[var(--bg-surface)] text-[var(--text-secondary)]",
  };

  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-[var(--radius-sm)] px-2 py-0.5 text-[11px] font-semibold tracking-wide",
        styles[variant],
        className
      )}
      {...props}
    />
  );
}
