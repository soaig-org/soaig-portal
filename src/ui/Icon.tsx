/** Outlines on a grid of 24, drawn for the portal. */
const PATHS = {
  audit: "M12 21a9 9 0 1 0-9-9M3 6v6h6M12 7v5l3 3",
  down: "M12 5v14M6 13l6 6 6-6",
  back: "M15 5l-7 7 7 7",
  close: "M6 6l12 12M18 6L6 18",
  clusters:
    "M12 3l4 2.3v4.6l-4 2.3-4-2.3V5.3zM7 12l4 2.3v4.6L7 21.2l-4-2.3v-4.6zM17 12l4 2.3v4.6l-4 2.3-4-2.3v-4.6z",
  code: "M8 7l-5 5 5 5M16 7l5 5-5 5M14 4l-4 16",
  configuration: "M7 3h7l4 4v14H7zM14 3v4h4M10 12h5M10 16h5",
  consumers: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4.5 20.5c.8-3.6 3.8-5.5 7.5-5.5s6.7 1.9 7.5 5.5",
  copy: "M9 9h11v11H9zM5 15H4V4h11v1",
  costs: "M5 3h14v18l-3.5-2-3.5 2-3.5-2L5 21zM9 8h6M9 12h6",
  email: "M3 6h18v12H3zM3 7l9 6 9-6",
  fleet: "M3 12h4l3-7 4 14 3-7h4",
  forward: "M9 5l7 7-7 7",
  fullScreen: "M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5",
  infrastructure: "M3 9h6v6H3zM15 3h6v6h-6zM15 15h6v6h-6zM9 12h3M15 6h-3v12h3",
  keys: "M8 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM12 12h9M18 12v4M15 12v3",
  language: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM3 12h18M12 3c5 5 5 13 0 18M12 3c-5 5-5 13 0 18",
  leave: "M10 4H5v16h5M9 12h12M17 8l4 4-4 4",
  leaveFullScreen: "M9 4v5H4M20 9h-5V4M15 20v-5h5M4 15h5v5",
  marketplace: "M12 3l8 4.5v9L12 21l-8-4.5v-9zM4 7.5l8 4.5 8-4.5M12 12v9",
  menu: "M4 7h16M4 12h16M4 17h16",
  narrowMenu: "M4 5h16v14H4zM9 5v14M16 9.5L13.5 12l2.5 2.5",
  pause: "M8.5 5v14M15.5 5v14",
  play: "M7 4.5v15l12-7.5z",
  plugins: "M9 3v5M15 3v5M6 8h12v4a6 6 0 0 1-12 0zM12 18v3",
  plus: "M12 5v14M5 12h14",
  quotas: "M4.5 18a9 9 0 1 1 15 0M12 13l4-4M12 14.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3z",
  reset: "M4 12a8 8 0 1 0 2.6-5.9L4 8.5M4 3.5v5h5",
  routes:
    "M6 20a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM18 8a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM8 18h6a3 3 0 0 0 0-6h-4a3 3 0 0 1 0-6h6",
  search: "M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM16 16l5 5",
  security: "M12 3l7.5 3v5.5c0 4.6-3 7.9-7.5 9.5-4.5-1.6-7.5-4.9-7.5-9.5V6zM9 12l2.2 2.2L15.2 10",
  services: "M4 5h16v6H4zM4 13h16v6H4zM8 8h.01M8 16h.01",
  settings:
    "M10.3 5.5L10.5 2.8L13.5 2.8L13.7 5.5L15.4 6.2L17.5 4.5L19.5 6.5L17.8 8.7L18.5 10.3L21.2 10.5L21.2 13.5L18.5 13.7L17.8 15.3L19.5 17.5L17.5 19.5L15.4 17.8L13.7 18.5L13.5 21.2L10.5 21.2L10.3 18.5L8.7 17.8L6.5 19.5L4.5 17.5L6.2 15.3L5.5 13.7L2.8 13.5L2.8 10.5L5.5 10.3L6.2 8.6L4.5 6.5L6.5 4.5L8.6 6.2zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z",
  theme: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 3v18M12 8l6-3M12 12l9-3M12 16l9-3M12 20l7-2.5",
  up: "M12 19V5M6 11l6-6 6 6",
  upstreams: "M3 12h5M8 12c5 0 4-6 9-6h4M8 12c5 0 4 6 9 6h4M8 12h13",
  users:
    "M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2.5 20c.6-3.4 3-5.2 6.5-5.2s5.9 1.8 6.5 5.2M16 4.3a3.5 3.5 0 0 1 0 6.4M18 15.3c1.9.7 3.1 2.3 3.5 4.7",
  widenMenu: "M4 5h16v14H4zM9 5v14M13.5 9.5L16 12l-2.5 2.5",
  workspaces: "M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z",
} as const;

export type IconName = keyof typeof PATHS;

export function Icon({ name }: { name: IconName }) {
  return (
    <svg className="icon" viewBox="0 0 24 24" aria-hidden="true">
      <path d={PATHS[name]} />
    </svg>
  );
}
