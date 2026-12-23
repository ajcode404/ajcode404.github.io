import { profile } from "../src/data/profile";
import { loadBlockedTerms, termRegex } from "../scripts/blocked-terms.mjs";
const terms: string[] = loadBlockedTerms();
test("timeline is newest first with the titles he held", () => {
  expect(profile.timeline.map(t => [t.company, t.role, t.start, t.end])).toEqual([
    ["Catawiki", "Software Engineer II", "2026-06", null],
    ["Toast", "Senior Software Engineer", "2025-10", "2026-05"],
    ["Toast", "Software Engineer II", "2023-04", "2025-10"],
    ["Toast", "Software Engineer", "2022-06", "2023-04"],
    ["Ezetap", "Software Development Engineer", "2021-03", "2022-05"],
    ["MountBlue Technologies", "Software Engineer Trainee", "2020-12", "2021-03"],
  ]);
});
test("no metrics or phone in profile", () => {
  const s = JSON.stringify(profile);
  expect(s).not.toContain("+31");
  expect(s).not.toMatch(/(?<!\d|\d\.)0?6[\s.\-]?(?:\d[\s.\-]?){7}\d(?!\d|\.\d)/); // Dutch mobile shape
});

test.skipIf(terms.length === 0 && !process.env.CI)("no blocked terms in profile", () => {
  expect(terms.length).toBeGreaterThan(0);
  const s = JSON.stringify(profile);
  for (const t of terms) expect(s).not.toMatch(termRegex(t));
});
