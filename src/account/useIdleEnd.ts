import { useEffect, useEffectEvent, useRef } from "react";
import { useApi, useSession } from "../api/session";

const MINUTE = 60_000;
const SIGNS_OF_LIFE = ["pointerdown", "pointermove", "wheel", "keydown", "touchstart"];

/**
 * Ends the session when nobody touches the portal for this long. The control plane cannot
 * tell: the pages ask it for news without anybody. It cannot tell either that somebody fills
 * in a long form, so the portal says it.
 */
export function useIdleEnd(minutes: number | undefined) {
  const { signOut } = useSession();
  const api = useApi();
  const lastUse = useRef(Date.now());
  const isNews = useRef(false);

  const isOver = () => Date.now() - lastUse.current >= (minutes ?? 0) * MINUTE;
  // The machine may have slept: a first move after that is too late.
  const note = useEffectEvent(() => {
    if (isOver()) return;
    lastUse.current = Date.now();
    isNews.current = true;
  });
  const check = useEffectEvent(() => {
    if (isOver()) return signOut({ expired: true });
    if (!isNews.current) return;
    isNews.current = false;
    api.me().catch(() => {});
  });

  useEffect(() => {
    if (!minutes) return;
    lastUse.current = Date.now();
    const timer = setInterval(() => check(), MINUTE);
    const onUse = () => note();
    for (const sign of SIGNS_OF_LIFE) addEventListener(sign, onUse, { passive: true });
    return () => {
      clearInterval(timer);
      for (const sign of SIGNS_OF_LIFE) removeEventListener(sign, onUse);
    };
  }, [minutes]);
}
