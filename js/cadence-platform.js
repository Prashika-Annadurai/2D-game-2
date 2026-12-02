import { GAME_CONFIG } from "./config.js";

const TAU = Math.PI * 2;

export const PLATFORM_SYNC_STATES = Object.freeze({
  UNSYNCHRONIZED: "unsynchronized",
  NEAR: "near",
  SYNCHRONIZED: "synchronized",
  LOCKED: "locked",
});

export class CadencePlatform {
  constructor(options = {}) {
    this.id = options.id ?? "platform";
    this.label = options.label ?? this.id.toUpperCase();
    this.x = options.x ?? 400;
    this.y = options.y ?? 415;
    this.width = options.width ?? 96;
    this.height = options.height ?? 18;
    this.sourceGearId = options.sourceGearId ?? null;
    this.gearRatio = Math.abs(options.gearRatio ?? 1);
    this.targetCadence = options.targetCadence ?? 45;
    this.tolerance = Math.max(0.5, options.tolerance ?? 3.5);
    this.nearTolerance = Math.max(
      this.tolerance,
      options.nearTolerance ?? this.tolerance * 2.2,
    );
    this.stabilityDuration = Math.max(0.1, options.stabilityDuration ?? 1.5);
    this.decayRate = Math.max(0, options.decayRate ?? 1.25);
    this.travelAmplitude = options.travelAmplitude ?? 8;
    this.active = options.active ?? true;
    this.reset();
  }

  get isSynchronized() {
    return this.syncState === PLATFORM_SYNC_STATES.LOCKED;
  }

  get progressRatio() {
    return Math.min(1, Math.max(0, this.syncProgress / this.stabilityDuration));
  }

  reset() {
    this.phase = 0;
    this.currentCadence = 0;
    this.syncProgress = 0;
    this.syncState = PLATFORM_SYNC_STATES.UNSYNCHRONIZED;
  }

  update(deltaSeconds, escapementCadenceBpm, deltaAngle = 0, hazardActive = false) {
    if (!this.active) {
      return;
    }

    if (Number.isFinite(deltaAngle) && deltaAngle !== 0) {
      this.phase = (this.phase + Math.abs(deltaAngle) / TAU) % 1;
    }

    this.currentCadence = Math.max(0, escapementCadenceBpm * this.gearRatio);

    if (this.syncState === PLATFORM_SYNC_STATES.LOCKED) {
      return;
    }

    const diff = Math.abs(this.currentCadence - this.targetCadence);

    if (!hazardActive && this.currentCadence > 0 && diff <= this.tolerance) {
      this.syncState = PLATFORM_SYNC_STATES.SYNCHRONIZED;
      this.syncProgress = Math.min(
        this.stabilityDuration,
        this.syncProgress + deltaSeconds,
      );
      if (this.syncProgress >= this.stabilityDuration) {
        this.syncState = PLATFORM_SYNC_STATES.LOCKED;
      }
    } else {
      if (!hazardActive && this.currentCadence > 0 && diff <= this.nearTolerance) {
        this.syncState = PLATFORM_SYNC_STATES.NEAR;
      } else {
        this.syncState = PLATFORM_SYNC_STATES.UNSYNCHRONIZED;
      }

      if (this.syncProgress > 0) {
        this.syncProgress = Math.max(
          0,
          this.syncProgress - this.decayRate * deltaSeconds,
        );
      }
    }
  }

  render(context) {
    if (!this.active) {
      return;
    }

    const offsetY = Math.sin(this.phase * TAU) * this.travelAmplitude;
    const drawX = this.x - this.width / 2;
    const drawY = this.y - this.height / 2 + offsetY;

    const palette = {
      [PLATFORM_SYNC_STATES.UNSYNCHRONIZED]: {
        fill: "#2b302b",
        stroke: "#6f6a56",
        accent: "#aaa080",
      },
      [PLATFORM_SYNC_STATES.NEAR]: {
        fill: "#3d3320",
        stroke: "#c5a96f",
        accent: "#e3b25d",
      },
      [PLATFORM_SYNC_STATES.SYNCHRONIZED]: {
        fill: "#2b3b2c",
        stroke: "#8fc48a",
        accent: "#aee8a8",
      },
      [PLATFORM_SYNC_STATES.LOCKED]: {
        fill: "#26402a",
        stroke: "#e8d8ae",
        accent: "#9ee69a",
      },
    }[this.syncState];

    context.save();

    // Guide rail behind platform
    context.strokeStyle = "rgba(170, 160, 128, 0.25)";
    context.lineWidth = 2;
    context.beginPath();
    context.moveTo(this.x, this.y - this.travelAmplitude - this.height / 2);
    context.lineTo(this.x, this.y + this.travelAmplitude + this.height / 2);
    context.stroke();

    // Platform plate
    context.fillStyle = palette.fill;
    context.strokeStyle = palette.stroke;
    context.lineWidth = this.isSynchronized ? 2 : 1.4;
    context.beginPath();
    context.roundRect(drawX, drawY, this.width, this.height, 4);
    context.fill();
    context.stroke();

    // Progress bar inside platform
    const barWidth = (this.width - 12) * this.progressRatio;
    if (barWidth > 0) {
      context.fillStyle = palette.accent;
      context.fillRect(drawX + 6, drawY + this.height - 5, barWidth, 2.5);
    }

    // Cadence readout above platform
    context.textAlign = "center";
    context.textBaseline = "bottom";
    context.fillStyle = palette.accent;
    context.font = "10px Georgia, serif";
    const currentText = Math.round(this.currentCadence);
    const targetText = Math.round(this.targetCadence);
    const label = this.isSynchronized
      ? `LOCKED ${targetText} BPM`
      : `${currentText} / ${targetText} BPM`;
    context.fillText(label, this.x, drawY - 4);

    context.restore();
  }
}

export class CadenceManager {
  #platforms = new Map();

  add(options) {
    const platform = new CadencePlatform(options);
    this.#platforms.set(platform.id, platform);
    return platform;
  }

  get(id) {
    return this.#platforms.get(id);
  }

  all() {
    return Array.from(this.#platforms.values());
  }

  get allSynchronized() {
    if (this.#platforms.size === 0) {
      return false;
    }
    for (const platform of this.#platforms.values()) {
      if (platform.active && !platform.isSynchronized) {
        return false;
      }
    }
    return true;
  }

  reset() {
    for (const platform of this.#platforms.values()) {
      platform.reset();
    }
  }

  clear() {
    this.#platforms.clear();
  }

  update(deltaSeconds, escapementCadenceBpm, gearManager, hazardActive = false) {
    for (const platform of this.#platforms.values()) {
      const sourceGear = platform.sourceGearId
        ? gearManager?.get(platform.sourceGearId)
        : null;
      const deltaAngle = sourceGear
        ? sourceGear.angularVelocity * deltaSeconds
        : 0;
      platform.update(deltaSeconds, escapementCadenceBpm, deltaAngle, hazardActive);
    }
  }

  render(context) {
    for (const platform of this.#platforms.values()) {
      platform.render(context);
    }
  }
}
