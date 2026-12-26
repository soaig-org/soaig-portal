import { type InputHTMLAttributes, type KeyboardEvent, useEffect, useRef, useState } from "react";
import { useI18n } from "../i18n";
import { Icon } from "../ui/Icon";

export interface ListInputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "value" | "onChange"> {
  value: string[];
  onChange(value: string[] | undefined): void;
  /** Corrects what is typed, such as its case. */
  normalize?(text: string): string;
  /** What to show for an item, the item itself by default. */
  describe?(item: string): string;
}

const asIs = (text: string) => text;

/** Tells whether the main button of the mouse is held down, anywhere in the page. */
function useIsPressed() {
  const isPressed = useRef(false);
  useEffect(() => {
    const press = (event: MouseEvent) => {
      isPressed.current = event.button === 0;
    };
    const release = () => {
      isPressed.current = false;
    };
    window.addEventListener("mousedown", press, true);
    window.addEventListener("mouseup", release, true);
    return () => {
      window.removeEventListener("mousedown", press, true);
      window.removeEventListener("mouseup", release, true);
    };
  }, []);
  return isPressed;
}

/** Edits a list of short texts. Enter, a comma or leaving the field adds what was typed. */
export function ListInput({
  value,
  onChange,
  required,
  normalize = asIs,
  describe = asIs,
  ...attributes
}: ListInputProps) {
  const { t } = useI18n();
  const [draft, setDraft] = useState("");
  const isPressed = useIsPressed();
  const input = useRef<HTMLInputElement>(null);

  const change = (next: string[]) => onChange(next.length > 0 ? next : undefined);

  const add = () => {
    const added = draft
      .split(/[\s,]+/)
      .filter((item, i, all) => item && !value.includes(item) && all.indexOf(item) === i);
    if (added.length > 0) change([...value, ...added]);
    setDraft("");
  };

  // A new item can move the button being pressed away from the mouse, which loses the click: wait for the release.
  const onBlur = () => {
    if (isPressed.current) window.addEventListener("mouseup", add, { once: true });
    else add();
  };

  const onKeyDown = (event: KeyboardEvent) => {
    if ((event.key === "Enter" && draft) || event.key === ",") {
      event.preventDefault();
      add();
    } else if (event.key === "Backspace" && !draft && value.length > 0) {
      change(value.slice(0, -1));
    }
  };

  return (
    <div className="list-input">
      {value.map((item) => (
        <span key={item} className="chip">
          {describe(item)}
          <button
            type="button"
            aria-label={t("Remove {name}", { name: describe(item) })}
            onClick={() => {
              // This button goes with its item: the focus must not be lost.
              input.current?.focus();
              change(value.filter((other) => other !== item));
            }}
          >
            <Icon name="close" />
          </button>
        </span>
      ))}
      <input
        {...attributes}
        ref={input}
        type="text"
        autoComplete="off"
        spellCheck={false}
        required={required && value.length === 0}
        value={draft}
        onChange={(e) => setDraft(normalize(e.target.value))}
        onKeyDown={onKeyDown}
        onBlur={onBlur}
      />
    </div>
  );
}
