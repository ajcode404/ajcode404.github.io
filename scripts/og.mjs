#!/usr/bin/env node
// Generates public/og.png (1200x630) from an inline SVG. Run with `npm run og` and commit the result.
// The site's fonts ship as WOFF2, which resvg can't read, so this uses system fonts (Inter if installed,
// then Helvetica Neue / Arial; Menlo / DejaVu Sans Mono for the mono label).
import { writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { Resvg } from "@resvg/resvg-js";
import { profile } from "../src/data/profile.ts";

const W = 1200, H = 630;
const c = { bg: "#fafaf7", fg: "#16181a", muted: "#5d6368", accent: "#187a4e", border: "#e3e3dc" };
const sans = "Inter, 'Helvetica Neue', Helvetica, Arial, sans-serif";
const mono = "'JetBrains Mono', Menlo, 'DejaVu Sans Mono', monospace";

// The spec's hero line, broken by hand (SVG text doesn't wrap).
const hero = [
  "I build payment systems that have to work the",
  "same way in very different places: a tap in Dublin,",
  "a UPI collect request in Mumbai, a marketplace",
  "payout in Amsterdam.",
];
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");

const places = ["Dublin", "Mumbai", "Amsterdam"];
const flow = places.map((p, i) => {
  const x = 80 + i * 190;
  const node = `<circle cx="${x}" cy="548" r="7" fill="${c.accent}"/>`
    + `<text x="${x + 18}" y="555" font-family="${mono}" font-size="20" fill="${c.muted}">${p}</text>`;
  const edge = i < places.length - 1 ? `<line x1="${x + 18 + p.length * 12 + 10}" y1="548" x2="${x + 180}" y2="548" stroke="${c.border}" stroke-width="2"/>` : "";
  return node + edge;
}).join("");

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <rect width="${W}" height="${H}" fill="${c.bg}"/>
  <rect width="${W}" height="10" fill="${c.accent}"/>
  <text x="80" y="120" font-family="${mono}" font-size="26" font-weight="600" letter-spacing="3" fill="${c.accent}">${esc(profile.name.toUpperCase())}</text>
  ${hero.map((line, i) => `<text x="80" y="${210 + i * 60}" font-family="${sans}" font-size="42" font-weight="600" fill="${c.fg}">${esc(line)}</text>`).join("\n  ")}
  ${flow}
  <text x="${W - 80}" y="555" text-anchor="end" font-family="${sans}" font-size="22" fill="${c.muted}">Backend engineer · ${esc(profile.location)}</text>
</svg>`;

const png = new Resvg(svg, {
  fitTo: { mode: "width", value: W },
  font: { loadSystemFonts: true, defaultFontFamily: "Helvetica Neue" },
}).render().asPng();

const out = fileURLToPath(new URL("../public/og.png", import.meta.url));
await writeFile(out, png);
console.log(`og: wrote ${out} (${png.length} bytes)`);
