import { CST, Lexer } from "yaml";

/** A piece of a line, with the class that gives its color. */
export interface Part {
  text: string;
  color?: "key" | "string" | "constant" | "comment";
}

const CONSTANT = /^(?:true|false|null|~|[-+]?\d+(?:\.\d+)?)$/;

/** Cuts a YAML text into colored lines. It accepts any text, as it is while someone types. */
export function colorLines(yaml: string): Part[][] {
  const lines: Part[][] = [[]];
  for (const { text, color } of colorTokens([...new Lexer().lex(yaml)])) {
    text.split("\n").forEach((piece, i) => {
      if (i > 0) lines.push([]);
      if (piece) lines.at(-1)?.push({ text: piece, color });
    });
  }
  return lines;
}

function colorTokens(tokens: string[]): Part[] {
  const parts: Part[] = [];
  let isScalar = false;
  tokens.forEach((text, i) => {
    const type = isScalar ? "scalar" : CST.tokenType(text);
    // The lexer adds marks that are not in the text. The one named scalar announces a value.
    const isMark = !isScalar && ["doc-mode", "flow-error-end", "scalar"].includes(type ?? "");
    isScalar = isMark && type === "scalar";
    if (!isMark) parts.push({ text, color: colorOf(type, text, isKey(tokens, i)) });
  });
  return parts;
}

/** A key is what comes before a colon. */
function isKey(tokens: string[], index: number): boolean {
  const next = tokens.slice(index + 1, index + 3).find((token) => CST.tokenType(token) !== "space");
  return next !== undefined && CST.tokenType(next) === "map-value-ind";
}

function colorOf(type: CST.TokenType | null, text: string, key: boolean): Part["color"] {
  switch (type) {
    case "comment":
      return "comment";
    case "anchor":
    case "alias":
    case "tag":
      return "constant";
    case "scalar":
    case "single-quoted-scalar":
    case "double-quoted-scalar":
      if (key) return "key";
      return CONSTANT.test(text) ? "constant" : "string";
    default:
      return undefined;
  }
}
