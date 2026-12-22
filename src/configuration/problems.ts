import { type Document, isMap, isNode, isSeq, LineCounter, parseDocument } from "yaml";
import type { Problem } from "../api/types";

/** Something to fix, with its place in the text when it is known. */
export interface PlacedProblem extends Problem {
  line?: number;
  /** Position in the text, from its start. */
  offset?: number;
}

export interface ParsedText {
  /** What is not YAML, found without the control plane. */
  syntaxProblems: PlacedProblem[];
  /** Finds the place of a problem that the control plane reports. */
  place(problem: Problem): PlacedProblem;
}

export function parseText(yaml: string): ParsedText {
  const lines = new LineCounter();
  const document = parseDocument(yaml, { lineCounter: lines, prettyErrors: false });
  const at = (offset: number) => ({ offset, line: lines.linePos(offset).line });
  return {
    syntaxProblems: document.errors.map(({ message, pos }) => ({ message, ...at(pos[0]) })),
    place(problem) {
      const offset = offsetOf(document, problem);
      return offset === undefined ? problem : { ...problem, ...at(offset) };
    },
  };
}

function offsetOf(document: Document, { entity, path }: Problem): number | undefined {
  const steps = path?.split(".") ?? [];
  if (!entity) return follow(document.contents, steps);
  const item = findItem(document, entity);
  return follow(item, steps) ?? startOf(item);
}

/** The object that is named `kind/name`, or `section[index]` when it has no valid name. */
function findItem(document: Document, entity: string): unknown {
  const [, section, index] = /^(\w+)\[(\d+)\]$/.exec(entity) ?? [];
  if (section) return document.getIn([section, Number(index)], true);
  const [kind, name] = entity.split("/");
  const items = document.get(`${kind}s`);
  return isSeq(items) ? items.items.find((item) => isMap(item) && item.get("name") === name) : undefined;
}

/** Follows a path as far as the text goes: a missing field is reported where it should be. */
function follow(node: unknown, steps: string[]): number | undefined {
  const [step, ...others] = steps;
  if (step === undefined) return undefined;
  if (isSeq(node)) {
    const item = node.items[Number(step)];
    return follow(item, others) ?? startOf(item);
  }
  if (!isMap(node)) return undefined;
  const pair = node.items.find(({ key }) => String(key) === step);
  return pair && (follow(pair.value, others) ?? startOf(pair.key));
}

const startOf = (node: unknown) => (isNode(node) ? node.range?.[0] : undefined);
