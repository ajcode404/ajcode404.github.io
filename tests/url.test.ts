import { joinBase, stripBase, href, absoluteUrl } from "../src/lib/url";

describe("joinBase", () => {
  test("joins with or without a trailing slash on the base", () => {
    expect(joinBase("/portfolio/", "/")).toBe("/portfolio/");
    expect(joinBase("/portfolio", "/about/")).toBe("/portfolio/about/");
    expect(joinBase("/portfolio/", "/og.png")).toBe("/portfolio/og.png");
  });
  test("root base leaves paths unchanged", () => {
    expect(joinBase("/", "/")).toBe("/");
    expect(joinBase("/", "/writing/")).toBe("/writing/");
  });
  test("adds a leading slash to the path", () => {
    expect(joinBase("/portfolio/", "rss.xml")).toBe("/portfolio/rss.xml");
  });
});

describe("stripBase", () => {
  test("removes the base prefix", () => {
    expect(stripBase("/portfolio/", "/portfolio/writing/")).toBe("/writing/");
    expect(stripBase("/portfolio/", "/portfolio/")).toBe("/");
    expect(stripBase("/portfolio", "/portfolio")).toBe("/");
  });
  test("leaves unrelated paths alone", () => {
    expect(stripBase("/portfolio/", "/portfolios/x/")).toBe("/portfolios/x/");
    expect(stripBase("/", "/about/")).toBe("/about/");
  });
});

describe("href and absoluteUrl", () => {
  afterEach(() => vi.unstubAllEnvs());

  test("use BASE_URL", () => {
    vi.stubEnv("BASE_URL", "/portfolio/");
    expect(href("/")).toBe("/portfolio/");
    expect(href("/writing/")).toBe("/portfolio/writing/");
    expect(absoluteUrl("/og.png", "https://ajcode404.github.io")).toBe("https://ajcode404.github.io/portfolio/og.png");
    expect(absoluteUrl("/about/", new URL("https://ajcode404.github.io/"))).toBe("https://ajcode404.github.io/portfolio/about/");
  });

  test("work with a root base (custom domain)", () => {
    vi.stubEnv("BASE_URL", "/");
    expect(href("/")).toBe("/");
    expect(absoluteUrl("/rss.xml", "https://example.com")).toBe("https://example.com/rss.xml");
  });
});
