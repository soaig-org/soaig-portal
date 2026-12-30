import type { NamedObject, Scope } from "../api/types";
import { type RequestPath, SCOPES, type Step, scopeOf } from "./requestPath";

/** Pixels, for a text of 16. */
const COLUMN = 88;
const LANE = 92;
/** A lane where nothing stops only holds its name. */
const EMPTY_LANE = 56;
/** From the top of a lane to the line. */
const LINE = 30;
const CORNER = 14;

export interface Point {
  x: number;
  y: number;
}

export interface Stop extends Point {
  plugin: NamedObject;
  /** The settings that apply instead of these ones. */
  replacedBy?: NamedObject;
}

export interface Lane {
  /** What its plugins are set on. The last lane has none: it is the service that the gateway calls. */
  scope?: Scope;
  y: number;
  height: number;
  isEmpty: boolean;
}

export interface PathLayout {
  width: number;
  height: number;
  lanes: Lane[];
  start: Point;
  service: Point;
  finish: Point;
  request: Stop[];
  response: Stop[];
  end: Stop[];
  /** The line until the client has its answer. */
  line: string;
  /** The line after it. */
  endLine: string;
}

/** One lane for each scope, one for the service that is called, one column for each step. */
export function layOut({ request, response, end }: RequestPath): PathLayout {
  const lanes = lanesOf([...request, ...response, ...end]);
  const height = lanes.reduce((sum, lane) => sum + lane.height, 0);
  const at = (column: number, scope?: Scope): Point => ({
    x: (column + 0.5) * COLUMN,
    y: (lanes.find((lane) => lane.scope === scope) as Lane).y + LINE,
  });
  const stopsOf = (steps: Step[], column: number): Stop[] =>
    steps.flatMap(({ applied, replaced }, i) => [
      { plugin: applied, ...at(column + i, scopeOf(applied)) },
      ...replaced.map((plugin) => ({
        plugin,
        replacedBy: applied,
        ...at(column + i, scopeOf(plugin)),
      })),
    ]);

  const serviceColumn = request.length + 1;
  const finishColumn = serviceColumn + response.length + 1;
  const stops = {
    start: at(0, "global"),
    request: stopsOf(request, 1),
    service: at(serviceColumn),
    response: stopsOf(response, serviceColumn + 1),
    finish: at(finishColumn, "global"),
    end: stopsOf(end, finishColumn + 1),
  };
  const applied = (list: Stop[]) => list.filter(({ replacedBy }) => !replacedBy);
  return {
    ...stops,
    width: (finishColumn + end.length + 1) * COLUMN,
    height,
    lanes,
    line: lineThrough([
      stops.start,
      ...applied(stops.request),
      stops.service,
      ...applied(stops.response),
      stops.finish,
    ]),
    endLine: lineThrough([stops.finish, ...applied(stops.end)]),
  };
}

function lanesOf(steps: Step[]): Lane[] {
  // The client is on the first one, the service that is called on the last one.
  const used = new Set<Scope | undefined>(["global", undefined]);
  for (const { applied, replaced } of steps)
    for (const plugin of [applied, ...replaced]) used.add(scopeOf(plugin));
  let y = 0;
  return [...SCOPES, undefined].map((scope) => {
    const isEmpty = !used.has(scope);
    const lane = { scope, y, height: isEmpty ? EMPTY_LANE : LANE, isEmpty };
    y += lane.height;
    return lane;
  });
}

/** Changes lane halfway between two columns, with round corners. */
function lineThrough([first, ...others]: Point[]): string {
  if (!first) return "";
  let from = first;
  let line = `M${from.x} ${from.y}`;
  for (const to of others) {
    if (to.y !== from.y) {
      const middle = (from.x + to.x) / 2;
      const turn = to.y > from.y ? CORNER : -CORNER;
      line += `H${middle - CORNER}Q${middle} ${from.y} ${middle} ${from.y + turn}`;
      line += `V${to.y - turn}Q${middle} ${to.y} ${middle + CORNER} ${to.y}`;
    }
    line += `H${to.x}`;
    from = to;
  }
  return line;
}
