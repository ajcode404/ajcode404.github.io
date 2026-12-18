import { termRegex } from "../scripts/blocked-terms.mjs";

// Made-up terms: the real list is private and never appears in this repo.
test("unit terms allow an optional space and match case-insensitively", () => {
  expect(termRegex("12%").test("about 12 % faster")).toBe(true);
  expect(termRegex("7x").test("7× quicker")).toBe(true);
  expect(termRegex("7x").test("7X")).toBe(true);
  expect(termRegex("80M").test("80 m rows")).toBe(true);
});
test("does not match inside longer numbers or words", () => {
  expect(termRegex("12%").test("112%")).toBe(false);
  expect(termRegex("12%").test("1.12%")).toBe(false);
  expect(termRegex("7x").test("17x")).toBe(false);
  expect(termRegex("98.76").test("98.765")).toBe(false);
});
test("multi-word terms match across any whitespace", () => {
  expect(termRegex("rows per hour").test("rows\n  per hour")).toBe(true);
});
