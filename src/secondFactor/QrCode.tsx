import { encode } from "uqr";
import { useI18n } from "../i18n";

/** Modules of white around the code, without which some phones do not find it. */
const BORDER = 4;

/** A text for the camera of a phone. Dark on white in both themes: not every reader takes the opposite. */
export function QrCode({ text }: { text: string }) {
  const { t } = useI18n();
  const { size, data } = encode(text, { border: BORDER });
  const path = data
    .flatMap((row, y) => row.map((isDark, x) => (isDark ? `M${x} ${y}h1v1h-1z` : "")))
    .join("");
  return (
    <svg className="qr-code" viewBox={`0 0 ${size} ${size}`} role="img" aria-label={t("QR code")}>
      <path d={path} shapeRendering="crispEdges" />
    </svg>
  );
}
