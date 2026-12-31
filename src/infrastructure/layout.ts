import type { ConsumerActivity, Gateway } from "../api/types";
import type { ClusterGroup, Infrastructure, Service, WorkspaceGroup } from "./infrastructure";

/*
 * Places the map without measuring the page: every size is known. The unit is 1/16 rem, so that the
 * map follows the size of the text. infrastructure.css holds the same heights.
 */
const HEADER = 44;
const ROW = 36;
const PADDING = 8;
const GAP = 20;
const SMALL_GAP = 8;
const CONTROL_PLANE_HEIGHT = 92;
/** What a large screen shows at once. A taller column says less of each group. */
const COMFORTABLE_HEIGHT = 900;
/** In a map that is taller anyway, the control plane stays on the first screen. */
const LOWEST_CONTROL_PLANE = 320;

export const COLUMNS = {
  controlPlane: { x: 0, width: 140 },
  clusters: { x: 200, width: 260 },
  workspaces: { x: 530, width: 280 },
  consumers: { x: 880, width: 170 },
};
export const WIDTH = COLUMNS.consumers.x + COLUMNS.consumers.width;

const MOST_GROUPS = 40;
const MOST_ROWS = 8;
const MOST_ROWS_ALONE = 20;
const MOST_PROBLEMS = 3;
const MOST_CONSUMERS = 20;

/** What a column shows of its groups: every row, those in trouble, or none. The first that fits is used. */
const LEVELS = ["details", "problems", "summary"] as const;
type Level = (typeof LEVELS)[number];

/** The first items of a list, and how many are left. */
export interface Cut<T> {
  items: T[];
  others: number;
}

export interface Placed<T, R> {
  id: string;
  group: T;
  level: Level;
  rows: Cut<R>;
  total: number;
  /** Rows in trouble, shown or not. */
  problems: R[];
  y: number;
  height: number;
}

export interface Column<T, R> {
  groups: Placed<T, R>[];
  /** Groups that are not shown. */
  others: number;
  /** Where the column ends. */
  bottom: number;
}

/** A consumer, or all those of a workspace when there are too many to draw each one. */
export interface ConsumerRow {
  id: string;
  workspace: string;
  consumers: ConsumerActivity[];
  y: number;
}

/** A curve between two elements of the map. */
export interface Connection {
  from: string;
  to: string;
  path: string;
  tone: "configuration" | "normal" | "critical";
}

export interface Layout {
  controlPlane: { y: number; height: number };
  clusters: Column<ClusterGroup, Gateway>;
  workspaces: Column<WorkspaceGroup, Service>;
  consumers: { rows: ConsumerRow[]; others: number; bottom: number };
  connections: Connection[];
  /** The workspaces do not show all their services, nor the gateways that serve every workspace. */
  dense: boolean;
  height: number;
}

const CONTROL_PLANE = "control-plane";
export const clusterId = (name = "") => `cluster/${name}`;
export const workspaceId = (name: string) => `workspace/${name}`;
export const serviceId = (workspace: string, name: string) => `service/${workspace}/${name}`;
export const consumerId = (workspace: string, name = "") => `consumer/${workspace}/${name}`;

export const isOffline = ({ state }: Gateway) => state === "offline";
export const isFailing = ({ activity }: Service) => activity?.state === "error";

const isLate = ({ state, last_error }: Gateway) => state !== "healthy" || Boolean(last_error);
const isWeak = ({ activity }: Service) => activity !== undefined && activity.state !== "ok";

export function layOut({ clusters, workspaces, consumers }: Infrastructure): Layout {
  const placedWorkspaces = placeColumn(workspaces, {
    idOf: ({ name }) => workspaceId(name),
    rowsOf: ({ services }) => services,
    inTrouble: isWeak,
  });
  const order = placedWorkspaces.groups.map(({ group }) => group.name);
  const placedClusters = placeColumn(inOrderOf(order, clusters), {
    idOf: ({ name }) => clusterId(name),
    rowsOf: ({ gateways }) => gateways,
    inTrouble: isLate,
  });
  const height = Math.max(
    CONTROL_PLANE_HEIGHT,
    placedClusters.bottom,
    placedWorkspaces.bottom,
    Math.min(consumers.length, MOST_CONSUMERS + 1) * ROW,
  );
  // Each column is centered, which keeps the curves short.
  center(placedClusters, height);
  center(placedWorkspaces, height);
  const dense = placedWorkspaces.groups.some(({ level }) => level !== "details");
  const layout = {
    dense,
    controlPlane: {
      y: Math.min((height - CONTROL_PLANE_HEIGHT) / 2, LOWEST_CONTROL_PLANE),
      height: CONTROL_PLANE_HEIGHT,
    },
    clusters: placedClusters,
    workspaces: placedWorkspaces,
    consumers: placeConsumers(consumers, placedWorkspaces, height, dense),
    height,
  };
  return { ...layout, connections: connect(layout) };
}

/** Puts each cluster in front of its workspaces, so that fewer curves cross. */
function inOrderOf(workspaces: string[], clusters: ClusterGroup[]): ClusterGroup[] {
  const position = ({ name, workspaces: served }: ClusterGroup) => {
    const indexes = served.map((workspace) => workspaces.indexOf(workspace)).filter((index) => index >= 0);
    if (!name || indexes.length === 0) return workspaces.length;
    return indexes.reduce((sum, index) => sum + index, 0) / indexes.length;
  };
  return clusters.toSorted((a, b) => position(a) - position(b));
}

interface Reading<T, R> {
  idOf(group: T): string;
  rowsOf(group: T): R[];
  inTrouble(row: R): boolean;
}

/** Places a column with as much detail as a comfortable height allows. */
function placeColumn<T, R>(groups: T[], reading: Reading<T, R>): Column<T, R> {
  const { rowsOf, inTrouble } = reading;
  const shown = new Set(
    groups
      .toSorted((a, b) => Number(rowsOf(b).some(inTrouble)) - Number(rowsOf(a).some(inTrouble)))
      .slice(0, MOST_GROUPS),
  );
  const kept = groups.filter((group) => shown.has(group));
  const others = groups.length - kept.length;
  const columns = LEVELS.map((level) => stack(kept, others, level, reading));
  return (columns.find(({ bottom }) => bottom <= COMFORTABLE_HEIGHT) ?? columns.at(-1)) as Column<T, R>;
}

function stack<T, R>(
  groups: T[],
  others: number,
  level: Level,
  { idOf, rowsOf, inTrouble }: Reading<T, R>,
): Column<T, R> {
  const gap = level === "details" ? GAP : SMALL_GAP;
  let y = 0;
  const placed = groups.map((group) => {
    const all = rowsOf(group);
    const problems = all.filter(inTrouble);
    const rows = {
      details: cut(all, groups.length === 1 ? MOST_ROWS_ALONE : MOST_ROWS),
      problems: cut(problems, MOST_PROBLEMS),
      summary: { items: [], others: 0 },
    }[level];
    // With every detail, an empty list has a row that says so.
    const lines = rows.items.length + (rows.others > 0 ? 1 : 0) || (level === "details" ? 1 : 0);
    const height = HEADER + (lines > 0 ? lines * ROW + PADDING : 0);
    const result = { id: idOf(group), group, level, rows, total: all.length, problems, y, height };
    y += height + gap;
    return result;
  });
  return { groups: placed, others, bottom: Math.max(0, y - gap) + (others > 0 ? ROW : 0) };
}

function cut<T>(items: T[], most: number): Cut<T> {
  return { items: items.slice(0, most), others: Math.max(0, items.length - most) };
}

function center(column: Column<unknown, unknown>, height: number) {
  const offset = (height - column.bottom) / 2;
  for (const group of column.groups) group.y += offset;
  column.bottom += offset;
}

function placeConsumers(
  consumers: ConsumerActivity[],
  { groups }: Layout["workspaces"],
  height: number,
  dense: boolean,
): Layout["consumers"] {
  if (groups.length > 1 && (dense || consumers.length > MOST_CONSUMERS)) {
    // In front of their workspace: the curves become straight lines.
    const rows = groups.map(({ group: { name }, y }) => ({
      id: consumerId(name),
      workspace: name,
      consumers: consumers.filter(({ workspace }) => workspace === name),
      y: y + (HEADER - ROW) / 2,
    }));
    return { rows: rows.filter((row) => row.consumers.length > 0), others: 0, bottom: height };
  }
  const { items, others } = cut(consumers, MOST_CONSUMERS);
  const order = groups.map(({ group }) => group.name);
  const sorted = items.toSorted((a, b) => order.indexOf(a.workspace) - order.indexOf(b.workspace));
  const top = (height - (items.length + (others > 0 ? 1 : 0)) * ROW) / 2;
  const rows = sorted.map((consumer, index) => ({
    id: consumerId(consumer.workspace, consumer.name),
    workspace: consumer.workspace,
    consumers: [consumer],
    y: top + index * ROW,
  }));
  return { rows, others, bottom: top + items.length * ROW + (others > 0 ? ROW : 0) };
}

const middleOfHeader = ({ y }: { y: number }) => y + HEADER / 2;

function connect({
  controlPlane,
  clusters,
  workspaces,
  consumers,
  dense,
}: Omit<Layout, "connections">): Connection[] {
  const connections = clusters.groups.flatMap((cluster): Connection[] => {
    const down = cluster.total > 0 && cluster.group.gateways.every(isOffline);
    const y = middleOfHeader(cluster);
    // Without cluster, a gateway serves every workspace: the map says it in words when it is dense.
    const drawn = cluster.group.name || !dense;
    const served = workspaces.groups.filter(({ group }) => cluster.group.workspaces.includes(group.name));
    return [
      {
        from: CONTROL_PLANE,
        to: cluster.id,
        tone: down ? "critical" : "configuration",
        path: curve("controlPlane", controlPlane.y + controlPlane.height / 2, "clusters", y),
      },
      ...(drawn ? served : []).map(
        (workspace): Connection => ({
          from: cluster.id,
          to: workspace.id,
          tone: down ? "critical" : "normal",
          path: curve("clusters", y, "workspaces", middleOfHeader(workspace)),
        }),
      ),
    ];
  });
  return [...connections, ...consumers.rows.flatMap((row) => connectConsumers(row, workspaces))];
}

function connectConsumers(row: ConsumerRow, { groups }: Layout["workspaces"]): Connection[] {
  const workspace = groups.find(({ group }) => group.name === row.workspace);
  if (!workspace) return [];
  const end = row.y + ROW / 2;
  const [consumer] = row.consumers;
  if (!consumer || row.id === consumerId(row.workspace)) {
    const path = curve("workspaces", middleOfHeader(workspace), "consumers", end);
    return [{ from: workspace.id, to: row.id, tone: "normal", path }];
  }
  const { items } = workspace.rows;
  return consumer.services.map((name) => {
    const index = items.findIndex((service) => service.name === name);
    const service = items[index];
    // A service that is not shown is in the last row, with the others.
    const y = workspace.y + HEADER + ((service ? index : items.length) + 0.5) * ROW;
    return {
      from: serviceId(row.workspace, name),
      to: row.id,
      tone: service && isFailing(service) ? "critical" : "normal",
      path: curve("workspaces", y, "consumers", end),
    };
  });
}

function curve(from: keyof typeof COLUMNS, y1: number, to: keyof typeof COLUMNS, y2: number): string {
  const x1 = COLUMNS[from].x + COLUMNS[from].width;
  const x2 = COLUMNS[to].x;
  const middle = (x1 + x2) / 2;
  return `M${x1} ${y1}C${middle} ${y1} ${middle} ${y2} ${x2} ${y2}`;
}
