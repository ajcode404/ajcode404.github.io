// Base-aware URLs. The site is served from a sub-path on GitHub Pages (`base` in astro.config.mjs),
// so every internal link and asset must go through `href`, never a bare "/path".

/** Joins a base ("/portfolio/", "/portfolio" or "/") with a root-relative path ("/about/"). */
export function joinBase(base: string, path: string): string {
  const b = base.replace(/\/+$/, "");
  const p = path.startsWith("/") ? path : `/${path}`;
  return `${b}${p}`;
}

/** Strips the base from a path, so "/portfolio/writing/" becomes "/writing/". */
export function stripBase(base: string, path: string): string {
  const b = base.replace(/\/+$/, "");
  if (b && (path === b || path.startsWith(`${b}/`))) return path.slice(b.length) || "/";
  return path;
}

/** Internal link or asset URL: `href("/")` is "/portfolio/", `href("/about/")` is "/portfolio/about/". */
export function href(path: string): string {
  return joinBase(import.meta.env.BASE_URL, path);
}

/** Absolute URL for canonical, Open Graph, RSS and feed links. */
export function absoluteUrl(path: string, site: URL | string): string {
  return new URL(href(path), site).toString();
}
