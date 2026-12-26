import { useSyncExternalStore } from "react";
import { useI18n } from "../i18n";
import { Icon } from "../ui/Icon";

/** Shows the portal without the frame of the browser. */
export function FullScreenButton() {
  const { t } = useI18n();
  // Escape also leaves the full screen, without this button.
  const isFull = useSyncExternalStore(subscribe, () => Boolean(document.fullscreenElement));
  // The browser of an iPhone cannot.
  if (!document.fullscreenEnabled) return null;

  const label = t(isFull ? "Leave the full screen" : "Full screen");
  const toggle = () => (isFull ? document.exitFullscreen() : document.documentElement.requestFullscreen());
  return (
    <button type="button" className="full-screen" aria-label={label} title={label} onClick={toggle}>
      <Icon name={isFull ? "leaveFullScreen" : "fullScreen"} />
    </button>
  );
}

function subscribe(onChange: () => void) {
  document.addEventListener("fullscreenchange", onChange);
  return () => document.removeEventListener("fullscreenchange", onChange);
}
