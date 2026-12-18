import { profile } from "../src/data/profile";
import { loadBlockedTerms, termRegex } from "../scripts/blocked-terms.mjs";
const terms: string[] = loadBlockedTerms();
import { flows } from "../src/demo/flows";

test("flows are upi, card, payout in order", () => {
  expect(flows.map(f => f.id)).toEqual(["upi", "card", "payout"]);
});

test("tabs and places", () => {
  expect(flows.map(f => f.tab)).toEqual(["UPI collect", "Card tap", "Marketplace payout"]);
  expect(flows.map(f => f.place)).toEqual(["Mumbai", "Dublin", "Amsterdam"]);
});

test("each flow has 5-7 steps", () => {
  for (const f of flows) {
    expect(f.steps.length).toBeGreaterThanOrEqual(5);
    expect(f.steps.length).toBeLessThanOrEqual(7);
  }
});

test("step ids are unique across all flows", () => {
  const ids = flows.flatMap(f => f.steps.map(s => s.id));
  expect(new Set(ids).size).toBe(ids.length);
});

test("every what and risk is non-empty and at most 240 chars", () => {
  for (const s of flows.flatMap(f => f.steps)) {
    for (const text of [s.what, s.risk]) {
      expect(text.trim().length).toBeGreaterThan(0);
      expect(text.length).toBeLessThanOrEqual(240);
    }
  }
});

test("every node is non-empty and at most 24 chars, every label non-empty", () => {
  for (const s of flows.flatMap(f => f.steps)) {
    expect(s.node.trim().length).toBeGreaterThan(0);
    expect(s.node.length).toBeLessThanOrEqual(24);
    expect(s.label.trim().length).toBeGreaterThan(0);
  }
});

test("no employer names in flows (case-insensitive)", () => {
  const s = JSON.stringify(flows).toLowerCase();
  for (const name of new Set(profile.timeline.map((t) => t.company))) {
    expect(s).not.toContain(name.toLowerCase());
  }
});

test.skipIf(terms.length === 0 && !process.env.CI)("no blocked terms in flows", () => {
  expect(terms.length).toBeGreaterThan(0);
  const s = JSON.stringify(flows);
  for (const t of terms) expect(s).not.toMatch(termRegex(t));
});
