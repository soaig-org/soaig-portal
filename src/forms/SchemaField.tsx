import { createElement, type ReactNode, useId, useState } from "react";
import type { JsonSchema } from "../api/types";
import { useI18n } from "../i18n";
import { ChoiceInput } from "./ChoiceInput";
import { CountriesInput } from "./CountriesInput";
import { ExpiryField } from "./ExpiryField";
import { FilterInput } from "./FilterInput";
import { useFormContext } from "./FormContext";
import { JsonInput } from "./JsonInput";
import { ListInput } from "./ListInput";
import { PairsInput } from "./PairsInput";
import { RowsInput } from "./RowsInput";
import {
  alternativeTo,
  canBeEmpty,
  choiceOf,
  choicesOf,
  emptyValue,
  isSwitchable,
  joinPath,
  labelOf,
  normalizerOf,
  problemsAt,
  widgetOf,
  withProperty,
} from "./schema";

export interface FieldProps {
  schema: JsonSchema;
  value: unknown;
  /** undefined removes the value: the Admin API then applies the default one. */
  onChange(value: unknown): void;
  /** Dotted path from the root of the document, as in the problems of the Admin API. */
  path: string;
  label: string;
  required?: boolean;
  /** Label of the field to fill in instead of this one, while both are empty. */
  alternative?: string;
}

/** Edits any value described by a JSON Schema. */
export function SchemaField(props: FieldProps) {
  const { references, entities = {} } = useFormContext();
  const widget = widgetOf(props.schema);
  const reference = references[props.path] ?? entities[props.schema["x-soaig-entity"] ?? ""];
  if (reference) return <SelectField {...props} options={reference.options} />;
  if (widget === "select") return <SelectField {...props} />;
  if (widget === "checkbox") return <CheckboxField {...props} />;
  if (widget === "group") return <GroupField {...props} />;
  if (widget === "checkboxes") return <CheckboxesField {...props} />;
  if (widget === "date") return <DateField {...props} />;
  if (widget === "rows") return <RowsField {...props} />;
  return <InputField {...props} />;
}

/** Shows a field for each property of an object. */
export function PropertyFields({ schema, value, onChange, path }: Omit<FieldProps, "label" | "required">) {
  const object = (value ?? {}) as Record<string, unknown>;
  return Object.entries(schema.properties ?? {}).map(([name, property]) => {
    const other = alternativeTo(name, schema);
    const isAlone = other !== undefined && object[other] === undefined;
    return (
      <SchemaField
        key={name}
        schema={property}
        value={object[name]}
        onChange={(next) => onChange(withProperty(object, name, next))}
        path={joinPath(path, name)}
        label={labelOf(name)}
        required={isAlone || schema.required?.includes(name)}
        alternative={isAlone && object[name] === undefined ? labelOf(other) : undefined}
      />
    );
  });
}

interface DescribedProps {
  schema: JsonSchema;
  path: string;
  id: string;
}

/** Shows as code what the description of a schema writes between backticks. */
function Hint({ text }: { text: string }) {
  const parts = text.split("`").map((part, i) => (i % 2 === 1 ? createElement("code", null, part) : part));
  return createElement("p", { className: "hint" }, ...parts);
}

/** The help and the problems of a field, linked to it by their identifier. */
function Notes({ schema, path, id }: DescribedProps) {
  const { t, explain } = useI18n();
  const messages = problemsAt(useFormContext().problems, path, schema);
  return (
    <div id={`${id}-notes`} className="notes">
      {schema.description && <Hint text={t(schema.description)} />}
      {messages.map((message) => (
        <p key={message} className="problem">
          {explain(message)}
        </p>
      ))}
    </div>
  );
}

function useField({ path, schema }: Pick<FieldProps, "path" | "schema">) {
  const id = useId();
  const invalid = problemsAt(useFormContext().problems, path, schema).length > 0;
  return { id, attributes: { id, "aria-describedby": `${id}-notes`, "aria-invalid": invalid || undefined } };
}

interface LabelProps extends Pick<FieldProps, "schema" | "required" | "alternative"> {
  id: string;
  children: ReactNode;
}

function Label({ schema, required, alternative, id, children }: LabelProps) {
  const { t } = useI18n();
  return (
    <label htmlFor={id}>
      {children}
      {!required && schema.default === undefined && <span className="optional"> {t("optional")}</span>}
      {alternative && (
        <span className="optional"> {t("required without “{field}”", { field: t(alternative) })}</span>
      )}
    </label>
  );
}

function InputField({ schema, value, onChange, path, label, required, alternative }: FieldProps) {
  const { t } = useI18n();
  const { id, attributes } = useField({ path, schema });
  const { inherited = {} } = useFormContext();
  const whenEmpty = inherited[path] ?? schema.default;
  const placeholder = whenEmpty === undefined ? undefined : String(whenEmpty);
  const text = (value ?? "") as string | number;
  const changeText = (next: string) => onChange(next === "" ? undefined : next);

  const input = () => {
    switch (widgetOf(schema)) {
      case "number":
        return (
          <input
            {...attributes}
            type="number"
            required={required}
            value={text}
            placeholder={placeholder}
            min={schema.minimum}
            max={schema.maximum}
            step={schema.type === "integer" ? 1 : "any"}
            onChange={(e) => onChange(e.target.value === "" ? undefined : e.target.valueAsNumber)}
          />
        );
      case "textarea":
        return (
          <textarea
            {...attributes}
            required={required}
            rows={6}
            spellCheck={false}
            value={text}
            onChange={(e) => changeText(e.target.value)}
          />
        );
      case "filter":
        return (
          <FilterInput
            {...attributes}
            value={String(text)}
            onChange={onChange}
            required={required}
            maxLength={schema.maxLength}
          />
        );
      case "list":
        return (
          <ListInput
            {...attributes}
            normalize={normalizerOf(schema.items)}
            value={(value ?? schema.default ?? []) as string[]}
            onChange={onChange}
            required={required}
          />
        );
      case "countries":
        return (
          <CountriesInput
            {...attributes}
            value={(value ?? schema.default ?? []) as string[]}
            onChange={onChange}
            required={required}
          />
        );
      case "pairs":
        return (
          <PairsInput
            {...attributes}
            schema={schema}
            value={(value ?? {}) as Record<string, string | string[]>}
            onChange={onChange}
          />
        );
      case "choices":
        return (
          <ChoiceInput
            {...attributes}
            schema={schema}
            value={String(value ?? schema.default ?? "")}
            onChange={onChange}
            required={required}
          />
        );
      case "json":
        return (
          <JsonInput
            {...attributes}
            value={value}
            onChange={onChange}
            required={required}
            placeholder={schema.default === undefined ? undefined : JSON.stringify(schema.default)}
          />
        );
      default:
        return (
          <input
            {...attributes}
            type="text"
            required={required}
            value={text}
            placeholder={placeholder}
            maxLength={schema.maxLength}
            autoComplete="off"
            spellCheck={false}
            onChange={(e) => changeText(e.target.value)}
          />
        );
    }
  };

  return (
    <div className="field">
      <Label schema={schema} required={required} alternative={alternative} id={id}>
        {t(label)}
      </Label>
      {input()}
      <Notes schema={schema} path={path} id={id} />
    </div>
  );
}

/** The only dates of the Admin API that a person writes tell when something expires. */
function DateField({ schema, value, onChange, path, label, required }: FieldProps) {
  const { id, attributes } = useField({ path, schema });
  return (
    <ExpiryField
      label={label}
      value={value as string | undefined}
      onChange={onChange}
      required={required}
      invalid={attributes["aria-invalid"]}
      describedBy={`${id}-notes`}
    >
      <Notes schema={schema} path={path} id={id} />
    </ExpiryField>
  );
}

function SelectField({
  schema,
  value,
  onChange,
  path,
  label,
  required,
  ...props
}: FieldProps & { options?: string[] }) {
  const { t } = useI18n();
  const { id, attributes } = useField({ path, schema });
  const options = props.options ?? (schema.enum ?? []).map(String);
  const selected = String(value ?? schema.default ?? "");
  // A value that is no longer offered stays visible.
  const known = selected === "" || options.includes(selected);
  return (
    <div className="field">
      <Label schema={schema} required={required} id={id}>
        {t(label)}
      </Label>
      <select
        {...attributes}
        required={required}
        value={selected}
        onChange={(e) => onChange(e.target.value || undefined)}
      >
        {schema.default === undefined && <option value="">{required ? t("Choose…") : t("None")}</option>}
        {!known && <option>{selected}</option>}
        {options.map((option) => (
          <option key={option}>{option}</option>
        ))}
      </select>
      <Notes schema={schema} path={path} id={id} />
    </div>
  );
}

function CheckboxField({ schema, value, onChange, path, label }: FieldProps) {
  const { t } = useI18n();
  const { id, attributes } = useField({ path, schema });
  return (
    <div className="field">
      <label className="check">
        <input
          {...attributes}
          type="checkbox"
          checked={Boolean(value ?? schema.default)}
          onChange={(e) => onChange(e.target.checked)}
        />
        {t(label)}
      </label>
      <Notes schema={schema} path={path} id={id} />
    </div>
  );
}

function CheckboxesField({ schema, value, onChange, path, label }: FieldProps) {
  const { t } = useI18n();
  const { id } = useField({ path, schema });
  const selected = (value ?? schema.default ?? []) as string[];
  // A value that is not offered, such as the method PROPFIND, stays visible even once unchecked.
  const [initial] = useState(selected);
  const options = [...new Set([...(choicesOf(schema) ?? []), ...initial])];
  const toggle = (option: string) => {
    const next = options.filter((o) => selected.includes(o) !== (o === option));
    onChange(next.length > 0 || canBeEmpty(schema) ? next : undefined);
  };
  return (
    <fieldset className="field" aria-describedby={`${id}-notes`}>
      <legend>{t(label)}</legend>
      <div className="choices">
        {options.map((option) => (
          <label key={option} className="check">
            <input type="checkbox" checked={selected.includes(option)} onChange={() => toggle(option)} />
            {t(choiceOf(option))}
          </label>
        ))}
      </div>
      <Notes schema={schema} path={path} id={id} />
    </fieldset>
  );
}

function RowsField({ schema, value, onChange, path, label, required }: FieldProps) {
  const { t } = useI18n();
  const { id } = useField({ path, schema });
  const items = schema.items ?? {};
  return (
    <fieldset className="field" aria-describedby={`${id}-notes`}>
      <legend>{t(label)}</legend>
      <Notes schema={schema} path={path} id={id} />
      <RowsInput
        items={items}
        // A required list starts with a row to fill in.
        value={(value ?? (required ? [emptyValue(items)] : [])) as unknown[]}
        onChange={(rows) => onChange(rows.length === 0 && !required ? undefined : rows)}
        path={path}
      />
    </fieldset>
  );
}

function GroupField({ schema, value, onChange, path, label, required = false }: FieldProps) {
  const { t } = useI18n();
  const { id } = useField({ path, schema });
  const switchable = isSwitchable(schema, required);
  const shown = !switchable || value !== undefined;
  return (
    <fieldset className="field group" aria-describedby={`${id}-notes`}>
      <legend>
        {switchable ? (
          <label className="check">
            <input
              type="checkbox"
              checked={shown}
              onChange={(e) => onChange(e.target.checked ? {} : undefined)}
            />
            {t(label)}
          </label>
        ) : (
          t(label)
        )}
      </legend>
      <Notes schema={schema} path={path} id={id} />
      {shown && <PropertyFields schema={schema} value={value} onChange={onChange} path={path} />}
    </fieldset>
  );
}
