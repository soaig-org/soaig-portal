import { describe, expect, it, vi } from "vitest";
import { ApiError, bearer, createAdminApi, objectPath } from "./client";

function answerWith(...responses: Response[]) {
  const fetch = vi.fn(async (_path: string, _init: RequestInit) => responses.shift() as Response);
  vi.stubGlobal("fetch", fetch);
  return fetch;
}

describe("objectPath", () => {
  it("escapes the names", () => {
    expect(objectPath("a/b", "routes", "c d")).toBe("/v1/workspaces/a%2Fb/routes/c%20d");
  });
});

describe("createAdminApi", () => {
  it("sends the token", async () => {
    const fetch = answerWith(Response.json({ version: 3 }));
    expect(await createAdminApi(bearer("secret")).snapshot()).toEqual({ version: 3 });
    expect(fetch.mock.calls[0]?.[1].headers).toEqual({ Authorization: "Bearer secret" });
  });

  it("opens a session without a token", async () => {
    const fetch = answerWith(Response.json({ token: "session" }));
    expect(await createAdminApi().openSession("alice", "secret")).toEqual({ token: "session" });
    expect(fetch.mock.calls[0]?.[1].headers).toEqual({ "Content-Type": "application/json" });
  });

  it("follows the pages of a list", async () => {
    const fetch = answerWith(
      Response.json({ items: [{ name: "a" }], next: "a" }),
      Response.json({ items: [{ name: "b" }] }),
    );
    const objects = await createAdminApi("secret").list("default", "services");
    expect(objects.map(({ name }) => name)).toEqual(["a", "b"]);
    expect(fetch.mock.calls[1]?.[0]).toBe("/v1/workspaces/default/services?limit=1000&after=a");
  });

  it("reports the problems of a refused configuration", async () => {
    const problems = [{ path: "host", message: "is wrong" }];
    answerWith(Response.json({ error: { message: "Not valid.", problems } }, { status: 422 }));
    const failure = createAdminApi("secret").create("default", "services", {});
    await expect(failure).rejects.toEqual(new ApiError(422, "Not valid.", problems));
  });

  it("explains an answer that does not come from the control plane", async () => {
    answerWith(new Response("<html>", { status: 502 }));
    await expect(createAdminApi(bearer("secret")).snapshot()).rejects.toThrow(
      "The control plane answered with status 502.",
    );
  });

  it("explains the absence of answer", async () => {
    vi.stubGlobal("fetch", () => Promise.reject(new TypeError("Failed to fetch")));
    await expect(createAdminApi(bearer("secret")).snapshot()).rejects.toMatchObject({
      status: 0,
      message: "The control plane does not answer.",
    });
  });

  it("tells when the token is refused", async () => {
    answerWith(Response.json({ error: { message: "No." } }, { status: 401 }));
    const onUnauthorized = vi.fn();
    await expect(createAdminApi("secret", onUnauthorized).snapshot()).rejects.toThrow("No.");
    expect(onUnauthorized).toHaveBeenCalledOnce();
  });
});
