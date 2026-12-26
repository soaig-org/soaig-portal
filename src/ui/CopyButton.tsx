import { useEffect, useState } from "react";
import { useI18n } from "../i18n";
import { Icon } from "./Icon";

interface CopyButtonProps {
  text: string;
  /** "Copy" by default. */
  label?: string;
  /** For a text that is not in the page: nobody could select it. */
  onFailure?(): void;
}

export function CopyButton({ text, label, onFailure }: CopyButtonProps) {
  const { t } = useI18n();
  const [result, setResult] = useState<"copied" | "failed">();

  useEffect(() => {
    if (!result) return;
    const timer = setTimeout(() => setResult(undefined), 2000);
    return () => clearTimeout(timer);
  }, [result]);

  const copy = async () => {
    try {
      // Browsers only offer the clipboard over HTTPS and on localhost.
      await navigator.clipboard.writeText(text);
      setResult("copied");
    } catch {
      if (onFailure) onFailure();
      else setResult("failed");
    }
  };

  const outcomes = { copied: t("Copied"), failed: t("Select the text to copy it") };
  return (
    <button type="button" className="button small" onClick={copy}>
      <Icon name="copy" /> <span aria-live="polite">{result ? outcomes[result] : (label ?? t("Copy"))}</span>
    </button>
  );
}
