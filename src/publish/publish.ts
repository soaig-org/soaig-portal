import type { AdminApi } from "../api/client";
import { KINDS, type Kind, type ObjectDocument } from "../api/types";
import { documentOf, yamlOf } from "../objects/document";

export interface Publication {
  /** Address of the API. Without it, the gateway answers itself with a sample. */
  address?: string;
  /** Where the gateways serve it, such as /orders. */
  path: string;
  /** Whether each call needs a key. */
  needsKey: boolean;
}

/** What someone needs to call the API. */
export interface Published {
  /** Of its service and of its route. */
  name: string;
  path: string;
  /** What the sample answers. Absent for a real API. */
  answer?: string;
  /** Only known now: Soaig keeps a hash of it. */
  key?: string;
}

const SAMPLE = '{"message": "Hello from Soaig"}';

/** The gateways do not call this host: the plugin mock answers first. */
const NO_HOST = "sample.invalid";

/** Creates everything that an API needs, at once: it is never open to calls without a key in between. */
export async function publish(
  api: AdminApi,
  workspace: string,
  publication: Publication,
): Promise<Published> {
  const { path, needsKey } = publication;
  const name = nameOf(path);
  const consumer = `${name}-client`;
  const added = describe(publication, name, consumer);
  const kinds = KINDS.filter((kind) => added[kind]);
  const sections = await Promise.all(
    kinds.map(async (kind) => {
      const existing = (await api.list(workspace, kind)).map(documentOf);
      const names = new Set(added[kind]?.map((object) => object.name));
      if (existing.some((object) => names.has(object.name)))
        throw new Error("Something already has the name of this path. Choose another one.");
      return [kind, [...existing, ...(added[kind] ?? [])]];
    }),
  );
  const declaration = yamlOf({ format: "soaig/v1", workspace, ...Object.fromEntries(sections) });
  await api.apply(workspace, declaration, { dryRun: false });
  const published = { name, path, ...(!publication.address && { answer: SAMPLE }) };
  if (!needsKey) return published;
  const { key } = await api.create(workspace, "keys", { name: `${name}-key`, consumer });
  return { ...published, key: String(key) };
}

function describe(
  { address, path, needsKey }: Publication,
  name: string,
  consumer: string,
): Partial<Record<Kind, ObjectDocument[]>> {
  const plugins = [
    ...(needsKey ? [{ name: `${name}-key-auth`, plugin: "key-auth", service: name }] : []),
    ...(address ? [] : [{ name: `${name}-mock`, plugin: "mock", service: name, config: { body: SAMPLE } }]),
  ];
  return {
    services: [{ name, ...(address ? targetOf(address) : { host: NO_HOST }) }],
    routes: [{ name, service: name, paths: [path] }],
    ...(needsKey && { consumers: [{ name: consumer }] }),
    ...(plugins.length > 0 && { plugins }),
  };
}

/** /shop/orders gives shop-orders. */
const nameOf = (path: string) =>
  path
    .split(/[^A-Za-z0-9._]+/)
    .filter(Boolean)
    .join("-")
    .replace(/^[._]+/, "") || "api";

function targetOf(address: string): ObjectDocument {
  const { protocol, hostname, port, pathname } = new URL(address);
  return {
    protocol: protocol.slice(0, -1),
    host: hostname.replace(/^\[|\]$/g, ""),
    ...(port && { port: Number(port) }),
    ...(pathname !== "/" && { path: pathname.replace(/\/$/, "") }),
  };
}

/** The command that calls the API. */
export function toCall(gateway: string, { path, key }: Published): string {
  const header = key ? ` -H 'X-API-Key: ${key}'` : "";
  return `curl${header} '${gateway.replace(/\/$/, "")}${path}'`;
}
