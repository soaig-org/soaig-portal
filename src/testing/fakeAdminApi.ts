import { vi } from "vitest";
import { type Change, type Gateway, KINDS, type Kind, type StoredObject } from "../api/types";
import { gateway, MANIFESTS, SCHEMAS, stored } from "./fixtures";

export const TOKEN = "test-token";

interface Failure {
  status: number;
  body: unknown;
}

/** An Admin API in memory, behind fetch. Tests read and change its fields. */
export class FakeAdminApi {
  version = 7;
  gateways: Gateway[] = [gateway()];
  workspaces = ["default", "staging"];
  objects: Record<Kind, StoredObject[]> = {
    services: [stored("orders", { protocol: "http", host: "orders.internal", port: 8080, path: "/" })],
    routes: [stored("orders", { service: "orders", paths: ["/orders"], strip_path: true })],
    upstreams: [stored("pool", { targets: [{ host: "10.0.0.1", port: 80 }] })],
    consumers: [stored("mobile-app", { groups: ["partners"] })],
    keys: [stored("mobile-key", { consumer: "mobile-app", sha256: "ab" })],
    plugins: [
      stored("orders-quota", { plugin: "rate-limiting", enabled: true, route: "orders", config: {} }),
    ],
  };
  changes: Change[] = [];
  /** Every request, as "METHOD path". */
  requests: string[] = [];
  bodies: string[] = [];
  private failures = new Map<string, Failure>();

  constructor() {
    vi.stubGlobal("fetch", (path: string, init: RequestInit) => this.fetch(path, init));
  }

  /** Makes a request fail, once. */
  fail(request: string, status: number, message: string, problems?: unknown[]) {
    this.failures.set(request, { status, body: { error: { code: "test", message, problems } } });
  }

  private async fetch(path: string, { method = "GET", headers, body }: RequestInit): Promise<Response> {
    const request = `${method} ${path}`;
    this.requests.push(request);
    if (body) this.bodies.push(String(body));

    const failure = this.failures.get(request);
    if (failure) {
      this.failures.delete(request);
      return Response.json(failure.body, { status: failure.status });
    }
    if (new Headers(headers).get("Authorization") !== `Bearer ${TOKEN}`) {
      const message = "A valid administrator token is required.";
      return Response.json({ error: { code: "unauthorized", message } }, { status: 401 });
    }
    return this.answer(method, new URL(path, "http://admin"), String(body ?? ""));
  }

  private answer(method: string, { pathname }: URL, body: string): Response {
    const created = "2026-12-21T12:00:00Z";
    if (pathname === "/v1/snapshot") return Response.json({ version: this.version, created_at: created });
    if (pathname === "/v1/data-planes")
      return Response.json({ items: this.gateways, snapshot_version: this.version });
    if (pathname === "/v1/plugins") return Response.json({ items: MANIFESTS });
    if (pathname.startsWith("/schemas/")) {
      const kind = KINDS.find((candidate) => pathname === `/schemas/${candidate.slice(0, -1)}.json`);
      return Response.json(kind && SCHEMAS[kind]);
    }

    const [, , , workspace = "", collection, name] = pathname.split("/").map(decodeURIComponent);
    if (!workspace) {
      if (method === "POST") this.workspaces.push(JSON.parse(body).name);
      return Response.json({ items: this.workspaces.map((name) => ({ name, created_at: created })) });
    }
    if (!collection) {
      this.workspaces = this.workspaces.filter((other) => other !== workspace);
      return new Response(null, { status: 204 });
    }
    if (collection === "config") return Response.json({ changes: this.changes });
    return this.answerObjects(method, collection as Kind, name, body);
  }

  private answerObjects(method: string, kind: Kind, name: string | undefined, body: string): Response {
    const others = this.objects[kind].filter((object) => object.name !== name);
    if (method === "POST" || method === "PUT") {
      const document = JSON.parse(body);
      const object = stored(document.name, { ...document, updated_at: new Date().toISOString() });
      this.objects[kind] = [...others, object];
      const key = kind === "keys" && method === "POST" ? { key: "soaig_secret" } : {};
      return Response.json({ ...object, ...key });
    }
    if (method === "DELETE") {
      this.objects[kind] = others;
      return new Response(null, { status: 204 });
    }
    if (!name) return Response.json({ items: this.objects[kind] });
    const object = this.objects[kind].find((candidate) => candidate.name === name);
    if (object) return Response.json(object);
    const message = "This object does not exist.";
    return Response.json({ error: { code: "not_found", message } }, { status: 404 });
  }
}
