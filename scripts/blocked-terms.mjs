// Terms that must never appear on the published site (CV figures kept off it on purpose).
// The list is private, so it is not stored in this public repo. It is read from:
//   1. the CONFIDENTIAL_TERMS environment variable (a GitHub Actions secret in CI), or
//   2. a git-ignored `.confidential-terms` file at the repo root, for local runs.
// One term per line; blank lines and lines starting with "#" are ignored.
import { readFileSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";

const localFile = fileURLToPath(new URL("../.confidential-terms", import.meta.url));

/** @returns {string[]} the blocked terms, or [] when none are configured. */
export function loadBlockedTerms() {
  const raw = process.env.CONFIDENTIAL_TERMS?.trim()
    ? process.env.CONFIDENTIAL_TERMS
    : existsSync(localFile)
      ? readFileSync(localFile, "utf8")
      : "";
  return raw
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith("#"));
}

const escapeRe = (t) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * Regex for a term: case-insensitive, any run of spaces matches any whitespace, an optional space
 * before a trailing unit (%, x, M), "x" also matches "×", and no match inside longer numbers or words.
 */
export function termRegex(term) {
  const unit = term.match(/^(.*\d)\s*(%|x|m)$/i);
  let body;
  if (unit) {
    const u = unit[2].toLowerCase() === "x" ? "[x×]" : escapeRe(unit[2]);
    body = `${escapeRe(unit[1])}\\s?${u}`;
  } else {
    body = escapeRe(term).replace(/\s+/g, "\\s+");
  }
  return new RegExp(`(?<![\\w.])${body}(?![\\w]|\\.\\d)`, "i");
}
