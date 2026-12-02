import { GAME_CONFIG } from "./config.js";

const TAU = Math.PI * 2;

function normalizeAngle(angle) {
  const wrapped = angle % TAU;
  return wrapped < 0 ? wrapped + TAU : wrapped;
}

export class Gear {
  constructor(options) {
    this.id = options.id;
    this.x = options.x;
    this.y = options.y;
    this.radius = options.radius;
    this.teeth = options.teeth;
    this.initialRotation = options.rotation ?? 0;
    this.initialAngularVelocity = options.angularVelocity ?? 0;
    this.rotation = this.initialRotation;
    this.angularVelocity = this.initialAngularVelocity;
    this.active = options.active ?? true;
    this.driven = options.driven ?? false;
    this.role = options.role ?? "standard";
    this.visual = options.visual ?? GAME_CONFIG.gearVisual;
  }

  get direction() {
    if (this.angularVelocity > 0) {
      return "clockwise";
    }
    if (this.angularVelocity < 0) {
      return "anticlockwise";
    }
    return "stationary";
  }

  setDirection(direction) {
    const magnitude = Math.abs(this.angularVelocity);
    if (direction === "clockwise") {
      this.angularVelocity = magnitude;
    } else if (direction === "anticlockwise") {
      this.angularVelocity = -magnitude;
    } else {
      this.angularVelocity = 0;
    }
  }

  reset() {
    this.rotation = normalizeAngle(this.initialRotation);
    this.angularVelocity = this.driven ? 0 : this.initialAngularVelocity;
  }

  applyCoupledDelta(deltaAngle, deltaSeconds = 0) {
    if (!this.active || !Number.isFinite(deltaAngle)) {
      return;
    }
    this.rotation = normalizeAngle(this.rotation + deltaAngle);
    this.angularVelocity = deltaSeconds > 0 ? deltaAngle / deltaSeconds : 0;
  }

  update(deltaSeconds) {
    if (!this.active || this.driven) {
      return;
    }
    this.rotation = normalizeAngle(this.rotation + this.angularVelocity * deltaSeconds);
  }

  render(context) {
    context.save();
    context.translate(this.x, this.y);
    context.rotate(this.rotation);
    this.drawTeeth(context);
    this.drawBody(context);
    context.restore();
  }

  drawTeeth(context) {
    const { radius, teeth, visual } = this;
    const rootRadius = radius * 0.82;
    const step = TAU / teeth;

    context.beginPath();
    for (let tooth = 0; tooth < teeth; tooth += 1) {
      const baseAngle = tooth * step;
      const profile = [
        [0, rootRadius],
        [0.2, rootRadius],
        [0.32, radius],
        [0.62, radius],
        [0.74, rootRadius],
        [1, rootRadius],
      ];

      for (const [fraction, pointRadius] of profile) {
        const angle = baseAngle + fraction * step;
        const x = Math.cos(angle) * pointRadius;
        const y = Math.sin(angle) * pointRadius;
        if (tooth === 0 && fraction === 0) {
          context.moveTo(x, y);
        } else {
          context.lineTo(x, y);
        }
      }
    }
    context.closePath();

    const bodyGradient = context.createRadialGradient(0, 0, radius * 0.3, 0, 0, radius);
    bodyGradient.addColorStop(0, visual.bodyColor);
    bodyGradient.addColorStop(1, visual.toothColor);
    context.fillStyle = bodyGradient;
    context.fill();

    context.strokeStyle = visual.rimColor;
    context.lineWidth = 1.2;
    context.stroke();
  }

  drawBody(context) {
    const { radius, visual, role } = this;

    if (role === "puzzle-ring") {
      this.drawPuzzleRingBody(context);
      return;
    }

    context.globalAlpha = visual.highlightAlpha;
    context.strokeStyle = visual.rimColor;
    context.lineWidth = 1.4;
    context.beginPath();
    context.arc(0, 0, radius * 0.62, 0, TAU);
    context.stroke();
    context.globalAlpha = 1;

    context.strokeStyle = visual.rimColor;
    context.lineWidth = 1;
    for (let spoke = 0; spoke < 5; spoke += 1) {
      const angle = (spoke / 5) * TAU;
      context.beginPath();
      context.moveTo(Math.cos(angle) * radius * 0.18, Math.sin(angle) * radius * 0.18);
      context.lineTo(Math.cos(angle) * radius * 0.55, Math.sin(angle) * radius * 0.55);
      context.stroke();
    }

    const hubGradient = context.createRadialGradient(
      -radius * 0.1,
      -radius * 0.1,
      radius * 0.05,
      0,
      0,
      radius * 0.22,
    );
    hubGradient.addColorStop(0, visual.hubColor);
    hubGradient.addColorStop(1, visual.bodyColor);
    context.fillStyle = hubGradient;
    context.beginPath();
    context.arc(0, 0, radius * 0.2, 0, TAU);
    context.fill();
    context.strokeStyle = visual.rimColor;
    context.lineWidth = 0.8;
    context.stroke();
  }

  drawPuzzleRingBody(context) {
    const { radius, visual } = this;

    // Outer recessed ring channel
    context.strokeStyle = visual.rimColor;
    context.lineWidth = 2.2;
    context.beginPath();
    context.arc(0, 0, radius * 0.72, 0, TAU);
    context.stroke();

    context.globalAlpha = 0.45;
    context.strokeStyle = visual.hubColor;
    context.lineWidth = 1.2;
    context.beginPath();
    context.arc(0, 0, radius * 0.46, 0, TAU);
    context.stroke();
    context.globalAlpha = 1;

    // Graduated index ticks on the puzzle ring
    for (let mark = 0; mark < 8; mark += 1) {
      const angle = (mark / 8) * TAU;
      context.strokeStyle = mark === 0 ? visual.hubColor : visual.rimColor;
      context.lineWidth = mark === 0 ? 2.2 : 1.1;
      context.beginPath();
      context.moveTo(Math.cos(angle) * radius * 0.5, Math.sin(angle) * radius * 0.5);
      context.lineTo(Math.cos(angle) * radius * 0.68, Math.sin(angle) * radius * 0.68);
      context.stroke();
    }

    // Distinct brass/ivory index pointer at angle 0
    context.fillStyle = visual.hubColor;
    context.beginPath();
    context.arc(radius * 0.6, 0, Math.max(3, radius * 0.09), 0, TAU);
    context.fill();

    // Center hub
    const hubGradient = context.createRadialGradient(
      -radius * 0.1,
      -radius * 0.1,
      radius * 0.05,
      0,
      0,
      radius * 0.24,
    );
    hubGradient.addColorStop(0, visual.hubColor);
    hubGradient.addColorStop(1, visual.bodyColor);
    context.fillStyle = hubGradient;
    context.beginPath();
    context.arc(0, 0, radius * 0.22, 0, TAU);
    context.fill();
    context.strokeStyle = visual.rimColor;
    context.lineWidth = 1;
    context.stroke();
  }
}