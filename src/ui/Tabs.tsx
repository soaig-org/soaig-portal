import { Link, type Route } from "../app/router";
import { useI18n } from "../i18n";

interface TabsProps {
  tabs: { label: string; to: Route; isCurrent: boolean }[];
}

/** The parts of a page. Each one has its address: they are links. */
export function Tabs({ tabs }: TabsProps) {
  const { t } = useI18n();
  return (
    <nav className="tabs" aria-label={t("Tabs")}>
      {tabs.map(({ label, to, isCurrent }) => (
        <Link key={label} to={to} aria-current={isCurrent ? "page" : undefined}>
          {label}
        </Link>
      ))}
    </nav>
  );
}
