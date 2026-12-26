import { useEffect } from "react";

/** Names the tab while nobody is signed in: the pages of the portal name it afterwards. */
export function useDoorTitle(title: string) {
  useEffect(() => {
    document.title = `${title} · Soaig`;
  }, [title]);
}
