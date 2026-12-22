import type { ClusterGroup, Infrastructure, WorkspaceGroup } from "./infrastructure";

/*
 * Places the map without measuring the page: every size is known. The unit is 1/16 rem, so that the
 * map follows the size of the text. infrastructure.css holds the same heights.
 */
const HEADER = 44;
const ROW = 36;
const PADDING = 8;
const GAP = 20;
const CONTROL_PLANE_HEIGHT = 92;

export const COLUMNS = {
  controlPlane: { x: 0, width: 140 },
  clusters: { x: 200, width: 260 },
  workspaces: { x: 530, width: 280 },
  consumers: { x: 880, width: 170 },
};
export const WIDTH = COLUMNS.consumers.x + COLUMNS.consumers.width;

const MOST_ROWS = 8;
const MOST_CONSUMERS = 20;

/** The first items of a list, and how many are left. */
export interface Cut<T> {
  items: T[];
  others: number;
}

export interface Placed<T, R> {
  id: string;
  group: T;
  rows: Cut<R>;
  y: number;
  height: number;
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
  clusters: Placed<ClusterGroup, ClusterGroup["gateways"][number]>[];
  workspaces: Placed<WorkspaceGroup, WorkspaceGroup["services"][number]>[];
  consumers: Cut<Infrastructure["consumers"][number]>;
  consumersY: number;
  connections: Connection[];
  height: number;
}

export const CONTROL_PLANE = "control-plane";
export const clusterId = (name = "") => `cluster/${name}`;
export const workspaceId = (name: string) => `workspace/${name}`;
export const serviceId = (workspace: string, name: string) => `service/${workspace}/${name}`;
export const consumerId = (workspace: string, name: string) => `consumer/${workspace}/${name}`;

export function layOut({ clusters, workspaces, consumers }: Infrastructure): Layout {
  const placedClusters = stack(clusters, ({ name }) => clusterId(name), "gateways");
  const placedWorkspaces = stack(workspaces, ({ name }) => workspaceId(name), "services");
  const shownConsumers = cut(consumers, MOST_CONSUMERS);
  const consumersHeight = rowsOf(shownConsumers) * ROW;
  const height = Math.max(
    CONTROL_PLANE_HEIGHT,
    bottomOf(placedClusters),
    bottomOf(placedWorkspaces),
    consumersHeight,
  );
  // Each column is centered, which keeps the curves short.
  center(placedClusters, height);
  center(placedWorkspaces, height);
  const layout = {
    controlPlane: { y: (height - CONTROL_PLANE_HEIGHT) / 2, height: CONTROL_PLANE_HEIGHT },
    clusters: placedClusters,
    workspaces: placedWorkspaces,
    consumers: shownConsumers,
    consumersY: (height - consumersHeight) / 2,
    height,
  };
  return { ...layout, connections: connect(layout) };
}

function cut<T>(items: T[], most: number): Cut<T> {
  return { items: items.slice(0, most), others: Math.max(0, items.length - most) };
}

/** An empty list has a row that says so. */
const rowsOf = ({ items, others }: Cut<unknown>) => Math.max(1, items.length + (others > 0 ? 1 : 0));

function stack<K extends string, R, T extends Record<K, R[]>>(
  groups: T[],
  idOf: (group: T) => string,
  list: K,
): Placed<T, T[K][number]>[] {
  let y = 0;
  return groups.map((group) => {
    const rows = cut<T[K][number]>(group[list], MOST_ROWS);
    const placed = { id: idOf(group), group, rows, y, height: HEADER + rowsOf(rows) * ROW + PADDING };
    y += placed.height + GAP;
    return placed;
  });
}

function bottomOf(groups: { y: number; height: number }[]): number {
  const last = groups.at(-1);
  return last ? last.y + last.height : 0;
}

function center(groups: { y: number; height: number }[], height: number) {
  const offset = (height - bottomOf(groups)) / 2;
  for (const group of groups) group.y += offset;
}

function connect(layout: Omit<Layout, "connections">): Connection[] {
  const { controlPlane, clusters, workspaces, consumers, consumersY } = layout;
  const connections: Connection[] = [];
  const header = ({ y }: { y: number }) => y + HEADER / 2;

  for (const cluster of clusters) {
    const { gateways, workspaces: served } = cluster.group;
    const down = gateways.length > 0 && gateways.every(({ state }) => state === "offline");
    connections.push({
      from: CONTROL_PLANE,
      to: cluster.id,
      tone: down ? "critical" : "configuration",
      path: curve("controlPlane", controlPlane.y + controlPlane.height / 2, "clusters", header(cluster)),
    });
    for (const workspace of workspaces.filter(({ group }) => served.includes(group.name))) {
      connections.push({
        from: cluster.id,
        to: workspace.id,
        tone: down ? "critical" : "normal",
        path: curve("clusters", header(cluster), "workspaces", header(workspace)),
      });
    }
  }

  consumers.items.forEach((consumer, index) => {
    const workspace = workspaces.find(({ group }) => group.name === consumer.workspace);
    for (const name of workspace ? consumer.services : []) {
      const { items } = workspace?.rows ?? { items: [] };
      const row = items.findIndex((service) => service.name === name);
      // A service that is not shown is in the last row, with the others.
      const y = (workspace?.y ?? 0) + HEADER + ((row < 0 ? items.length : row) + 0.5) * ROW;
      connections.push({
        from: serviceId(consumer.workspace, name),
        to: consumerId(consumer.workspace, consumer.name),
        tone: items[row]?.activity?.state === "error" ? "critical" : "normal",
        path: curve("workspaces", y, "consumers", consumersY + (index + 0.5) * ROW),
      });
    }
  });
  return connections;
}

function curve(from: keyof typeof COLUMNS, y1: number, to: keyof typeof COLUMNS, y2: number): string {
  const x1 = COLUMNS[from].x + COLUMNS[from].width;
  const x2 = COLUMNS[to].x;
  const middle = (x1 + x2) / 2;
  return `M${x1} ${y1}C${middle} ${y1} ${middle} ${y2} ${x2} ${y2}`;
}
