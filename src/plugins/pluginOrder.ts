import type { PluginManifest, Scope, StoredObject } from "../api/types";
import { defaultPriority, isPriorTo, scopeOf } from "./requestPath";

/** Where plugins are set: an object of the workspace, or the whole workspace when nothing is named. */
export interface Place {
  service?: string;
  route?: string;
  consumer?: string;
}

/** Settings of a plugin at a place, or that the place inherits. */
export interface Row {
  binding: StoredObject;
  /** Set at this very place. The others are changed where they are set. */
  isOwn: boolean;
  /** The number that gives its position to the plugin here. */
  position: number;
  /** The settings that apply here instead of these ones. */
  replacedBy?: StoredObject;
}

/** Limits of the field `priority` in soaig-core. */
const LOWEST = 1;
const HIGHEST = 10_000;
/** Room left beside the first and the last plugin, for the next ones. */
const MARGIN = 20;

const LEVELS: Record<Scope, number> = { global: 0, service: 1, route: 2, consumer: 3 };
const levelOf = (binding: StoredObject) => LEVELS[scopeOf(binding)];

/** What is set at a place and what it inherits, in the order that the gateways follow. */
export function rowsAt(place: Place, plugins: StoredObject[], manifests: PluginManifest[]): Row[] {
  const present = plugins
    .filter((binding) => isSetAt(place, binding) || isInheritedBy(place, binding))
    .sort((a, b) => levelOf(b) - levelOf(a));
  const active = present.filter(({ enabled }) => enabled !== false);
  // A plugin has one position, whatever the consumer.
  const leaderOf = ({ plugin }: StoredObject) =>
    active.find((other) => other.plugin === plugin && !other.consumer);

  const rows = present.map((binding): Row => {
    const winner = active.find((other) => other.plugin === binding.plugin && isForAll(place, other));
    const replacedBy =
      winner && active.includes(binding) && levelOf(winner) > levelOf(binding) ? winner : undefined;
    const leader = replacedBy || binding.consumer ? leaderOf(binding) : binding;
    const position = (leader?.priority as number | undefined) ?? defaultPriority(binding, manifests);
    return { binding, isOwn: isSetAt(place, binding), position, replacedBy };
  });
  return rows.sort(
    (a, b) =>
      b.position - a.position ||
      Number(isPriorTo(pluginOf(b), pluginOf(a))) - Number(isPriorTo(pluginOf(a), pluginOf(b))) ||
      levelOf(b.binding) - levelOf(a.binding),
  );
}

const pluginOf = ({ binding }: Row) => String(binding.plugin);

function isSetAt({ service, route, consumer }: Place, binding: StoredObject): boolean {
  if (consumer) return binding.consumer === consumer;
  if (route) return binding.route === route;
  if (service) return binding.service === service;
  return scopeOf(binding) === "global";
}

/** The settings for a consumer are left out: there may be thousands of them. */
function isInheritedBy({ route, service }: Place, binding: StoredObject): boolean {
  if (binding.paths) return binding.name === route && binding.enabled !== false;
  if (binding.enabled === false || binding.consumer || binding.route) return false;
  return !binding.service || Boolean(route && binding.service === service);
}

/** Whether settings apply to everything that goes through the place. */
function isForAll({ consumer }: Place, { service, route, ...binding }: StoredObject): boolean {
  return consumer ? !service && !route : !binding.consumer;
}

/** The order is the same for every consumer: only what applies to all of them can move. */
export const isMovable = ({ binding, isOwn }: Row) => isOwn && !binding.consumer;

/** A number, or undefined for the usual place of the plugin. */
export type Move = { priority: number | undefined };

/** The priority that brings a row to the other side of another plugin. Nothing when no number does. */
export function moveBeyond(
  row: Row,
  target: Row,
  rows: Row[],
  manifests: PluginManifest[],
): Move | undefined {
  const { before, others } = around(row, rows);
  const index = others.findIndex(({ plugin }) => plugin === pluginOf(target));
  if (index < 0) return undefined;
  return index < before
    ? firstRoom(row, others, manifests, index, -1)
    : firstRoom(row, others, manifests, index + 1, 1);
}

/** The priority that moves a row by one plugin. Nothing at the ends of the list. */
export function moveByOne(
  row: Row,
  step: -1 | 1,
  rows: Row[],
  manifests: PluginManifest[],
): Move | undefined {
  const { before, others } = around(row, rows);
  return firstRoom(row, others, manifests, before + step, step);
}

interface Neighbour {
  plugin: string;
  position: number;
}

/** The other plugins, once each, and how many of them run before the row. */
function around(row: Row, rows: Row[]) {
  const others: Neighbour[] = [];
  let before = 0;
  for (const [index, other] of rows.entries()) {
    const plugin = pluginOf(other);
    if (plugin === pluginOf(row) || others.some((known) => known.plugin === plugin)) continue;
    if (index < rows.indexOf(row)) before++;
    others.push({ plugin, position: other.position });
  }
  return { before, others };
}

/** Two plugins with neighbouring numbers leave no room between them: goes on in the same direction. */
function firstRoom(
  row: Row,
  others: Neighbour[],
  manifests: PluginManifest[],
  start: number,
  step: -1 | 1,
): Move | undefined {
  const plugin = pluginOf(row);
  const usual = defaultPriority(row.binding, manifests);
  for (let index = start; index >= 0 && index <= others.length; index += step) {
    const [above, below] = [others[index - 1], others[index]];
    // With the same number, the names decide.
    const highest = above ? above.position - Number(!isPriorTo(above.plugin, plugin)) : HIGHEST;
    const lowest = below ? below.position + Number(!isPriorTo(plugin, below.plugin)) : LOWEST;
    if (usual >= lowest && usual <= highest) return { priority: undefined };
    const from = Math.max(lowest, LOWEST, below ? LOWEST : highest - MARGIN);
    const to = Math.min(highest, HIGHEST, above ? HIGHEST : lowest + MARGIN);
    if (from <= to) return { priority: Math.floor((from + to) / 2) };
  }
  return undefined;
}

/** The plugins that usually wait for the authentication, and that run before it here. */
export function beforeAuthentication(rows: Row[], manifests: PluginManifest[]): string[] {
  const applied = rows.filter(({ binding, replacedBy }) => !replacedBy && binding.enabled !== false);
  const usual = ({ binding }: Row) => defaultPriority(binding, manifests);
  const manifestOf = (row: Row) => manifests.find(({ name }) => name === pluginOf(row));
  const early = applied.filter((row, index) => {
    const later = applied.slice(index + 1).filter((other) => usual(other) > usual(row));
    return (
      manifestOf(row)?.phases?.includes("access") &&
      later.some((other) => manifestOf(other)?.category === "authentication")
    );
  });
  return [...new Set(early.map(pluginOf))];
}
