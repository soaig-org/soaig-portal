import type { Gateway } from "../api/types";

/** The last report of an offline gateway says nothing of its load. */
export function isSaturated({ state, status }: Gateway): boolean {
  return state !== "offline" && Boolean(status?.saturated);
}
