import type { Flow } from "./flows";

export type PlayerState = { flowIndex: number; stepIndex: number; playing: boolean };

export type Player = {
  state(): PlayerState;
  selectFlow(i: number): void;
  next(): void;
  prev(): void;
  play(): void;
  pause(): void;
  reset(): void;
  subscribe(fn: (s: PlayerState) => void): () => void;
};

export type PlayerOptions = {
  intervalMs: number;
  schedule?: (fn: () => void, ms: number) => unknown;
  cancel?: (h: unknown) => void;
};

export function createPlayer(flows: Flow[], opts: PlayerOptions): Player {
  const schedule = opts.schedule ?? ((fn, ms) => setInterval(fn, ms));
  const cancel = opts.cancel ?? ((h) => clearInterval(h as ReturnType<typeof setInterval>));
  let flowIndex = 0;
  let stepIndex = 0;
  let playing = false;
  let handle: unknown = undefined;
  let timerActive = false;
  const listeners = new Set<(s: PlayerState) => void>();

  const lastStep = () => flows[flowIndex].steps.length - 1;
  const state = (): PlayerState => ({ flowIndex, stepIndex, playing });
  const emit = () => {
    const s = state();
    for (const fn of [...listeners]) fn(s);
  };
  const stopTimer = () => {
    if (timerActive) cancel(handle);
    timerActive = false;
    handle = undefined;
  };
  const stop = () => {
    stopTimer();
    playing = false;
  };
  const move = (to: number) => {
    stepIndex = Math.max(0, Math.min(lastStep(), to));
    if (stepIndex >= lastStep()) stop();
  };

  return {
    state,
    selectFlow(i) {
      if (!Number.isInteger(i) || i < 0 || i >= flows.length) return;
      stop();
      flowIndex = i;
      stepIndex = 0;
      emit();
    },
    next() {
      move(stepIndex + 1);
      emit();
    },
    prev() {
      move(stepIndex - 1);
      emit();
    },
    play() {
      if (playing) return;
      if (stepIndex >= lastStep()) stepIndex = 0;
      playing = true;
      stopTimer();
      handle = schedule(() => {
        move(stepIndex + 1);
        emit();
      }, opts.intervalMs);
      timerActive = true;
      emit();
    },
    pause() {
      if (!playing) return;
      stop();
      emit();
    },
    reset() {
      stop();
      stepIndex = 0;
      emit();
    },
    subscribe(fn) {
      listeners.add(fn);
      return () => {
        listeners.delete(fn);
      };
    },
  };
}
