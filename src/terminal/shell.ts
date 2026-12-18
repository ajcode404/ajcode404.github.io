// DOM side of the home-page shell: input, history, Tab completion, output log.
// All output is built with textContent and real <a> elements, never innerHTML.
import { run, complete, type Line, type ShellContext, type ShellResult } from "./commands";

const MAX_ENTRIES = 40;

export function mountShell(root: HTMLElement): void {
  const form = root.querySelector<HTMLFormElement>("[data-shell-form]");
  const input = root.querySelector<HTMLInputElement>("[data-shell-input]");
  const log = root.querySelector<HTMLElement>("[data-shell-log]");
  const raw = root.dataset.ctx;
  if (!form || !input || !log || !raw) return;
  const ctx = JSON.parse(raw) as ShellContext;

  const history: string[] = [];
  let cursor = 0; // index into history; history.length means "the line being typed"
  let draft = "";

  function renderLine(l: Line): HTMLElement {
    const p = document.createElement("p");
    p.className = "sh-line";
    for (const seg of l) {
      const node = seg.href ? document.createElement("a") : document.createElement("span");
      node.textContent = seg.text;
      if (seg.tone) node.classList.add(`sh-${seg.tone}`);
      if (node instanceof HTMLAnchorElement && seg.href) {
        node.href = seg.href;
        if (/^https?:/.test(seg.href)) node.rel = "me noopener";
      }
      p.append(node);
    }
    return p;
  }

  function print(command: string, result: ShellResult) {
    const entry = document.createElement("div");
    entry.className = "sh-entry";
    const echo = document.createElement("p");
    echo.className = "sh-line sh-echo";
    const prompt = document.createElement("span");
    prompt.className = "prompt";
    prompt.setAttribute("aria-hidden", "true");
    echo.append(prompt, document.createTextNode(command));
    entry.append(echo, ...result.lines.map(renderLine));
    log!.append(entry);
    while (log!.children.length > MAX_ENTRIES) log!.firstElementChild?.remove();
  }

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const command = input.value;
    input.value = "";
    draft = "";
    if (command.trim()) {
      if (history.at(-1) !== command.trim()) history.push(command.trim());
    }
    cursor = history.length;
    const result = run(command, ctx);
    const action = result.action;
    if (action?.type === "clear") {
      log.replaceChildren();
      return;
    }
    if (command.trim()) print(command.trim(), result);
    if (action?.type === "navigate") window.location.assign(action.to);
    if (action?.type === "demo") document.dispatchEvent(new CustomEvent("pd:select", { detail: { flow: action.flow } }));
  });

  input.addEventListener("keydown", (e) => {
    if (e.key === "ArrowUp" || e.key === "ArrowDown") {
      if (history.length === 0) return;
      e.preventDefault();
      if (cursor === history.length) draft = input.value;
      cursor = e.key === "ArrowUp" ? Math.max(0, cursor - 1) : Math.min(history.length, cursor + 1);
      input.value = cursor === history.length ? draft : history[cursor];
      input.setSelectionRange(input.value.length, input.value.length);
      return;
    }
    // Tab completes only when there is something to complete, so keyboard users can still tab past.
    if (e.key === "Tab" && !e.shiftKey && input.value.trim()) {
      const options = complete(input.value);
      if (options.length === 0) return;
      e.preventDefault();
      if (options.length === 1) {
        input.value = options[0];
      } else {
        print(input.value.trim(), { lines: [[{ text: options.join("   "), tone: "muted" }]] });
        // Fill in the shared prefix, as a real shell does.
        let common = options[0];
        for (const o of options) while (!o.startsWith(common)) common = common.slice(0, -1);
        if (common.length > input.value.length) input.value = common;
      }
    }
  });

  // Clicking empty space in the terminal focuses the prompt, like a real terminal window.
  root.closest(".term")?.addEventListener("click", (e) => {
    const t = e.target as HTMLElement;
    if (t.closest("a, button, input, textarea, select") || window.getSelection()?.toString()) return;
    input.focus({ preventScroll: true });
  });

  document.documentElement.classList.add("js-shell");
  root.hidden = false;
}
