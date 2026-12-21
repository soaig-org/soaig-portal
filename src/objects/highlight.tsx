import type { ReactNode } from "react";

/** A quoted string, a value of YAML without quotes, or a constant. */
const TOKENS =
  /(?<string>"(?:\\.|[^"\\])*"|'[^']*')|(?<=[:-] )(?<constant>true|false|null|-?\d+(?:\.\d+)?)(?=,?$)|(?<=^\s*(?:- )?[\w-]+: |^\s*- )(?<plain>(?![\w-]+:(?: |$))[^\s"'[{|>].*)$/gm;

/** Colors the values of a YAML document, or of a curl command with a JSON body. */
export function highlight(code: string): ReactNode[] {
  const parts: ReactNode[] = [];
  let end = 0;
  for (const { 0: text, index, groups } of code.matchAll(TOKENS)) {
    const after = code.slice(index + text.length);
    const isJsonKey = after.startsWith(":");
    parts.push(code.slice(end, index));
    parts.push(
      isJsonKey ? (
        text
      ) : (
        <span key={index} className={groups?.constant ? "constant" : "string"}>
          {text}
        </span>
      ),
    );
    end = index + text.length;
  }
  parts.push(code.slice(end));
  return parts;
}
