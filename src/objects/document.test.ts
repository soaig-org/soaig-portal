import { expect, it } from "vitest";
import { stored } from "../testing/fixtures";
import { documentOf, toCurl, toYaml } from "./document";
import { addressOf, matchOf } from "./kinds";

it("leaves out what the control plane adds", () => {
  expect(documentOf(stored("orders", { host: "a" }))).toEqual({ name: "orders", host: "a" });
});

it("writes an entry of a declarative file", () => {
  expect(toYaml("services", { name: "orders", port: 80 })).toBe(
    "services:\n  - name: orders\n    port: 80\n",
  );
});

it("quotes the texts that soaigctl would read as a date or a number", () => {
  expect(toYaml("plugins", { name: "1_000", config: { "anthropic-version": "2023-06-01" } })).toBe(
    'plugins:\n  - name: "1_000"\n    config:\n      anthropic-version: "2023-06-01"\n',
  );
});

it("protects the quotes in a shell command", () => {
  expect(toCurl("default", "consumers", { custom_id: "it's" })).toContain(`"it'\\''s"`);
  expect(toCurl("default", "consumers", {})).toContain("/consumers/NAME");
});

it("writes the address of a service", () => {
  expect(addressOf(stored("a", { protocol: "https", host: "b.com", path: "/v2" }))).toBe("https://b.com/v2");
  expect(addressOf(stored("a", { protocol: "http", host: "b", port: 81, path: "/" }))).toBe("http://b:81");
});

it("writes the requests of a route", () => {
  expect(matchOf(stored("a", { methods: ["GET", "POST"], hosts: ["b.com"], paths: ["/c", "/d"] }))).toBe(
    "GET, POST b.com/c, b.com/d",
  );
  expect(matchOf(stored("a", { hosts: ["b.com"] }))).toBe("b.com/");
});
