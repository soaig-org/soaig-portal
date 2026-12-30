import type { JsonSchema, ObjectDocument, Settings } from "../api/types";

/** What applies to the fields that a document leaves empty, when their schema does not tell it. */
export type Inherited = Record<string, unknown>;

/** What a route takes from its service when it does not tell it. */
const OF_THE_SERVICE = ["retries", "connect_timeout", "write_timeout", "read_timeout"];

/** The values that a route takes from its service. Before one is chosen, those of a new service. */
export function inheritedByRoute(
  { service: chosen }: ObjectDocument,
  services: ObjectDocument[],
  serviceSchema: JsonSchema,
): Inherited {
  const service = services.find(({ name }) => name === chosen);
  return Object.fromEntries(
    OF_THE_SERVICE.map((field) => [field, service?.[field] ?? serviceSchema.properties?.[field]?.default]),
  );
}

/** The usual port of the protocol, and the limit of the gateways, which is not for gRPC. */
export function inheritedByService({ protocol }: ObjectDocument, settings?: Settings): Inherited {
  const isEncrypted = protocol === "https" || protocol === "grpcs";
  const isGrpc = protocol === "grpc" || protocol === "grpcs";
  return {
    port: isEncrypted ? 443 : 80,
    max_body_size: settings && !isGrpc ? bodyLimitOf(settings) : undefined,
  };
}

/** The bytes that every gateway accepts by default. Undefined when they differ, or when one does not tell. */
function bodyLimitOf({ gateways }: Settings): number | undefined {
  const [limit, ...others] = new Set(
    gateways.map(({ settings }) => settings?.find(({ name }) => name === "SOAIG_MAX_BODY_SIZE")?.value),
  );
  return limit === undefined || others.length > 0 ? undefined : bytesOf(limit);
}

const UNITS = ["", "k", "m", "g"];

/** Reads a size written like the ones of nginx, such as "10m". */
function bytesOf(size: string): number {
  return Number.parseInt(size, 10) * 1024 ** UNITS.indexOf(size.toLowerCase().replace(/^\d+/, ""));
}
