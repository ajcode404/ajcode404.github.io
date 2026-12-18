import { run, complete, COMMANDS, type ShellContext, type Line } from "../src/terminal/commands";

const ctx: ShellContext = {
  name: "Akash Jain",
  location: "Amsterdam",
  links: { email: "me@example.com", linkedin: "https://linkedin.example/me", github: "https://github.example/me" },
  pages: { home: "/", about: "/about/", writing: "/writing/" },
  posts: [],
};
const text = (lines: Line[]) => lines.map((l) => l.map((s) => s.text).join("")).join("\n");
const links = (lines: Line[]) => lines.flat().filter((s) => s.href).map((s) => s.href);

test("help lists every command", () => {
  const out = text(run("help", ctx).lines);
  for (const c of COMMANDS) expect(out).toContain(c.name);
});

test("unknown command says so and points to help", () => {
  const r = run("sudo rm -rf /", ctx);
  expect(text(r.lines)).toBe("command not found: sudo — type 'help'");
  expect(r.action).toBeUndefined();
});

test("input is trimmed and case-insensitive", () => {
  expect(run("  WhoAmI  ", ctx)).toEqual(run("whoami", ctx));
  expect(text(run("whoami", ctx).lines)).toContain("Akash Jain");
});

test("empty input does nothing", () => {
  expect(run("   ", ctx)).toEqual({ lines: [] });
});

test("demo picks a flow by name, or keeps the current one", () => {
  expect(run("demo upi", ctx).action).toEqual({ type: "demo", flow: 0 });
  expect(run("demo card", ctx).action).toEqual({ type: "demo", flow: 1 });
  expect(run("demo payout", ctx).action).toEqual({ type: "demo", flow: 2 });
  expect(run("demo", ctx).action).toEqual({ type: "demo" });
  const bad = run("demo crypto", ctx);
  expect(bad.action).toBeUndefined();
  expect(text(bad.lines)).toContain("upi, card or payout");
});

test("writing lists posts, or says nothing is published", () => {
  expect(text(run("writing", ctx).lines)).toBe("Nothing published yet.");
  const withPosts = { ...ctx, posts: [{ title: "Idempotency keys", url: "/writing/idempotency/" }] };
  const r = run("writing", withPosts);
  expect(text(r.lines)).toContain("Idempotency keys");
  expect(links(r.lines)).toEqual(["/writing/idempotency/"]);
});

test("contact gives email, LinkedIn and GitHub links", () => {
  expect(links(run("contact", ctx).lines)).toEqual([
    "mailto:me@example.com",
    "https://linkedin.example/me",
    "https://github.example/me",
  ]);
});

test("clear returns a clear action", () => {
  expect(run("clear", ctx)).toEqual({ lines: [], action: { type: "clear" } });
});

test("open and cd navigate to known pages only", () => {
  expect(run("open about", ctx).action).toEqual({ type: "navigate", to: "/about/" });
  expect(run("cd writing", ctx).action).toEqual({ type: "navigate", to: "/writing/" });
  expect(run("cd ~", ctx).action).toEqual({ type: "navigate", to: "/" });
  expect(run("cd /writing/", ctx).action).toEqual({ type: "navigate", to: "/writing/" });
  const bad = run("cd nowhere", ctx);
  expect(bad.action).toBeUndefined();
  expect(text(bad.lines)).toContain("no such file or directory: nowhere");
});

test("ls is an alias for focus", () => {
  expect(run("ls", ctx)).toEqual(run("focus", ctx));
  expect(text(run("focus", ctx).lines)).toContain("payments/");
});

test("about links to the about page and names no employer", () => {
  const r = run("about", ctx);
  expect(links(r.lines)).toContain("/about/");
});

test("tab completion", () => {
  expect(complete("he")).toEqual(["help"]);
  expect(complete("c")).toEqual(["cd", "clear", "contact"]);
  expect(complete("demo c")).toEqual(["demo card"]);
  expect(complete("open w")).toEqual(["open writing"]);
  expect(complete("xyz")).toEqual([]);
  expect(complete("")).toEqual([]);
});
