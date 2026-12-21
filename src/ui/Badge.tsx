import type { ReactNode } from "react";

export type Tone = "good" | "warning" | "critical" | "neutral";

export function Badge({ tone, children }: { tone: Tone; children: ReactNode }) {
  return <span className={`badge ${tone}`}>{children}</span>;
}
