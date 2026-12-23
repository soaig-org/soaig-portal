import { type ReactNode, useState } from "react";
import { useAccount } from "../account/AccountProvider";
import { useSession } from "../api/session";
import { useFleet } from "../fleet/FleetProvider";
import { LANGUAGES, useI18n } from "../i18n";
import { Icon, type IconName } from "../ui/Icon";
import logo from "../ui/soaig-logo-dark.svg";
import { Link } from "./router";
import { applyTheme, savedTheme, THEMES, type Theme } from "./theme";

/** The product and its version, then what belongs to the person who is signed in. */
export function TopBar({ children }: { children: ReactNode }) {
  const { t } = useI18n();
  const { signOut } = useSession();
  const { name } = useAccount();
  const { gateways } = useFleet();
  return (
    <header className="top-bar">
      <div className="brand">
        <Link to={{ page: "fleet" }}>
          <img src={logo} alt="" /> Soaig
        </Link>
        {gateways && (
          <span className="version">
            {t("Control plane")} <strong>{gateways.control_plane_version}</strong>
          </span>
        )}
      </div>
      <div className="preferences">
        <LanguageSelect />
        <ThemeSelect />
        <Link to={{ page: "account" }} title={t("My account")} aria-label={t("My account, {name}", { name })}>
          <Icon name="consumers" /> <span>{name}</span>
        </Link>
        <button type="button" aria-label={t("Sign out")} title={t("Sign out")} onClick={signOut}>
          <Icon name="leave" /> <span>{t("Sign out")}</span>
        </button>
      </div>
      {children}
    </header>
  );
}

function LanguageSelect() {
  const { t, language, setLanguage } = useI18n();
  return (
    <Preference
      icon="language"
      label={t("Language")}
      options={LANGUAGES}
      value={language}
      onChange={setLanguage}
    />
  );
}

const THEME_LABELS: Record<Theme, string> = {
  system: "System theme",
  light: "Light theme",
  dark: "Dark theme",
};

function ThemeSelect() {
  const { t } = useI18n();
  const [theme, setTheme] = useState(savedTheme);
  const change = (next: Theme) => {
    applyTheme(next);
    setTheme(next);
  };
  const options = Object.fromEntries(THEMES.map((option) => [option, t(THEME_LABELS[option])]));
  return <Preference icon="theme" label={t("Theme")} options={options} value={theme} onChange={change} />;
}

interface PreferenceProps<Value extends string> {
  icon: IconName;
  label: string;
  options: Record<string, string>;
  value: Value;
  onChange(value: Value): void;
}

/** In a small window, only the icon shows: the list lies on it, transparent. */
function Preference<Value extends string>({ icon, label, options, value, onChange }: PreferenceProps<Value>) {
  return (
    <div className="preference" title={label}>
      <Icon name={icon} />
      <select aria-label={label} value={value} onChange={(e) => onChange(e.target.value as Value)}>
        {Object.entries(options).map(([option, text]) => (
          <option key={option} value={option}>
            {text}
          </option>
        ))}
      </select>
    </div>
  );
}
