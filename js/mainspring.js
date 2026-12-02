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

  render(context) {
    if (!this.active) {
      return;
    }

    const { x, y, radius, coilCount, coilSpacing } = this;
    const palette = {
      [MAINSPRING_STATES.NORMAL]: {
        coil: "#9b8050",
        ring: "#6f6a56",
        arc: "#c5a96f",
        label: "#aaa080",
        text: `SPRING ${Math.round(this.tension)}%`,
      },
      [MAINSPRING_STATES.WARNING]: {
        coil: "#d99b48",
        ring: "#c5a96f",
        arc: "#e3b25d",
        label: "#e3b25d",
        text: `HIGH TENSION ${Math.round(this.tension)}%`,
      },
      [MAINSPRING_STATES.SLIPPING]: {
        coil: "#d95b43",
        ring: "#e88d4f",
        arc: "#d95b43",
        label: "#f07c65",
        text: "SLIPPING! SLOW DOWN",
      },
      [MAINSPRING_STATES.RECOVERING]: {
        coil: "#8fc48a",
        ring: "#9b8050",
        arc: "#8fc48a",
        label: "#aee8a8",
        text: `RECOVERING ${Math.round(this.tension)}%`,
      },
    }[this.state];

    context.save();

    // Barrel housing
    context.fillStyle = "#141814";
    context.strokeStyle = palette.ring;
    context.lineWidth = this.isSlipping ? 2 : 1.3;
    context.beginPath();
    context.arc(x, y, radius, 0, TAU);
    context.fill();
    context.stroke();

    // Spiral mainspring coils
    const maxCoilRadius = radius - 5;
    const effectiveSpacing = this.isSlipping
      ? coilSpacing * 1.15
      : coilSpacing * (1 - this.tensionRatio * 0.2);
    const steps = coilCount * 24;
    context.strokeStyle = palette.coil;
    context.lineWidth = 1.6;
    context.beginPath();
    for (let i = 0; i <= steps; i += 1) {
      const t = i / steps;
      const theta = this.coilAngle + t * coilCount * TAU;
      const r = Math.min(maxCoilRadius, 3.5 + t * coilCount * effectiveSpacing);
      const px = x + Math.cos(theta) * r;
      const py = y + Math.sin(theta) * r;
      if (i === 0) {
        context.moveTo(px, py);
      } else {
        context.lineTo(px, py);
      }
    }
    context.stroke();

    // Center arbor
    context.fillStyle = "#c5a96f";
    context.beginPath();
    context.arc(x, y, 3.5, 0, TAU);
    context.fill();

    // Outer tension gauge arc
    if (this.tensionRatio > 0) {
      const startAngle = -Math.PI / 2;
      const endAngle = startAngle + this.tensionRatio * TAU;
      context.strokeStyle = palette.arc;
      context.lineWidth = 2.6;
      context.beginPath();
      context.arc(x, y, radius + 4, startAngle, endAngle);
      context.stroke();
    }

    // Status label below mainspring barrel
    context.textAlign = "center";
    context.textBaseline = "top";
    context.fillStyle = palette.label;
    context.font = "9px Georgia, serif";
    context.fillText(palette.text, x, y + radius + 8);

    context.restore();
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

  render(context) {
    for (const spring of this.#springs.values()) {
      spring.render(context);
    }
  }
}
