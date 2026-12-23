// The home-page shell's commands. Pure: no DOM, no globals. URLs arrive in the context,
// already base-aware, so this module never builds paths itself.
// Rule: say nothing here that may not appear on the home page (no employer names, no figures).

export type Tone = "muted" | "accent" | "amber" | "path";
export type Segment = { text: string; href?: string; tone?: Tone };
export type Line = Segment[];

export type ShellAction =
  | { type: "clear" }
  | { type: "navigate"; to: string }
  | { type: "demo"; flow?: 0 | 1 | 2 };

export type ShellResult = { lines: Line[]; action?: ShellAction };

export type ShellContext = {
  name: string;
  location: string;
  links: { email: string; linkedin: string; github: string };
  pages: { home: string; about: string; writing: string };
  posts: { title: string; url: string }[];
};

export const COMMANDS = [
  { name: "help", about: "show this list" },
  { name: "whoami", about: "who I am" },
  { name: "about", about: "a short bio" },
  { name: "focus", about: "what I work on (also: ls)" },
  { name: "writing", about: "posts I've published" },
  { name: "contact", about: "how to reach me" },
  { name: "demo", about: "open the payment demo: demo upi | card | payout" },
  { name: "open", about: "go to a page: open home | writing | about (also: cd)" },
  { name: "clear", about: "clear the screen" },
] as const;

const FLOWS = ["upi", "card", "payout"] as const;
const PAGES = ["home", "writing", "about"] as const;
type Page = (typeof PAGES)[number];

const line = (...parts: (string | Segment)[]): Line => parts.map((p) => (typeof p === "string" ? { text: p } : p));
const muted = (text: string): Segment => ({ text, tone: "muted" });

function toPage(arg: string): Page | null {
  const a = arg.replace(/^~?\/?/, "").replace(/\/+$/, "");
  if (a === "" || a === "home" || a === "~") return "home";
  return (PAGES as readonly string[]).includes(a) ? (a as Page) : null;
}

export function run(input: string, ctx: ShellContext): ShellResult {
  const [cmd = "", ...args] = input.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const arg = args.join(" ");
  switch (cmd) {
    case "":
      return { lines: [] };
    case "help":
      return {
        lines: [
          line(muted("Commands:")),
          ...COMMANDS.map((c) => line({ text: c.name.padEnd(9), tone: "accent" }, muted(c.about))),
          line(muted("Tip: Tab completes, ↑ and ↓ go through history.")),
        ],
      };
    case "whoami":
      return { lines: [line({ text: ctx.name }, muted(` — backend engineer in ${ctx.location}. I work on payment systems.`))] };
    case "about":
      return {
        lines: [
          line(`I'm ${ctx.name.split(" ")[0]}, a backend engineer in ${ctx.location}.`),
          line("I work on payment systems that stay correct when things go wrong."),
          line(muted("More: "), { text: "about", href: ctx.pages.about, tone: "path" }),
        ],
      };
    case "focus":
    case "ls":
      return {
        lines: [
          line({ text: "payments/     ", tone: "path" }, muted("payments in many countries")),
          line({ text: "reliability/  ", tone: "path" }, muted("systems that don't lose money")),
          line({ text: "teams/        ", tone: "path" }, muted("helping small teams")),
        ],
      };
    case "writing":
      if (ctx.posts.length === 0) return { lines: [line(muted("Nothing published yet."))] };
      return { lines: ctx.posts.map((p) => line({ text: p.title, href: p.url, tone: "path" })) };
    case "contact":
      return {
        lines: [
          line(muted("email     "), { text: ctx.links.email, href: `mailto:${ctx.links.email}` }),
          line(muted("linkedin  "), { text: ctx.links.linkedin.replace(/^https?:\/\//, ""), href: ctx.links.linkedin }),
          line(muted("github    "), { text: ctx.links.github.replace(/^https?:\/\//, ""), href: ctx.links.github }),
        ],
      };
    case "demo": {
      if (!arg) return { lines: [], action: { type: "demo" } };
      const flow = (FLOWS as readonly string[]).indexOf(arg);
      if (flow < 0) return { lines: [line({ text: `demo: unknown flow '${arg}'. Try upi, card or payout.`, tone: "amber" })] };
      // No output line: the demo's own live region announces the flow, and focus moves there.
      return { lines: [], action: { type: "demo", flow: flow as 0 | 1 | 2 } };
    }
    case "open":
    case "cd": {
      const page = toPage(arg);
      if (!page) return { lines: [line({ text: `${cmd}: no such file or directory: ${arg}`, tone: "amber" })] };
      return { lines: [line(muted(`Opening ${page}…`))], action: { type: "navigate", to: ctx.pages[page] } };
    }
    case "clear":
      return { lines: [], action: { type: "clear" } };
    default:
      return { lines: [line({ text: `command not found: ${cmd} — type 'help'`, tone: "amber" })] };
  }
}

const ARGS: Record<string, readonly string[]> = { demo: FLOWS, open: PAGES, cd: PAGES };
const NAMES = [...COMMANDS.map((c) => c.name), "ls", "cd"].sort();

/** Completions for what has been typed so far: command names, or the argument of demo/open/cd. */
export function complete(prefix: string): string[] {
  const p = prefix.toLowerCase().replace(/^\s+/, "");
  if (!p) return [];
  const space = p.indexOf(" ");
  if (space < 0) return NAMES.filter((n) => n.startsWith(p));
  const cmd = p.slice(0, space);
  const arg = p.slice(space + 1).trim();
  return (ARGS[cmd] ?? []).filter((a) => a.startsWith(arg)).map((a) => `${cmd} ${a}`);
}
