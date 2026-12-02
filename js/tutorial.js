const TUTORIAL_STORAGE_KEY = "clockwork-cadence-tutorial-v1";

export const TUTORIAL_PAGES = Object.freeze([
  Object.freeze({
    id: 1,
    title: "Meet the Mechanisms",
    subtitle: "Inside the pocket watch, every part drives the next.",
    items: Object.freeze([
      Object.freeze({
        label: "Pendulum & Adjustable Weight",
        detail:
          "Slide the brass weight along the arm (30–100). Moving it inward speeds up the swing; moving it outward slows it down.",
      }),
      Object.freeze({
        label: "Escapement & Escape Wheel",
        detail:
          "Each half-swing releases the pallet fork by one step (tick / tock), converting swing speed into a steady BPM cadence.",
      }),
      Object.freeze({
        label: "Coupled Gears",
        detail:
          "Meshing gears transfer each tick through tooth ratios (e.g. 0.75× on Left Ring, 1.2× on Right Relay) in opposite directions.",
      }),
      Object.freeze({
        label: "Cadence Platforms & Mainspring",
        detail:
          "Platforms pulse at their coupled gear's BPM. Running too fast winds the mainspring—if tension hits the limit, it slips!",
      }),
    ]),
  }),
  Object.freeze({
    id: 2,
    title: "Learn the Controls",
    subtitle: "Simple mouse and keyboard controls operate the watch.",
    items: Object.freeze([
      Object.freeze({
        label: "Mouse Click & Drag",
        detail:
          "Click and drag the pendulum weight along its arm during play to tune the tempo smoothly in either direction.",
      }),
      Object.freeze({
        label: "R — Restart Level",
        detail:
          "Resets the active level's pendulum weight, escapement, gear angles, mainspring tension, and platform progress.",
      }),
      Object.freeze({
        label: "Esc — Pause / Resume",
        detail:
          "Freezes all mechanical motion, timers, and platform progress. Press Esc or Enter to resume cleanly.",
      }),
      Object.freeze({
        label: "M — Return to Campaign",
        detail:
          "Returns to the 8-level Pocket Watch Campaign screen at any time from gameplay, pause, or completion.",
      }),
      Object.freeze({
        label: "1–8 / Enter — Select Levels",
        detail:
          "On the campaign screen, click any unlocked level card or press keys 1–8 (or Enter) to begin.",
      }),
    ]),
  }),
  Object.freeze({
    id: 3,
    title: "Understand BPM",
    subtitle: "Match each platform's target beats per minute (BPM).",
    items: Object.freeze([
      Object.freeze({
        label: "Current BPM vs. Target BPM",
        detail:
          "Each platform shows its live speed against its goal (e.g. 45 / 40 BPM). Adjust the weight until both numbers align.",
      }),
      Object.freeze({
        label: "Tolerance Range",
        detail:
          "Stay within the level's allowed BPM margin (e.g. ±4.5 BPM in Level 1). The platform turns green when on target.",
      }),
      Object.freeze({
        label: "Stability Progress",
        detail:
          "Hold the tempo steady within tolerance until the progress bar fills and the platform locks. Leaving tolerance decays progress.",
      }),
      Object.freeze({
        label: "Example: Level 1 (40 BPM Target)",
        detail:
          "Level 1 starts at Weight 70 (~45 BPM). Slide the weight outward toward 85–95 to slow the escapement down to 40 BPM and lock it.",
      }),
    ]),
  }),
  Object.freeze({
    id: 4,
    title: "How to Win",
    subtitle: "Lock every required platform without over-winding the spring.",
    items: Object.freeze([
      Object.freeze({
        label: "Synchronize Every Platform",
        detail:
          "Tune one platform at a time until it locks, then move the pendulum weight to match the next platform's target BPM.",
      }),
      Object.freeze({
        label: "Respect Mainspring Tension",
        detail:
          "High speeds build mainspring tension. If it slips, mechanical output drops and platforms cannot lock—slow down to recover.",
      }),
      Object.freeze({
        label: "Unlock & Replay",
        detail:
          "Completing a level unlocks the next one and saves your progress automatically. You can replay any completed level anytime.",
      }),
      Object.freeze({
        label: "Master All 8 Levels",
        detail:
          "Progress from The First Tick (1 platform) through Clockwork Chaos and The Final Chime (3 platforms) to complete the campaign.",
      }),
    ]),
  }),
]);

export class TutorialManager {
  #pages = TUTORIAL_PAGES;
  #isOpen = false;
  #currentPageIndex = 0;
  #completed = false;
  #storage;

  constructor(storage = null) {
    this.#storage =
      storage ??
      (typeof globalThis !== "undefined" && "localStorage" in globalThis
        ? globalThis.localStorage
        : null);
    this.loadState();
  }

  get isOpen() {
    return this.#isOpen;
  }

  get currentPageIndex() {
    return this.#currentPageIndex;
  }

  get currentPageNumber() {
    return this.#currentPageIndex + 1;
  }

  get totalPages() {
    return this.#pages.length;
  }

  get currentPage() {
    return this.#pages[this.#currentPageIndex];
  }

  get canGoPrevious() {
    return this.#currentPageIndex > 0;
  }

  get canGoNext() {
    return this.#currentPageIndex < this.#pages.length - 1;
  }

  get isCompleted() {
    return this.#completed;
  }

  open(pageIndex = 0) {
    this.#isOpen = true;
    this.goToPage(pageIndex);
  }

  close() {
    this.#isOpen = false;
  }

  goToPage(index) {
    if (!Number.isInteger(index)) {
      return;
    }
    this.#currentPageIndex = Math.min(
      Math.max(index, 0),
      this.#pages.length - 1,
    );
    if (this.#currentPageIndex === this.#pages.length - 1) {
      this.#completed = true;
      this.saveState();
    }
  }

  nextPage() {
    if (!this.canGoNext) {
      return false;
    }
    this.goToPage(this.#currentPageIndex + 1);
    return true;
  }

  previousPage() {
    if (!this.canGoPrevious) {
      return false;
    }
    this.goToPage(this.#currentPageIndex - 1);
    return true;
  }

  loadState() {
    this.#completed = false;
    if (!this.#storage || typeof this.#storage.getItem !== "function") {
      return;
    }
    try {
      const raw = this.#storage.getItem(TUTORIAL_STORAGE_KEY);
      if (!raw) {
        return;
      }
      const parsed = JSON.parse(raw);
      if (parsed && parsed.completed === true) {
        this.#completed = true;
      }
    } catch {
      this.#completed = false;
    }
  }

  saveState() {
    if (!this.#storage || typeof this.#storage.setItem !== "function") {
      return false;
    }
    try {
      this.#storage.setItem(
        TUTORIAL_STORAGE_KEY,
        JSON.stringify({ completed: this.#completed }),
      );
      return true;
    } catch {
      return false;
    }
  }
}
