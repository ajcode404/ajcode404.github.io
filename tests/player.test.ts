import { createPlayer } from "../src/demo/player";
import { flows } from "../src/demo/flows";

const make = () => createPlayer(flows, { intervalMs: 1000 });

describe("player", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  test("starts at flow 0 step 0 paused", () => {
    expect(make().state()).toEqual({ flowIndex: 0, stepIndex: 0, playing: false });
  });

  test("next/prev clamp to bounds", () => {
    const p = make();
    p.prev();
    expect(p.state().stepIndex).toBe(0);
    const last = flows[0].steps.length - 1;
    for (let i = 0; i < last + 5; i++) p.next();
    expect(p.state().stepIndex).toBe(last);
  });

  test("play advances each interval and stops at last step", () => {
    const p = make();
    const last = flows[0].steps.length - 1;
    p.play();
    expect(p.state().playing).toBe(true);
    vi.advanceTimersByTime(1000);
    expect(p.state().stepIndex).toBe(1);
    vi.advanceTimersByTime((last - 1) * 1000);
    expect(p.state()).toEqual({ flowIndex: 0, stepIndex: last, playing: false });
    expect(vi.getTimerCount()).toBe(0);
  });

  test("play twice keeps one timer", () => {
    const p = make();
    p.play();
    p.play();
    expect(vi.getTimerCount()).toBe(1);
  });

  test("play at last step restarts from 0", () => {
    const p = make();
    for (let i = 0; i < 20; i++) p.next();
    p.play();
    expect(p.state()).toEqual({ flowIndex: 0, stepIndex: 0, playing: true });
  });

  test("selectFlow stops playback and resets", () => {
    const p = make();
    p.play();
    vi.advanceTimersByTime(2000);
    p.selectFlow(2);
    expect(p.state()).toEqual({ flowIndex: 2, stepIndex: 0, playing: false });
    expect(vi.getTimerCount()).toBe(0);
    p.selectFlow(99);
    expect(p.state().flowIndex).toBe(2);
  });

  test("reset stops playback and returns to step 0", () => {
    const p = make();
    p.play();
    vi.advanceTimersByTime(1000);
    expect(p.state().stepIndex).toBe(1);
    p.reset();
    expect(p.state()).toEqual({ flowIndex: 0, stepIndex: 0, playing: false });
    expect(vi.getTimerCount()).toBe(0);
  });

  test("subscribe is called on every change and unsubscribe stops it", () => {
    const p = make();
    const fn = vi.fn();
    const off = p.subscribe(fn);
    p.next();
    expect(fn).toHaveBeenCalledTimes(1);
    expect(fn).toHaveBeenLastCalledWith({ flowIndex: 0, stepIndex: 1, playing: false });
    off();
    p.next();
    expect(fn).toHaveBeenCalledTimes(1);
  });
});
