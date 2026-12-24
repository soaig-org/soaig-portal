// Draws the map of the page Fleet, in src/fleet/worldMap.ts: node tools/world-map.mjs
// The shapes come from Natural Earth, in the public domain. The map shows no border, as
// people do not agree on all of them.
import { writeFileSync } from "node:fs";

const SOURCE = "https://raw.githubusercontent.com/nvkelso/natural-earth-vector/v5.1.2/geojson";
const WIDTH = 1000;
/** Nobody calls an API from further south, and the map gains a fifth of its height. */
const SOUTH = -57;
const NORTH = 84;

async function read(name) {
  const response = await fetch(`${SOURCE}/${name}.geojson`);
  if (!response.ok) throw new Error(`${name}: ${response.status}`);
  return (await response.json()).features;
}

/** The projection Equal Earth keeps the areas: no continent looks larger than it is. */
function project(longitude, latitude) {
  const [a1, a2, a3, a4] = [1.340264, -0.081106, 0.000893, 0.003796];
  const root = Math.sqrt(3) / 2;
  const angle = Math.asin(root * Math.sin((latitude * Math.PI) / 180));
  const square = angle ** 2;
  const sixth = square ** 3;
  return [
    (((longitude * Math.PI) / 180) * Math.cos(angle)) /
      (root * (a1 + 3 * a2 * square + sixth * (7 * a3 + 9 * a4 * square))),
    -angle * (a1 + a2 * square + sixth * (a3 + a4 * square)),
  ];
}

const east = project(180, 0)[0];
const top = project(0, NORTH)[1];
const scale = WIDTH / (2 * east);
const height = Math.round((project(0, SOUTH)[1] - top) * scale);

function place([longitude, latitude]) {
  const [x, y] = project(longitude, latitude);
  return [Math.round((x + east) * scale), Math.round((y - top) * scale)];
}

/** A closed line, without the points that rounding has joined. */
function draw(ring) {
  const points = ring.map((point) => place(point).join(" "));
  const distinct = points.filter((point, i) => point !== points[i - 1]);
  return distinct.length > 3 ? `M${distinct.slice(0, -1).join("L")}Z` : "";
}

function drawLand(features) {
  return features
    .flatMap(({ geometry }) => (geometry.type === "Polygon" ? [geometry.coordinates] : geometry.coordinates))
    .filter(([outline]) => outline.some(([, latitude]) => latitude > SOUTH))
    .flatMap((rings) => rings.map(draw))
    .join("");
}

/** Where to write the name of each country. The most populated part speaks for all of it. */
function placeCountries(features) {
  const parts = features
    .map(({ properties }) => properties)
    .filter(({ ISO_A2_EH, LABEL_Y }) => /^[A-Z]{2}$/.test(ISO_A2_EH) && LABEL_Y > SOUTH)
    .sort((a, b) => a.POP_EST - b.POP_EST);
  const places = new Map(parts.map((part) => [part.ISO_A2_EH, place([part.LABEL_X, part.LABEL_Y])]));
  return [...places].sort(([a], [b]) => (a < b ? -1 : 1));
}

const land = drawLand(await read("ne_110m_land"));
const countries = placeCountries(await read("ne_10m_admin_0_map_units"));

writeFileSync(
  new URL("../src/fleet/worldMap.ts", import.meta.url),
  `// Written by tools/world-map.mjs, from Natural Earth. Do not edit.

export const MAP_WIDTH = ${WIDTH};
export const MAP_HEIGHT = ${height};

/** The land, without borders. */
export const LAND =
  "${land}";

/** Center of each country, by code of two letters. */
export const PLACES: Record<string, [x: number, y: number]> = {
${countries.map(([code, point]) => `  ${code}: [${point.join(", ")}],`).join("\n")}
};
`,
);
