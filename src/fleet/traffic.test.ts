import { describe, expect, it } from "vitest";
import type { Gateway } from "../api/types";
import { gateway } from "../testing/fixtures";
import { NO_TRAFFIC, recordTraffic, type Traffic } from "./traffic";

const START = Date.parse("2026-12-21T12:00:00Z");

/** A report sent some seconds after the start, with counters since the start of the gateway. */
function report(
  seconds: number,
  answers: { ok: number; errors?: number },
  fields: Partial<Gateway> = {},
): Gateway {
  const { status } = gateway();
  return gateway({
    last_seen_at: new Date(START + seconds * 1000).toISOString(),
    status: {
      ...status,
      requests: { "1xx": 0, "2xx": answers.ok, "3xx": 0, "4xx": 0, "5xx": answers.errors ?? 0 },
    },
    ...fields,
  });
}

function record(...answers: Gateway[][]): Traffic {
  return answers.reduce((traffic, items) => {
    const now = Math.max(START, ...items.map((item) => Date.parse(item.last_seen_at)));
    return recordTraffic(traffic, { items, snapshot_version: 7, control_plane_version: "0.4.0" }, now);
  }, NO_TRAFFIC);
}

const lastRate = (traffic: Traffic) => traffic.points.at(-1)?.fleet;

describe("recordTraffic", () => {
  it("needs two reports", () => {
    expect(record([report(0, { ok: 100 })]).points).toEqual([]);
  });

  it("divides the new requests by the time between two reports", () => {
    const traffic = record([report(0, { ok: 100 })], [report(10, { ok: 180, errors: 20 })]);
    expect(lastRate(traffic)).toEqual({ total: 10, errors: 2 });
  });

  it("adds up the gateways", () => {
    const traffic = record(
      [report(0, { ok: 0 }, { name: "a" }), report(0, { ok: 0 }, { name: "b" })],
      [report(10, { ok: 100 }, { name: "a" }), report(10, { ok: 50 }, { name: "b" })],
    );
    expect(lastRate(traffic)?.total).toBe(15);
    expect(traffic.points[0]?.gateways.b?.total).toBe(5);
  });

  it("ignores an acknowledgement, which repeats the counters of the last report", () => {
    const traffic = record([report(0, { ok: 0 })], [report(4, { ok: 0 })], [report(10, { ok: 100 })]);
    expect(traffic.points.map(({ fleet }) => fleet.total)).toEqual([10]);
  });

  it("follows the pace of each gateway", () => {
    const every = (report_period: number) => ({ report_period });
    const traffic = record(
      [report(0, { ok: 0 }, every(2))],
      [report(1, { ok: 0 }, every(2))],
      [report(2, { ok: 100 }, every(2))],
    );
    expect(traffic.points.map(({ fleet }) => fleet.total)).toEqual([50]);
  });

  it("starts again with a gateway that restarted", () => {
    const { status } = report(10, { ok: 5 });
    const restarted = report(10, { ok: 5 }, { status: { ...status, started_at: 1 } });
    expect(record([report(0, { ok: 1000 })], [restarted]).points).toEqual([]);
  });

  it("does not count a gateway that is offline", () => {
    const silent = report(10, { ok: 100 }, { state: "offline" });
    expect(record([report(0, { ok: 0 })], [report(10, { ok: 100 })], [silent]).points).toHaveLength(1);
  });

  it("waits for the first report of a new gateway", () => {
    expect(record([gateway({ status: null })]).reports).toEqual({});
  });

  it("forgets what is older than an hour", () => {
    const traffic = record([report(0, { ok: 0 })], [report(10, { ok: 10 })], [report(4000, { ok: 20 })]);
    expect(traffic.points).toHaveLength(1);
  });
});
