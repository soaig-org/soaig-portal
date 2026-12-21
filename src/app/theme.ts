export const THEMES = ["system", "light", "dark"] as const;
export type Theme = (typeof THEMES)[number];

const THEME_KEY = "soaig.theme";

export function savedTheme(): Theme {
  return THEMES.find((theme) => theme === localStorage.getItem(THEME_KEY)) ?? "system";
}

/** The style sheet follows color-scheme, with light-dark(). */
export function applyTheme(theme: Theme) {
  localStorage.setItem(THEME_KEY, theme);
  document.documentElement.style.colorScheme = theme === "system" ? "light dark" : theme;
}
