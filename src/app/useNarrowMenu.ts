import { useEffect, useState } from "react";

const MENU_KEY = "soaig.menu";
const NARROW = "narrow";

/** Whether the menu only shows its icons. The browser remembers it. */
export function useNarrowMenu() {
  const [narrow, setNarrow] = useState(() => localStorage.getItem(MENU_KEY) === NARROW);
  useEffect(() => localStorage.setItem(MENU_KEY, narrow ? NARROW : "wide"), [narrow]);
  return [narrow, setNarrow] as const;
}
