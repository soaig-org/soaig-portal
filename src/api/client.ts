import type {
  Change,
  GatewayList,
  JsonSchema,
  Kind,
  ObjectDocument,
  PluginManifest,
  Problem,
  Snapshot,
  StoredObject,
  Workspace,
} from "./types";

const PAGE_SIZE = 1000;

/** An answer of the Admin API that is not a success, or no answer at all (status 0). */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly problems: Problem[] = [],
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export interface AdminApi {
  snapshot(): Promise<Snapshot>;
  gateways(): Promise<GatewayList>;
  pluginManifests(): Promise<PluginManifest[]>;
  /** JSON Schema of the objects of a kind. */
  schema(kind: Kind): Promise<JsonSchema>;
  workspaces(): Promise<Workspace[]>;
  createWorkspace(name: string): Promise<Workspace>;
  deleteWorkspace(name: string): Promise<void>;
  /** Every object of a kind, by name. */
  list(workspace: string, kind: Kind): Promise<StoredObject[]>;
  get(workspace: string, kind: Kind, name: string): Promise<StoredObject>;
  create(workspace: string, kind: Kind, document: ObjectDocument): Promise<StoredObject>;
  replace(workspace: string, kind: Kind, name: string, document: ObjectDocument): Promise<StoredObject>;
  delete(workspace: string, kind: Kind, name: string): Promise<void>;
  /** Brings a workspace to the state of a declarative file, or only lists the changes. */
  apply(workspace: string, yaml: string, options: { dryRun: boolean }): Promise<Change[]>;
}

/** Path of an object, or of its collection when there is no name. */
export function objectPath(workspace: string, kind: Kind, name?: string): string {
  const collection = `/v1/workspaces/${encodeURIComponent(workspace)}/${kind}`;
  return name === undefined ? collection : `${collection}/${encodeURIComponent(name)}`;
}

/**
 * Client of the Admin API, which is served on the same origin as the portal.
 * onUnauthorized is called when the token is refused.
 */
export function createAdminApi(token: string, onUnauthorized: () => void = () => {}): AdminApi {
  async function request<T>(method: string, path: string, body?: string, contentType = "application/json") {
    const headers: Record<string, string> = { Authorization: `Bearer ${token}` };
    if (body !== undefined) headers["Content-Type"] = contentType;
    let response: Response;
    try {
      response = await fetch(path, { method, headers, body, cache: "no-store" });
    } catch {
      throw new ApiError(0, "The control plane does not answer.");
    }
    if (response.status === 401) onUnauthorized();
    if (!response.ok) throw await errorOf(response);
    return (response.status === 204 ? undefined : await response.json()) as T;
  }

  const items = async <T>(path: string) => (await request<{ items: T[] }>("GET", path)).items;

  return {
    snapshot: () => request("GET", "/v1/snapshot"),
    gateways: () => request("GET", "/v1/data-planes"),
    pluginManifests: () => items("/v1/plugins"),
    schema: (kind) => request("GET", `/schemas/${kind.slice(0, -1)}.json`),
    workspaces: () => items("/v1/workspaces"),
    createWorkspace: (name) => request("POST", "/v1/workspaces", JSON.stringify({ name })),
    deleteWorkspace: (name) => request("DELETE", `/v1/workspaces/${encodeURIComponent(name)}`),
    async list(workspace, kind) {
      const objects: StoredObject[] = [];
      let after: string | undefined;
      do {
        const query = new URLSearchParams({ limit: String(PAGE_SIZE), ...(after && { after }) });
        const page = await request<{ items: StoredObject[]; next?: string }>(
          "GET",
          `${objectPath(workspace, kind)}?${query}`,
        );
        objects.push(...page.items);
        after = page.next;
      } while (after);
      return objects;
    },
    get: (workspace, kind, name) => request("GET", objectPath(workspace, kind, name)),
    create: (workspace, kind, document) =>
      request("POST", objectPath(workspace, kind), JSON.stringify(document)),
    replace: (workspace, kind, name, document) =>
      request("PUT", objectPath(workspace, kind, name), JSON.stringify(document)),
    delete: (workspace, kind, name) => request("DELETE", objectPath(workspace, kind, name)),
    async apply(workspace, yaml, { dryRun }) {
      const path = `/v1/workspaces/${encodeURIComponent(workspace)}/config${dryRun ? "?dry_run=true" : ""}`;
      return (await request<{ changes: Change[] }>("PUT", path, yaml, "application/yaml")).changes;
    },
  };
}

async function errorOf(response: Response): Promise<ApiError> {
  try {
    const { error } = await response.json();
    return new ApiError(response.status, error.message, error.problems);
  } catch {
    // A proxy in front of the control plane may answer with something else than JSON.
    return new ApiError(response.status, `The control plane answered with status ${response.status}.`);
  }
}
