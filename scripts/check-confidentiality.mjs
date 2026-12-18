#!/usr/bin/env node
// Fails the build if built output leaks things the public site must never show:
//   - private blocked terms, e.g. CV figures (list kept out of the repo; see scripts/blocked-terms.mjs)
//   - the phone number or the +31 country code
//   - employer names anywhere except the About page's Experience timeline
//   - any page or link for a writing entry that is still a draft
//   - root-relative URLs (href="/..." or src="/...") that escape the site's base path
// Shipped JavaScript (dist/**/*.js) is scanned too, as raw text, for employer names and the phone number.
// Run after `npm run build`: `npm run check:confidential`.
import { readdir, readFile, stat } from "node:fs/promises";
import { join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { BASE } from "../site.config.mjs";
import { loadBlockedTerms, termRegex } from "./blocked-terms.mjs";
import { profile } from "../src/data/profile.ts";

const root = fileURLToPath(new URL("..", import.meta.url));
const dist = join(root, "dist");
const writingSrc = join(root, "src", "content", "writing");

// Only this file may name employers.
const EMPLOYER_ALLOWED = new Set(["about/index.html"]);
const NAMES = [...new Set(profile.timeline.map((t) => t.company))];
const escapeName = (t) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const EMPLOYERS = new RegExp(`\\b(${NAMES.map(escapeName).join("|")})\\b`); // case-sensitive, whole words
// Stricter for shipped JS, where names could hide in identifiers or strings: any case, even inside
// words, except names that are also everyday words (e.g. "Toast"), which stay case-sensitive and whole-word.
const COMMON_WORDS = new Set(["toast"]);
const employerInJs = (text) => {
  for (const n of NAMES) {
    const re = COMMON_WORDS.has(n.toLowerCase()) ? new RegExp(`\\b${escapeName(n)}\\b`) : new RegExp(escapeName(n), "i");
    const m = text.match(re);
    if (m) return m[0];
  }
  return null;
};

// Private blocked terms (CV figures). Required: an empty list would silently disable this check.
const TERMS = loadBlockedTerms();
const METRICS = TERMS.map((t) => [t, termRegex(t)]);
// Phone: the +31 country code, or anything shaped like a Dutch mobile number (06 / 6 + 8 digits, any spacing).
// Deliberately generic so the real number never has to be written into this public repo.
const PHONE = [
  ["+31", /\+\s*31\b/],
  ["phone number", /(?<!\d|\d\.)0?6[\s.\-]?(?:\d[\s.\-]?){7}\d(?!\d|\.\d)/],
];

// Root-relative URLs must start with the base, e.g. href="/portfolio/about/", never href="/about/".
const base = BASE.replace(/\/+$/, "");
const escapeRe = (t) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const ESCAPES_BASE = base
  ? new RegExp(`\\b(?:href|src)=["']?/(?!/|${escapeRe(base.slice(1))}/)`, "g")
  : null;

async function walk(dir) {
  const out = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...(await walk(full)));
    else out.push(full);
  }
  return out;
}

const toPosix = (p) => p.split(sep).join("/");

/** Removes CSS and JS so style values (e.g. `width: 20%`) can't trip the metric check. */
function visibleText(html) {
  return html
    .replace(/<style\b[\s\S]*?<\/style>/gi, " ")
    .replace(/<script\b[\s\S]*?<\/script>/gi, " ")
    .replace(/\sstyle="[^"]*"/gi, " ")
    .replace(/\s(d|points|viewBox)="[^"]*"/g, " "); // SVG geometry
}

/** Same id rule as Astro's glob loader for simple file names: path without extension, lowercased, spaces to dashes. */
function slugFromFile(file, frontmatter) {
  const explicit = frontmatter.match(/^slug:\s*["']?([^"'\n]+?)["']?\s*$/m);
  if (explicit) return explicit[1];
  return toPosix(file).replace(/\.mdx?$/, "").toLowerCase().replace(/\s+/g, "-");
}

/** Slugs of writing entries that are drafts. `draft` defaults to true in the schema, so only `draft: false` publishes. */
async function draftSlugs() {
  const files = (await walk(writingSrc)).filter((f) => /\.mdx?$/.test(f));
  const slugs = [];
  for (const full of files) {
    const text = await readFile(full, "utf8");
    const fm = text.match(/^---\r?\n([\s\S]*?)\r?\n---/)?.[1] ?? "";
    const published = /^draft:\s*false\s*$/m.test(fm);
    if (!published) slugs.push(slugFromFile(relative(writingSrc, full), fm));
  }
  return slugs;
}

/** A link to a draft: /writing/<slug> followed by "/", a quote, "#" or "?". */
const draftLink = (slug) => new RegExp(`/writing/${escapeRe(slug)}(?:[/"'#?]|$)`, "m");

async function exists(p) {
  try { await stat(p); return true; } catch { return false; }
}

async function main() {
  if (METRICS.length === 0) {
    console.error(
      "check-confidentiality: no blocked terms configured. Set CONFIDENTIAL_TERMS or create .confidential-terms (see scripts/blocked-terms.mjs).",
    );
    process.exit(2);
  }
  if (!(await exists(dist))) {
    console.error("check-confidentiality: dist/ not found. Run `npm run build` first.");
    process.exit(2);
  }
  const problems = [];
  const all = await walk(dist);
  const files = all.filter((f) => /\.(html|xml)$/.test(f));
  const scripts = all.filter((f) => /\.m?js$/.test(f));
  const drafts = await draftSlugs();

  for (const slug of drafts) {
    const dir = join(dist, "writing", ...slug.split("/"));
    if (await exists(dir)) problems.push([`dist/writing/${slug}/`, `page built for draft "${slug}"`]);
  }

  for (const full of files) {
    const rel = toPosix(relative(dist, full));
    const raw = await readFile(full, "utf8");
    const text = rel.endsWith(".html") ? visibleText(raw) : raw;

    for (const [term, re] of [...METRICS, ...PHONE]) {
      if (re.test(text)) problems.push([`dist/${rel}`, term]);
    }
    const employer = raw.match(EMPLOYERS);
    if (employer && !EMPLOYER_ALLOWED.has(rel)) problems.push([`dist/${rel}`, `employer name "${employer[1]}"`]);
    for (const slug of drafts) {
      if (draftLink(slug).test(raw)) problems.push([`dist/${rel}`, `link to draft "${slug}"`]);
    }
    if (ESCAPES_BASE && rel.endsWith(".html")) {
      const bad = [...raw.matchAll(ESCAPES_BASE)].map((m) => raw.slice(m.index, m.index + 40).split(/\s/)[0]);
      for (const b of new Set(bad)) problems.push([`dist/${rel}`, `root-relative URL outside ${base}/: ${b}`]);
    }
  }

  // Shipped JS: employer names, the phone number and the metric terms, on the raw text. If a future
  // bundle trips a metric on code (e.g. a literal `width: 20%`), move it out of the JS rather than
  // loosening the check.
  for (const full of scripts) {
    const rel = toPosix(relative(dist, full));
    const raw = await readFile(full, "utf8");
    const name = employerInJs(raw);
    if (name) problems.push([`dist/${rel}`, `employer name "${name}"`]);
    for (const [term, re] of [...METRICS, ...PHONE]) {
      if (re.test(raw)) problems.push([`dist/${rel}`, term]);
    }
  }

  if (problems.length) {
    console.error(`check-confidentiality: ${problems.length} problem(s)`);
    for (const [file, term] of problems) console.error(`  ${file}: ${term}`);
    process.exit(1);
  }
  console.log(
    `check-confidentiality: OK (${METRICS.length} blocked terms; ${files.length} html/xml + ${scripts.length} js files scanned, ${drafts.length} draft(s) absent)`,
  );
}

await main();
