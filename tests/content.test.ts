import { publishedOnly, sortByDate } from "../src/lib/content";

type Entry = { id: string; data: { draft: boolean; date: Date } };
const entry = (id: string, draft: boolean, date = "2026-01-01"): Entry => ({
  id,
  data: { draft, date: new Date(date) },
});

describe("publishedOnly", () => {
  const entries = [entry("a", false), entry("b", true), entry("c", false)];

  it("publishedOnly drops drafts in prod", () => {
    expect(publishedOnly(entries, true).map((e) => e.id)).toEqual(["a", "c"]);
  });

  it("keeps drafts in dev", () => {
    expect(publishedOnly(entries, false).map((e) => e.id)).toEqual(["a", "b", "c"]);
  });

  it("returns [] for all-draft input in prod", () => {
    expect(publishedOnly([entry("x", true), entry("y", true)], true)).toEqual([]);
  });

  it("does not mutate its input", () => {
    const input = [...entries];
    publishedOnly(input, true);
    expect(input).toEqual(entries);
  });
});

describe("sortByDate", () => {
  it("sortByDate newest first", () => {
    const sorted = sortByDate([
      entry("old", false, "2024-03-01"),
      entry("new", false, "2026-11-20"),
      entry("mid", false, "2025-07-15"),
    ]);
    expect(sorted.map((e) => e.id)).toEqual(["new", "mid", "old"]);
  });

  it("does not mutate its input", () => {
    const input = [entry("old", false, "2024-03-01"), entry("new", false, "2026-11-20")];
    sortByDate(input);
    expect(input.map((e) => e.id)).toEqual(["old", "new"]);
  });
});
