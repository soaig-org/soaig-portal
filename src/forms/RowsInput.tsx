import { type ReactNode, useState } from "react";
import type { JsonSchema } from "../api/types";
import { useI18n } from "../i18n";
import { Icon } from "../ui/Icon";
import { PropertyFields } from "./SchemaField";
import { emptyValue, joinPath } from "./schema";

const MAX_FIELDS_SIDE_BY_SIDE = 4;

interface RowsInputProps {
  /** Schema of one row. */
  items: JsonSchema;
  value: unknown[];
  onChange(value: unknown[]): void;
  path: string;
}

/** Edits a list of objects, such as the targets of an upstream. */
export function RowsInput({ items, value, onChange, path }: RowsInputProps) {
  const { t } = useI18n();
  return (
    <div className="rows">
      {value.map((row, index) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: rows have no identity, and their fields no state
        <Row key={index} items={items} row={row} number={index + 1}>
          <PropertyFields
            schema={items}
            value={row}
            onChange={(next) => onChange(value.with(index, next))}
            path={joinPath(path, index)}
          />
          <button
            type="button"
            className="icon-button"
            aria-label={t("Remove row {number}", { number: index + 1 })}
            onClick={() => onChange(value.toSpliced(index, 1))}
          >
            <Icon name="close" />
          </button>
        </Row>
      ))}
      <button type="button" className="button small" onClick={() => onChange([...value, emptyValue(items)])}>
        <Icon name="plus" /> {t("Add")}
      </button>
    </div>
  );
}

interface RowProps {
  items: JsonSchema;
  row: unknown;
  number: number;
  children: ReactNode;
}

/** Fields side by side. When there are too many, one above the other, folded under the name of the row. */
function Row({ items, row, number, children }: RowProps) {
  const { t } = useI18n();
  const { name } = (row ?? {}) as { name?: string };
  // Only a row that comes with a name starts folded: the others are to be filled in.
  const [open, setOpen] = useState(!name);
  if (Object.keys(items.properties ?? {}).length <= MAX_FIELDS_SIDE_BY_SIDE) {
    return <div className="row">{children}</div>;
  }
  return (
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
  );
}
