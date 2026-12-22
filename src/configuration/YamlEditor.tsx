import { memo, type Ref, useImperativeHandle, useMemo, useRef } from "react";
import { colorLines, type Part } from "./yamlColors";

export interface YamlEditorHandle {
  /** Puts the cursor at a place of the text, and shows it. */
  goTo(offset: number, line: number): void;
}

interface YamlEditorProps {
  ref: Ref<YamlEditorHandle>;
  label: string;
  value: string;
  readOnly: boolean;
  /** Id of the element that tells what is wrong. */
  describedBy: string;
  wrongLines: ReadonlySet<number>;
  onChange(value: string): void;
}

/**
 * A text field above the same text in color. The field keeps what browsers do well: the
 * keyboard, undo, screen readers. Its own letters are transparent.
 */
export function YamlEditor(props: YamlEditorProps) {
  const { ref, label, value, readOnly, describedBy, wrongLines, onChange } = props;
  const field = useRef<HTMLTextAreaElement>(null);
  const colors = useRef<HTMLPreElement>(null);
  const lines = useMemo(() => colorLines(value), [value]);

  useImperativeHandle(ref, () => ({
    goTo(offset, line) {
      field.current?.focus({ preventScroll: true });
      field.current?.setSelectionRange(offset, offset);
      colors.current?.children[line - 1]?.scrollIntoView({ block: "center" });
    },
  }));

  return (
    <div className="yaml-editor">
      <pre ref={colors} aria-hidden="true">
        {lines.map((parts, i) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: a line is its number
          <Line key={i} parts={parts} wrong={wrongLines.has(i + 1)} />
        ))}
      </pre>
      <textarea
        ref={field}
        aria-label={label}
        aria-invalid={wrongLines.size > 0}
        aria-describedby={describedBy}
        spellCheck={false}
        autoCapitalize="off"
        wrap="off"
        readOnly={readOnly}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  );
}

interface LineProps {
  parts: Part[];
  wrong: boolean;
}

/** Drawn again only when it changes: a file may have thousands of lines. */
const Line = memo(
  ({ parts, wrong }: LineProps) => (
    <div className={wrong ? "line wrong" : "line"}>
      {parts.map(({ text, color }, i) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: the parts of a line have no identity
        <span key={i} className={color}>
          {text}
        </span>
      ))}
    </div>
  ),
  (before, after) => before.wrong === after.wrong && sameParts(before.parts, after.parts),
);

function sameParts(before: Part[], after: Part[]): boolean {
  return (
    before.length === after.length &&
    before.every(({ text, color }, i) => text === after[i]?.text && color === after[i]?.color)
  );
}
