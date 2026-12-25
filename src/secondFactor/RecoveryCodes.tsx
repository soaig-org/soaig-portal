import { useI18n } from "../i18n";
import { CopyButton } from "../ui/CopyButton";

/** The codes that replace a lost phone. They are only shown here, once. */
export function RecoveryCodes({ codes, onSaved }: { codes: string[]; onSaved(): void }) {
  const { t } = useI18n();
  return (
    <div className="recovery-codes">
      <p>
        {t(
          "Each code replaces your phone once, if you lose it. Keep them in a safe place: nobody will be able to read them again.",
        )}
      </p>
      <ul>
        {codes.map((code) => (
          <li key={code}>
            <code>{code}</code>
          </li>
        ))}
      </ul>
      <div className="actions">
        <CopyButton text={codes.join("\n")} />
        <button type="button" className="button primary" onClick={onSaved}>
          {t("I have saved them")}
        </button>
      </div>
    </div>
  );
}
