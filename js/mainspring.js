const TAU = Math.PI * 2;

export const MAINSPRING_STATES = Object.freeze({
  NORMAL: "normal",
  WARNING: "warning",
  SLIPPING: "slipping",
  RECOVERING: "recovering",
});

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

export class Mainspring {
  constructor(options = {}) {
    this.id = options.id ?? "mainspring";
    this.x = options.x ?? 500;
    this.y = options.y ?? 434;
    this.radius = options.radius ?? 26;
    this.coilCount = Math.max(2, Math.floor(options.coilCount ?? 4));
    this.coilSpacing = options.coilSpacing ?? 4.2;

    this.initialTension = options.initialTension ?? 30;
    this.minSafeTension = options.minSafeTension ?? 10;
    this.maxSafeTension = options.maxSafeTension ?? 65;
    this.slipThreshold = options.slipThreshold ?? 80;
    this.recoveryThreshold = options.recoveryThreshold ?? 55;
    this.safeCadenceCeiling = options.safeCadenceCeiling ?? 55;
    this.tensionBuildRate = Math.max(0, options.tensionBuildRate ?? 1.4);
    this.recoveryRate = Math.max(0, options.recoveryRate ?? 16);
    this.slipSeverity = clamp(options.slipSeverity ?? 0.55, 0, 0.95);
    this.slipUnwindSpeed = options.slipUnwindSpeed ?? 6.5;
    this.active = options.active ?? true;

    this.reset();
  }

  get isSlipping() {
    return this.state === MAINSPRING_STATES.SLIPPING;
  }

  get outputMultiplier() {
    if (!this.active || !this.isSlipping) {
      return 1;
    }
    return 1 - this.slipSeverity;
  }

  get tensionRatio() {
    return clamp(this.tension / 100, 0, 1);
  }

  reset() {
    this.tension = clamp(this.initialTension, 0, 100);
    this.coilAngle = 0;
    this.state = MAINSPRING_STATES.NORMAL;
    this.slipTime = 0;
  }

  update(deltaSeconds, escapementCadenceBpm = 0) {
    if (!this.active || !Number.isFinite(deltaSeconds) || deltaSeconds < 0) {
      return;
    }

    if (escapementCadenceBpm > this.safeCadenceCeiling) {
      const excess = escapementCadenceBpm - this.safeCadenceCeiling;
      this.tension = clamp(
        this.tension + excess * this.tensionBuildRate * deltaSeconds,
        0,
        100,
      );
    } else {
      this.tension = clamp(
        this.tension - this.recoveryRate * deltaSeconds,
        this.minSafeTension,
        100,
      );
    }

    if (this.state === MAINSPRING_STATES.SLIPPING) {
      this.slipTime += deltaSeconds;
      this.coilAngle = (this.coilAngle - this.slipUnwindSpeed * deltaSeconds) % TAU;
      if (this.tension <= this.recoveryThreshold) {
        this.state = MAINSPRING_STATES.RECOVERING;
      }
      return;
    }

    if (this.tension >= this.slipThreshold) {
      this.state = MAINSPRING_STATES.SLIPPING;
      this.slipTime = 0;
      return;
    }

    if (this.tension >= this.maxSafeTension) {
      this.state = MAINSPRING_STATES.WARNING;
    } else if (
      this.state === MAINSPRING_STATES.RECOVERING &&
      this.tension > this.minSafeTension + 5
    ) {
      this.state = MAINSPRING_STATES.RECOVERING;
    } else {
      this.state = MAINSPRING_STATES.NORMAL;
    }
  }
}

export class MainspringManager {
  #springs = new Map();

  add(options) {
    const spring = new Mainspring(options);
    this.#springs.set(spring.id, spring);
    return spring;
  }

  get(id) {
    return this.#springs.get(id);
  }

  all() {
    return Array.from(this.#springs.values());
  }

  get isSlipping() {
    for (const spring of this.#springs.values()) {
      if (spring.active && spring.isSlipping) {
        return true;
      }
    }
    return false;
  }

  get outputMultiplier() {
    let multiplier = 1;
    for (const spring of this.#springs.values()) {
      if (spring.active) {
        multiplier = Math.min(multiplier, spring.outputMultiplier);
      }
    }
    return multiplier;
  }

  reset() {
    for (const spring of this.#springs.values()) {
      spring.reset();
    }
  }

  clear() {
    this.#springs.clear();
  }

  update(deltaSeconds, escapementCadenceBpm = 0) {
    for (const spring of this.#springs.values()) {
      spring.update(deltaSeconds, escapementCadenceBpm);
    }
  }
}
