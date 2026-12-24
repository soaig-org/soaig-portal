import { useI18n } from "../i18n";

/** A bar cannot go past its end: it turns red just before. */
const ALMOST_ALL = 0.9999;

interface UsageProps {
  /** What is used and the limit, in words. */
  text: string;
  /** What the gauge measures, for those who do not see it. */
  label: string;
  /** Used part of the limit: 1 when nothing is left, more when it is passed. */
  share: number;
  /** Share from which the gauge warns. */
  warnsAt: number;
}

/** How much of a limit is used: in words, as a percentage and as a gauge. */
export function Usage({ text, label, share, warnsAt }: UsageProps) {
  const { number } = useI18n();
  return (
    <div className="usage">
      <span>{text}</span>
      {/* Rounded down: 100% means that nothing is left. */}
      <span>{number(Math.floor(share * 100) / 100, { style: "percent" })}</span>
      <meter
        aria-label={label}
        value={Math.min(share, 1)}
        low={Math.min(warnsAt, ALMOST_ALL)}
        high={ALMOST_ALL}
        optimum={0}
      />
    </div>
  );
}
