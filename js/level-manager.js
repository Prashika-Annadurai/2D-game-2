const STORAGE_KEY = "clockwork-cadence-progress-v1";
const MAX_CAMPAIGN_LEVELS = 8;

export class LevelManager {
  #levels = [];
  #currentLevelId = 1;
  #unlockedMaxLevelId = 1;
  #completedLevelIds = new Set();
  #storage;

  constructor(levels = [], storage = null) {
    this.#storage =
      storage ??
      (typeof globalThis !== "undefined" && "localStorage" in globalThis
        ? globalThis.localStorage
        : null);
    this.setLevels(levels);
    this.loadProgress();
  }

  setLevels(levels) {
    if (!Array.isArray(levels)) {
      throw new TypeError("Level definitions must be an array.");
    }
    const capped = levels.slice(0, MAX_CAMPAIGN_LEVELS).map((lvl, index) => ({
      ...lvl,
      id: index + 1,
    }));
    this.#levels = capped;
    if (this.#levels.length > 0 && this.#currentLevelId > this.#levels.length) {
      this.#currentLevelId = 1;
    }
  }

  get totalLevels() {
    return this.#levels.length;
  }

  get currentLevelId() {
    return this.#currentLevelId;
  }

  get unlockedMaxLevelId() {
    return this.#unlockedMaxLevelId;
  }

  get completedCount() {
    return this.#completedLevelIds.size;
  }

  get isCampaignComplete() {
    return (
      this.#levels.length === MAX_CAMPAIGN_LEVELS &&
      this.#completedLevelIds.size === MAX_CAMPAIGN_LEVELS
    );
  }

  get allLevels() {
    return this.#levels;
  }

  getCurrentLevel() {
    return this.getLevelById(this.#currentLevelId);
  }

  getLevelById(id) {
    if (!Number.isInteger(id) || id < 1 || id > this.#levels.length) {
      return null;
    }
    return this.#levels[id - 1] ?? null;
  }

  isUnlocked(id) {
    return Number.isInteger(id) && id >= 1 && id <= this.#unlockedMaxLevelId && id <= this.#levels.length;
  }

  isCompleted(id) {
    return this.#completedLevelIds.has(id);
  }

  selectLevel(id) {
    if (!this.isUnlocked(id)) {
      return null;
    }
    this.#currentLevelId = id;
    return this.getCurrentLevel();
  }

  completeCurrentLevel() {
    const current = this.getCurrentLevel();
    if (!current) {
      return { completedId: null, unlockedNextId: null, campaignComplete: false };
    }

    this.#completedLevelIds.add(current.id);

    let unlockedNextId = null;
    if (current.id < this.#levels.length && this.#unlockedMaxLevelId < current.id + 1) {
      this.#unlockedMaxLevelId = current.id + 1;
      unlockedNextId = this.#unlockedMaxLevelId;
    } else if (current.id < this.#levels.length) {
      unlockedNextId = current.id + 1;
    }

    this.saveProgress();
    return {
      completedId: current.id,
      unlockedNextId,
      campaignComplete: this.isCampaignComplete,
    };
  }

  advanceToNextLevel() {
    const nextId = this.#currentLevelId + 1;
    if (!this.isUnlocked(nextId)) {
      return null;
    }
    this.#currentLevelId = nextId;
    return this.getCurrentLevel();
  }

  loadProgress() {
    this.#unlockedMaxLevelId = 1;
    this.#completedLevelIds.clear();

    if (!this.#storage || typeof this.#storage.getItem !== "function") {
      return;
    }

    try {
      const raw = this.#storage.getItem(STORAGE_KEY);
      if (!raw) {
        return;
      }
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== "object") {
        return;
      }

      const maxLevels = Math.min(MAX_CAMPAIGN_LEVELS, this.#levels.length || MAX_CAMPAIGN_LEVELS);
      if (Array.isArray(parsed.completed)) {
        for (const id of parsed.completed) {
          if (Number.isInteger(id) && id >= 1 && id <= maxLevels) {
            this.#completedLevelIds.add(id);
          }
        }
      }

      let highestSequential = 1;
      while (highestSequential < maxLevels && this.#completedLevelIds.has(highestSequential)) {
        highestSequential += 1;
      }

      const storedUnlocked = Number.isInteger(parsed.unlockedMax)
        ? Math.min(Math.max(parsed.unlockedMax, 1), maxLevels)
        : 1;
      this.#unlockedMaxLevelId = Math.max(1, Math.min(maxLevels, Math.max(storedUnlocked, highestSequential)));
    } catch {
      this.#unlockedMaxLevelId = 1;
      this.#completedLevelIds.clear();
    }
  }

  saveProgress() {
    if (!this.#storage || typeof this.#storage.setItem !== "function") {
      return false;
    }

    try {
      const payload = {
        unlockedMax: this.#unlockedMaxLevelId,
        completed: Array.from(this.#completedLevelIds).sort((a, b) => a - b),
      };
      this.#storage.setItem(STORAGE_KEY, JSON.stringify(payload));
      return true;
    } catch {
      return false;
    }
  }

  resetProgress() {
    this.#currentLevelId = 1;
    this.#unlockedMaxLevelId = 1;
    this.#completedLevelIds.clear();
    if (this.#storage && typeof this.#storage.removeItem === "function") {
      try {
        this.#storage.removeItem(STORAGE_KEY);
      } catch {
        // Ignore storage errors in restricted environments.
      }
    }
  }
}
