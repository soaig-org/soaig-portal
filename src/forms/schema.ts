import type { Choice, JsonSchema, Problem } from "../api/types";

/** The controls that a form can show. */
export type Widget =
  | "checkbox"
  | "checkboxes"
  | "choices"
  | "countries"
  | "date"
  | "filter"
  | "group"
  | "json"
  | "list"
  | "number"
  | "pairs"
  | "rows"
  | "select"
  | "text"
  | "textarea";

/** Chooses the control of a value. What no control can edit falls back to its JSON. */
export function widgetOf(schema: JsonSchema): Widget {
  if (schema["x-soaig-choices"]) return "choices";
  if (schema.enum) return "select";
  switch (schema.type) {
    case "boolean":
      return "checkbox";
    case "integer":
    case "number":
      return "number";
    case "string":
      if (schema.format === "date-time") return "date";
      if (schema.format === "jq") return "filter";
      return hasSeveralLines(schema) ? "textarea" : "text";
    case "array":
      if (choicesOf(schema)) return "checkboxes";
      if (schema.items?.format === "country") return "countries";
      if (schema.items?.type === "string") return "list";
      return schema.items?.type === "object" ? "rows" : "json";
    case "object":
      // It may hold anything beside the properties that it names.
      if (schema.additionalProperties === true) return "json";
      if (schema.properties) return "group";
      return isPairs(schema.additionalProperties) ? "pairs" : "json";
    default:
      return "json";
  }
}

/** The usual ones, from the most to the least common. */
const HTTP_METHODS = ["GET", "POST", "PUT", "PATCH", "DELETE", "HEAD", "OPTIONS"];

/** What a list offers to check. Nothing when its items are free. */
export function choicesOf({ items }: JsonSchema): string[] | undefined {
  return items?.format === "http-method" ? HTTP_METHODS : items?.enum?.map(String);
}

/** A certificate, a key, or a string that the schema describes as a document. */
function hasSeveralLines({ pattern, contentMediaType }: JsonSchema): boolean {
  return contentMediaType !== undefined || Boolean(pattern?.startsWith("^-----BEGIN"));
}

function isPairs(values: JsonSchema["additionalProperties"]): boolean {
  if (typeof values !== "object") return false;
  return values.type === "string" || (values.type === "array" && values.items?.type === "string");
}

/** An optional group without default changes the behavior by its presence: it is switched on and off. */
export function isSwitchable(schema: JsonSchema, required: boolean): boolean {
  return widgetOf(schema) === "group" && !required && schema.default === undefined;
}

/** Turns "strip_path" into "Strip path". */
export function labelOf(property: string): string {
  const words = property.replaceAll("_", " ");
  return words.charAt(0).toUpperCase() + words.slice(1);
}

/** Turns the choice "request_body" into "Request body". A name without "_", such as "ES256" or "http", stays as it is. */
export function choiceOf(option: string): string {
  return option.includes("_") ? labelOf(option) : option;
}

/** Splits "ARGS:page" into the choice "ARGS" and the name "page". The choice is undefined when it is not known. */
export function readChoice(schema: JsonSchema, value: string): { choice?: Choice; name: string } {
  const choices = schema["x-soaig-choices"] ?? [];
  const [start = "", ...rest] = value.split(":");
  const choice = choices.find((one) => one.value === value || (one.name && one.value === start));
  return { choice, name: choice ? rest.join(":") : "" };
}

/** Nothing at all is a choice of its own when the default value holds something, unless the schema asks for one. */
export function canBeEmpty({ default: fallback, minItems = 0 }: JsonSchema): boolean {
  return fallback !== undefined && minItems === 0;
}

/** The other property that would make this one useless, such as the hosts of a route for its paths. */
export function alternativeTo(
  name: string,
  { anyOf, oneOf, properties = {} }: JsonSchema,
): string | undefined {
  const choices = (anyOf ?? oneOf ?? []).map(({ required = [] }) => required);
  // More choices, or groups of properties, are left to the Admin API.
  if (choices.length !== 2 || choices.some((choice) => choice.length !== 1)) return undefined;
  const names = choices.flat();
  if (!names.includes(name)) return undefined;
  return names.find((other) => other !== name && other in properties);
}

/** Corrects what is typed when only capital letters are accepted, such as the methods of the plugin cors. */
export function normalizerOf({ pattern }: JsonSchema = {}): ((text: string) => string) | undefined {
  return pattern === "^[A-Z]+$" ? (text) => text.toUpperCase() : undefined;
}

/** The value to start from when a required value is added. */
export function emptyValue(schema: JsonSchema): unknown {
  if (schema.type !== "object") return undefined;
  const value: Record<string, unknown> = {};
  for (const name of schema.required ?? []) {
    const property = schema.properties?.[name];
    if (property?.enum) value[name] = property.default ?? property.enum[0];
  }
  return value;
}

/** A copy of an object with one property changed, or removed when its value is undefined. */
export function withProperty(object: Record<string, unknown>, name: string, value: unknown) {
  const { [name]: _, ...others } = object;
  if (value === undefined) return others;
  // Keeps the order of the properties, which is visible in the YAML.
  return name in object ? { ...object, [name]: value } : { ...others, [name]: value };
}

export function joinPath(...segments: (string | number)[]): string {
  return segments.filter((segment) => segment !== "").join(".");
}

/** The messages of the Admin API about one field, and about its items when they have no field of their own. */
export function problemsAt(problems: Problem[], path: string, schema: JsonSchema): string[] {
  const hasFields = ["group", "rows"].includes(widgetOf(schema));
  return problems
    .filter((problem) => problem.path === path || (!hasFields && problem.path?.startsWith(`${path}.`)))
    .map(({ message }) => message);
}
