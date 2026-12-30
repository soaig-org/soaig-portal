import type { ReactNode } from "react";

export type Tone = "good" | "warning" | "critical" | "neutral" | "strong";

interface BadgeProps {
  tone: Tone;
  /** More about it, for those who point at it. */
  title?: string;
  children: ReactNode;
}

export function Badge({ tone, title, children }: BadgeProps) {
  return (
    <span className={`badge ${tone}`} title={title}>
      {children}
    </span>
  );
}
