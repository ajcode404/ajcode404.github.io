import { profile } from "../src/data/profile";
import { groupByCompany, formatMonth, formatRange } from "../src/lib/timeline";

test("groups consecutive roles at the same company", () => {
  const groups = groupByCompany(profile.timeline);
  expect(groups.map((g) => [g.company, g.roles.length])).toEqual([
    ["Catawiki", 1],
    ["Toast", 3],
    ["Ezetap", 1], ["MountBlue Technologies", 1],
  ]);
  expect(groups[1].roles.map((r) => r.role)).toEqual([
    "Senior Software Engineer",
    "Software Engineer II",
    "Software Engineer",
  ]);
});

test("does not merge non-consecutive entries", () => {
  const e = (company: string) => ({ company, role: "r", start: "2020-01", end: null, line: "" });
  expect(groupByCompany([e("A"), e("B"), e("A")]).map((g) => g.company)).toEqual(["A", "B", "A"]);
});

test("formats month ranges", () => {
  expect(formatMonth("2020-12")).toBe("Dec 2020");
  expect(formatRange("2026-06", null)).toBe("Jun 2026 – Present");
  expect(formatRange("2025-10", "2026-05")).toBe("Oct 2025 – May 2026");
});
