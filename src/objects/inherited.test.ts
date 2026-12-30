import { expect, it } from "vitest";
import type { Settings } from "../api/types";
import { inheritedByService } from "./inherited";

const limit = { name: "SOAIG_MAX_BODY_SIZE", value: "512K", changed: true, hidden: false };
const settings: Settings = { control_plane: [], gateways: [{ name: "one", settings: [limit] }] };

it.each([
  [undefined, 80, 524288],
  ["http", 80, 524288],
  ["https", 443, 524288],
  ["grpc", 80, undefined],
  ["grpcs", 443, undefined],
])("knows the port and the limit of a service in %s", (protocol, port, max_body_size) => {
  expect(inheritedByService({ protocol }, settings)).toEqual({ port, max_body_size });
});
