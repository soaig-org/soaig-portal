import { useId } from "react";
import { DEFAULT_DRAWING, PLUGIN_DRAWINGS } from "./pluginDrawings";

/** The logo of a plugin, in the colors of the site. */
export function PluginLogo({ plugin }: { plugin: string }) {
  const gradient = useId();
  const { tint, line = "" } = PLUGIN_DRAWINGS.get(plugin) ?? DEFAULT_DRAWING;
  return (
    <svg className="plugin-logo" viewBox="0 0 24 24" aria-hidden="true">
      <linearGradient id={gradient} gradientUnits="userSpaceOnUse" x1="3" y1="3" x2="21" y2="21">
        <stop offset="0" stopColor="#ff9f45" />
        <stop offset="0.5" stopColor="#ff7a9c" />
        <stop offset="1" stopColor="#9c86ff" />
      </linearGradient>
      <g stroke={`url(#${gradient})`}>
        <path d={tint} fill={`url(#${gradient})`} fillOpacity="0.28" />
        <path d={line} fill="none" />
      </g>
    </svg>
  );
}
