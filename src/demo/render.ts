// Browser-only binding for the "One payment, three worlds" demo.
// Reads `flows` and drives a `Player`; contains no flow-specific logic.
import { flows } from "./flows";
import { createPlayer, type PlayerState } from "./player";

const SVG_NS = "http://www.w3.org/2000/svg";

type Box = { x: number; y: number; w: number; h: number };
type Layout = { width: number; height: number; boxes: Box[]; horizontal: boolean };

// Horizontal: one row, sized for the longest flow so the scale stays constant.
const H = { w: 124, h: 64, gap: 34, pad: 6 };
// Vertical: one column, single-line labels.
const V = { w: 248, h: 42, gap: 30, pad: 6 };
const MAX_STEPS = Math.max(...flows.map((f) => f.steps.length));
const DOT_MS = 650;

let mountCount = 0;

function el<K extends keyof SVGElementTagNameMap>(tag: K, attrs: Record<string, string | number> = {}): SVGElementTagNameMap[K] {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
  return node;
}

/** Greedy word wrap into at most two lines of roughly `max` characters. */
function wrap(text: string, max: number): string[] {
  if (text.length <= max) return [text];
  const words = text.split(" ");
  let first = "";
  let i = 0;
  while (i < words.length && (first + (first ? " " : "") + words[i]).length <= max) {
    first += (first ? " " : "") + words[i];
    i++;
  }
  if (!first) return [text];
  return [first, words.slice(i).join(" ")];
}

function layout(count: number, horizontal: boolean): Layout {
  const boxes: Box[] = [];
  if (horizontal) {
    const width = MAX_STEPS * H.w + (MAX_STEPS - 1) * H.gap + H.pad * 2;
    const used = count * H.w + (count - 1) * H.gap;
    const x0 = (width - used) / 2;
    for (let i = 0; i < count; i++) boxes.push({ x: x0 + i * (H.w + H.gap), y: H.pad, w: H.w, h: H.h });
    return { width, height: H.h + H.pad * 2, boxes, horizontal };
  }
  const width = V.w + V.pad * 2;
  for (let i = 0; i < count; i++) boxes.push({ x: V.pad, y: V.pad + i * (V.h + V.gap), w: V.w, h: V.h });
  return { width, height: count * V.h + (count - 1) * V.gap + V.pad * 2, boxes, horizontal };
}

/** Start and end points of the edge from box a to box b. */
function edgePoints(a: Box, b: Box, horizontal: boolean) {
  return horizontal
    ? { x1: a.x + a.w, y1: a.y + a.h / 2, x2: b.x - 3, y2: b.y + b.h / 2 }
    : { x1: a.x + a.w / 2, y1: a.y + a.h, x2: b.x + b.w / 2, y2: b.y - 3 };
}

export function mountDemo(root: HTMLElement): void {
  const uid = `pd${mountCount++}`;
  const q = <T extends Element>(sel: string) => root.querySelector<T>(sel);
  const svg = q<SVGSVGElement>("[data-svg]");
  const stage = q<HTMLElement>("[data-stage]");
  const panel = q<HTMLElement>('[role="tabpanel"]');
  const tabs = Array.from(root.querySelectorAll<HTMLButtonElement>('[role="tab"]'));
  const playBtn = q<HTMLButtonElement>('[data-action="play"]');
  const playLabel = q<HTMLElement>("[data-play-label]");
  const prevBtn = q<HTMLButtonElement>('[data-action="prev"]');
  const nextBtn = q<HTMLButtonElement>('[data-action="next"]');
  const resetBtn = q<HTMLButtonElement>('[data-action="reset"]');
  const progress = q<HTMLElement>("[data-progress]");
  const counter = q<HTMLElement>("[data-counter]");
  const label = q<HTMLElement>("[data-label]");
  const what = q<HTMLElement>("[data-what]");
  const risk = q<HTMLElement>("[data-risk]");
  const announce = q<HTMLElement>("[data-announce]");
  if (!svg || !stage || !panel || !playBtn || !prevBtn || !nextBtn || !resetBtn || !counter || !label || !what || !risk) return;

  const wide = window.matchMedia("(min-width: 768px)");
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  const player = createPlayer(flows, { intervalMs: reduced.matches ? 3000 : 1800 });

  let nodes: SVGGElement[] = [];
  let edges: SVGLineElement[] = [];
  let current: Layout | null = null;
  let drawnFlow = -1;
  let dot: SVGCircleElement | null = null;
  let dotAnim: Animation | null = null;
  let last: PlayerState | null = null;

  function draw(flowIndex: number) {
    const steps = flows[flowIndex].steps;
    const lay = layout(steps.length, wide.matches);
    current = lay;
    drawnFlow = flowIndex;
    root.classList.toggle("pd-vertical", !lay.horizontal);
    svg!.setAttribute("viewBox", `0 0 ${lay.width} ${lay.height}`);
    svg!.setAttribute("aria-label", `${flows[flowIndex].tab} flow: ${steps.map((s) => s.node).join(", then ")}`);
    svg!.replaceChildren();

    const defs = el("defs");
    for (const [id, cls] of [[`${uid}-arrow`, "pd-arrow"], [`${uid}-arrow-on`, "pd-arrow-on"]]) {
      const marker = el("marker", { id, viewBox: "0 0 10 10", refX: 8, refY: 5, markerWidth: 7, markerHeight: 7, orient: "auto-start-reverse" });
      marker.append(el("path", { d: "M0 0 L10 5 L0 10 z", class: cls }));
      defs.append(marker);
    }
    svg!.append(defs);

    edges = [];
    for (let i = 1; i < lay.boxes.length; i++) {
      const p = edgePoints(lay.boxes[i - 1], lay.boxes[i], lay.horizontal);
      const line = el("line", { ...p, class: "pd-edge", "marker-end": `url(#${uid}-arrow)` });
      edges.push(line);
      svg!.append(line);
    }

    nodes = lay.boxes.map((b, i) => {
      const g = el("g", { class: "pd-node" });
      g.append(el("rect", { x: b.x, y: b.y, width: b.w, height: b.h, rx: 3 }));
      const lines = lay.horizontal ? wrap(steps[i].node, 15) : [steps[i].node];
      if (lay.horizontal) {
        const num = el("text", { x: b.x + 8, y: b.y + 14, class: "pd-num" });
        num.textContent = String(i + 1).padStart(2, "0");
        g.append(num);
      }
      const cy = b.y + b.h / 2 + (lay.horizontal ? 5 : 0);
      lines.forEach((ln, li) => {
        const t = el("text", {
          x: b.x + b.w / 2,
          y: cy + (li - (lines.length - 1) / 2) * 15,
          "text-anchor": "middle",
          "dominant-baseline": "middle",
        });
        t.textContent = ln;
        g.append(t);
      });
      svg!.append(g);
      return g;
    });

    dot = el("circle", { r: 5, class: "pd-dot", visibility: "hidden" });
    dotAnim = null;
    svg!.append(dot);
  }

  function moveDot(to: number, animate: boolean) {
    if (!dot || !current) return;
    dotAnim?.cancel();
    dotAnim = null;
    dot.setAttribute("visibility", "hidden");
    // The dot only travels when the step advances by one; it is never shown with reduced motion.
    if (to < 1 || !animate || reduced.matches || typeof dot.animate !== "function") return;
    const p = edgePoints(current.boxes[to - 1], current.boxes[to], current.horizontal);
    const from = `translate(${p.x1}px, ${p.y1}px)`;
    const end = `translate(${p.x2}px, ${p.y2}px)`;
    dot.setAttribute("visibility", "visible");
    const anim = dot.animate(
      [
        { transform: from, opacity: 1 },
        { transform: end, opacity: 1, offset: 0.85 },
        { transform: end, opacity: 0 },
      ],
      { duration: DOT_MS, easing: "ease-in-out" },
    );
    anim.onfinish = () => {
      if (dotAnim === anim) dot?.setAttribute("visibility", "hidden");
    };
    dotAnim = anim;
  }

  function update(s: PlayerState) {
    const flow = flows[s.flowIndex];
    const step = flow.steps[s.stepIndex];
    const flowChanged = s.flowIndex !== drawnFlow;
    if (flowChanged) draw(s.flowIndex);

    nodes.forEach((g, i) => {
      g.classList.toggle("is-past", i < s.stepIndex);
      g.classList.toggle("is-active", i === s.stepIndex);
    });
    edges.forEach((line, i) => {
      const on = i < s.stepIndex;
      line.classList.toggle("is-past", on);
      line.setAttribute("marker-end", `url(#${uid}-arrow${on ? "-on" : ""})`);
    });
    const advanced = !!last && !flowChanged && last.flowIndex === s.flowIndex && s.stepIndex === last.stepIndex + 1;
    if (!last || last.stepIndex !== s.stepIndex || flowChanged) moveDot(s.stepIndex, advanced);

    tabs.forEach((t, i) => {
      const on = i === s.flowIndex;
      t.setAttribute("aria-selected", String(on));
      t.tabIndex = on ? 0 : -1;
    });
    panel!.setAttribute("aria-labelledby", tabs[s.flowIndex]?.id ?? "");

    // The visible text is the accessible name ("Play"/"Pause"); no aria-pressed.
    playBtn!.dataset.playing = String(s.playing);
    if (playLabel) playLabel.textContent = s.playing ? "pause" : "play";
    // aria-disabled (not `disabled`) keeps focus on the button at either end.
    prevBtn!.setAttribute("aria-disabled", String(s.stepIndex === 0));
    nextBtn!.setAttribute("aria-disabled", String(s.stepIndex === flow.steps.length - 1));
    if (progress) progress.style.width = `${((s.stepIndex + 1) / flow.steps.length) * 100}%`;

    // Only rewrite the live region when the step actually changes.
    if (!last || flowChanged || last.stepIndex !== s.stepIndex) {
      counter!.textContent = `Step ${s.stepIndex + 1} of ${flow.steps.length}`;
      label!.textContent = step.label;
      what!.textContent = step.what;
      risk!.textContent = step.risk;
      // While playing, steps change every few seconds: announce only the step and its label.
      // Paused or stepping manually: announce the full caption.
      if (announce) {
        const head = `Step ${s.stepIndex + 1} of ${flow.steps.length}: ${step.label}`;
        announce.textContent = s.playing ? head : `${head}. ${step.what} What can go wrong: ${step.risk}`;
      }
    }
    last = s;
  }

  const togglePlay = () => (player.state().playing ? player.pause() : player.play());
  // Manual stepping pauses first, so the interval can't double-jump.
  // An aria-disabled button stays focusable but does nothing.
  const manual = (btn: HTMLButtonElement, fn: () => void) => () => {
    if (btn.getAttribute("aria-disabled") === "true") return;
    player.pause();
    fn();
  };

  playBtn.addEventListener("click", togglePlay);
  prevBtn.addEventListener("click", manual(prevBtn, () => player.prev()));
  nextBtn.addEventListener("click", manual(nextBtn, () => player.next()));
  resetBtn.addEventListener("click", () => player.reset());

  tabs.forEach((tab, i) => {
    tab.addEventListener("click", () => {
      if (player.state().flowIndex !== i) player.selectFlow(i);
    });
    tab.addEventListener("keydown", (e) => {
      const n = tabs.length;
      let to = -1;
      if (e.key === "ArrowRight" || e.key === "ArrowDown") to = (i + 1) % n;
      else if (e.key === "ArrowLeft" || e.key === "ArrowUp") to = (i - 1 + n) % n;
      else if (e.key === "Home") to = 0;
      else if (e.key === "End") to = n - 1;
      if (to < 0) return;
      e.preventDefault();
      player.selectFlow(to);
      tabs[to].focus();
    });
  });

  // Space toggles play when focus is on the demo (tabs, diagram, caption),
  // but leaves other buttons and links to their native behaviour.
  root.addEventListener("keydown", (e) => {
    if (e.key !== " " || e.defaultPrevented) return;
    const t = e.target as HTMLElement;
    const isTab = t.getAttribute("role") === "tab";
    if (!isTab && t.closest("button, a, input, select, textarea")) return;
    e.preventDefault();
    togglePlay();
  });

  const redraw = () => {
    const s = player.state();
    drawnFlow = -1;
    last = null;
    update(s);
  };
  wide.addEventListener("change", redraw);
  reduced.addEventListener("change", () => moveDot(player.state().stepIndex, false));

  // The home-page shell selects a flow with `demo upi|card|payout` (see src/terminal/shell.ts).
  document.addEventListener("pd:select", (e) => {
    const flow = (e as CustomEvent<{ flow?: number }>).detail?.flow;
    if (typeof flow === "number" && flow >= 0 && flow < flows.length && player.state().flowIndex !== flow) {
      player.selectFlow(flow);
    }
    root.scrollIntoView({ behavior: reduced.matches ? "auto" : "smooth", block: "start" });
    // Move focus with the view, so typing doesn't go into the now off-screen prompt.
    tabs[player.state().flowIndex]?.focus({ preventScroll: true });
  });

  player.subscribe(update);
  root.classList.add("js-ready");
  update(player.state());
}
