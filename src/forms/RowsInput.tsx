import { type ReactNode, useRef, useState } from "react";
import type { JsonSchema } from "../api/types";
import { useI18n } from "../i18n";
import { Icon } from "../ui/Icon";
import { PropertyFields } from "./SchemaField";
import { emptyValue, joinPath, readChoice, widgetOf } from "./schema";

const MAX_FIELDS_SIDE_BY_SIDE = 3;

interface RowsInputProps {
  /** Schema of one row. */
  items: JsonSchema;
  value: unknown[];
  onChange(value: unknown[]): void;
  path: string;
}

/** Edits a list of objects, such as the targets of an upstream. Their order may count, as for providers. */
export function RowsInput({ items, value, onChange, path }: RowsInputProps) {
  const { t } = useI18n();
  const nextId = useRef(value.length);
  // Some fields have a state of their own: it must follow its row.
  const [ids, setIds] = useState(() => value.map((_, index) => index));

  const addButton = useRef<HTMLButtonElement>(null);

  const remove = (index: number) => {
    // The button that was pressed goes with its row: the focus must not be lost.
    addButton.current?.focus();
    setIds(ids.toSpliced(index, 1));
    onChange(value.toSpliced(index, 1));
  };
  const moveUp = (index: number) => {
    setIds(movedUp(ids, index));
    onChange(movedUp(value, index));
  };
  const add = () => {
    setIds([...ids, nextId.current++]);
    onChange([...value, emptyValue(items)]);
  };

  return (
    <div className="rows">
      {value.map((row, index) => (
        <Row
          key={ids[index]}
          items={items}
          row={row}
          number={index + 1}
          onRemove={() => remove(index)}
          onMoveUp={index > 0 ? () => moveUp(index) : undefined}
        >
          <PropertyFields
            schema={items}
            value={row}
            onChange={(next) => onChange(value.with(index, next))}
            path={joinPath(path, index)}
          />
        </Row>
      ))}
      <button ref={addButton} type="button" className="button small" onClick={add}>
        <Icon name="plus" /> {t("Add")}
      </button>
    </div>
  );
}

const movedUp = <T,>(list: T[], index: number) =>
  list.toSpliced(index, 1).toSpliced(index - 1, 0, list[index] as T);

const firstControlOf = (row: Element | null) =>
  row?.querySelector<HTMLElement>("summary, input, select, textarea");

interface RowProps {
  items: JsonSchema;
  row: unknown;
  number: number;
  onRemove(): void;
  /** Absent from the first row. */
  onMoveUp?: () => void;
  children: ReactNode;
}

/** Fields side by side. When they need more room, one above the other, folded under the name of the row. */
function Row({ items, row, number, onRemove, onMoveUp, children }: RowProps) {
  const { t } = useI18n();
  const name = nameOf(items, row, t);
  // Only a row that comes with a name starts folded: the others are to be filled in.
  const [open, setOpen] = useState(!name);
  const actions = (
    <span className="row-actions">
      {onMoveUp && (
        <button
          type="button"
          className="icon-button"
          aria-label={t("Move row {number} up", { number })}
          onClick={(event) => {
            onMoveUp();
            // The first row has no such button: the focus stays in the row that moved.
            if (number === 2) firstControlOf(event.currentTarget.closest(".row"))?.focus();
          }}
        >
          <Icon name="up" />
        </button>
      )}
      <button
        type="button"
        className="icon-button"
        aria-label={t("Remove row {number}", { number })}
        onClick={onRemove}
      >
        <Icon name="close" />
      </button>
    </span>
  );
  if (fitsOnOneLine(items)) {
    return (
      <div className="row">
        {children}
        {actions}
      </div>
    );
  }
  return (
    <div className="row folding">
      <details
        className="row-details"
        open={open}
        onToggle={(e) => setOpen(e.currentTarget.open)}
        // The browser cannot show a missing value that is folded.
        onInvalidCapture={() => setOpen(true)}
      >
        <summary>{name || t("Row {number}", { number })}</summary>
        <div>{children}</div>
      </details>
      {actions}
    </div>
  );
}

/** The first field of a row tells which one it is. */
function nameOf(
  { properties = {} }: JsonSchema,
  row: unknown,
  t: (text: string) => string,
): string | undefined {
  const [[first, schema] = ["", {}]] = Object.entries(properties);
  const value = (row as Record<string, unknown> | undefined)?.[first];
  if (typeof value !== "string") return undefined;
  const { choice, name } = readChoice(schema, value);
  if (!choice) return value;
  return name ? `${t(choice.label)} ${name}` : t(choice.label);
}

/** Pairs are two fields in one. */
function fitsOnOneLine({ properties = {} }: JsonSchema): boolean {
  const fields = Object.values(properties);
  return fields.length <= MAX_FIELDS_SIDE_BY_SIDE && !fields.some((field) => widgetOf(field) === "pairs");
}
