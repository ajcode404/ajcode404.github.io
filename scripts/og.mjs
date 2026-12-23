#!/usr/bin/env node
// Generates public/og.png (1200x630) from an inline SVG. Run with `npm run og` and commit the result.
// Terminal style, matching the site. The site's fonts ship as WOFF2, which resvg can't read, so this
// uses system monospace fonts (JetBrains Mono if installed, then Menlo / DejaVu Sans Mono).
import { writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { Resvg } from "@resvg/resvg-js";
import { profile } from "../src/data/profile.ts";

const W = 1200, H = 630;
const c = {
  bg: "#0d1117", win: "#161b22", bar: "#1f252e", border: "#30363d",
  fg: "#c9d1d9", muted: "#8b949e", accent: "#3fb950", cyan: "#58a6ff",
};
const mono = "'JetBrains Mono', Menlo, 'DejaVu Sans Mono', monospace";
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");

// The hero line, broken by hand (SVG text doesn't wrap).
const hero = [
  "I have worked on payment systems: UPI payments",
  "in India, in-person Visa and Mastercard payments,",
  "and seller payouts for an online marketplace.",
];
const X = 96;
const text = (y, parts, size = 30) =>
  `<text x="${X}" y="${y}" font-family="${mono}" font-size="${size}" xml:space="preserve">${parts
    .map(([t, fill, weight = 400]) => `<tspan fill="${fill}" font-weight="${weight}">${esc(t)}</tspan>`)
    .join("")}</text>`;

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <rect width="${W}" height="${H}" fill="${c.bg}"/>
  <rect x="48" y="44" width="${W - 96}" height="${H - 88}" rx="12" fill="${c.win}" stroke="${c.border}" stroke-width="2"/>
  <path d="M49 56 a11 11 0 0 1 11 -11 h${W - 120} a11 11 0 0 1 11 11 v40 h-${W - 98} z" fill="${c.bar}"/>
  <line x1="48" y1="96" x2="${W - 48}" y2="96" stroke="${c.border}" stroke-width="2"/>
  <circle cx="80" cy="70" r="9" fill="#ff5f57"/><circle cx="108" cy="70" r="9" fill="#febc2e"/><circle cx="136" cy="70" r="9" fill="#28c840"/>
  <text x="${W / 2}" y="77" text-anchor="middle" font-family="${mono}" font-size="20" fill="${c.muted}">akash@amsterdam: ~</text>
  ${text(168, [["$ ", c.accent, 600], ["whoami", c.fg]])}
  ${text(214, [[profile.name, c.fg, 600], [` — backend engineer in ${profile.location}`, c.muted]])}
  ${text(286, [["$ ", c.accent, 600], ["cat intro.txt", c.fg]])}
  ${hero.map((l, i) => text(338 + i * 50, [[l, c.fg, 600]], 32)).join("\n  ")}
  ${text(530, [["$ ", c.accent, 600], ["\u258c", c.accent]])}
  <text x="${W - 96}" y="530" text-anchor="end" font-family="${mono}" font-size="22" fill="${c.cyan}">ajcode404.github.io</text>
</svg>`;

const png = new Resvg(svg, {
  fitTo: { mode: "width", value: W },
  font: { loadSystemFonts: true, defaultFontFamily: "Menlo" },
}).render().asPng();

const out = fileURLToPath(new URL("../public/og.png", import.meta.url));
await writeFile(out, png);
console.log(`og: wrote ${out} (${png.length} bytes)`);
