import { GAME_CONFIG } from "./config.js";

const TAU = Math.PI * 2;

function normalizeAngle(angle) {
  const wrapped = angle % TAU;
  return wrapped < 0 ? wrapped + TAU : wrapped;
}

export class EscapeWheel {
  constructor(options = {}) {
    const config = { ...GAME_CONFIG.escapement.wheel, ...options };
    this.x = config.x;
    this.y = config.y;
    this.radius = config.radius;
    this.teeth = Math.max(4, Math.floor(config.teeth));
    this.stepDuration = Math.max(0.01, config.stepDuration ?? 0.08);
    this.visual = config.visual ?? GAME_CONFIG.escapement.wheel.visual;

    // Each tick/tock advances by half a tooth pitch so alternating pallets
    // release one tooth per full tick-tock cycle.
    this.stepAngle = TAU / (this.teeth * 2);
    this.reset();
  }

  get toothIndex() {
    return Math.floor(this.stepCount / 2) % this.teeth;
  }

  get isLocked() {
    return this.state === "locked";
  }

  reset() {
    this.stepCount = 0;
    this.angle = 0;
    this.startAngle = 0;
    this.targetAngle = 0;
    this.stepElapsed = 0;
    this.lastDeltaAngle = 0;
    this.state = "locked";
  }

  advanceStep() {
    this.startAngle = this.angle;
    this.stepCount += 1;
    this.targetAngle = this.stepCount * this.stepAngle;
    this.stepElapsed = 0;
    this.state = "releasing";
  }

  update(deltaSeconds) {
    if (this.state !== "releasing") {
      this.lastDeltaAngle = 0;
      return;
    }

    const previousAngle = this.angle;
    this.stepElapsed += deltaSeconds;
    const progress = Math.min(this.stepElapsed / this.stepDuration, 1);
    const eased = 1 - Math.pow(1 - progress, 3);
    this.angle = this.startAngle + (this.targetAngle - this.startAngle) * eased;

    if (progress >= 1) {
      this.angle = this.targetAngle;
      this.state = "locked";
    }
    this.lastDeltaAngle = this.angle - previousAngle;
  }

  render(context) {
    const { x, y, radius, teeth, visual } = this;
    const rootRadius = radius * 0.74;
    const toothStep = TAU / teeth;

    context.save();
    context.translate(x, y);
    context.rotate(normalizeAngle(this.angle));

    // Sawtooth-style escape wheel teeth
    context.beginPath();
    for (let tooth = 0; tooth < teeth; tooth += 1) {
      const baseAngle = tooth * toothStep;
      const tipAngle = baseAngle + toothStep * 0.48;
      const backAngle = baseAngle + toothStep * 0.62;
      const nextBaseAngle = (tooth + 1) * toothStep;

      const rootX = Math.cos(baseAngle) * rootRadius;
      const rootY = Math.sin(baseAngle) * rootRadius;
      const tipX = Math.cos(tipAngle) * radius;
      const tipY = Math.sin(tipAngle) * radius;
      const backX = Math.cos(backAngle) * (rootRadius * 1.05);
      const backY = Math.sin(backAngle) * (rootRadius * 1.05);
      const nextX = Math.cos(nextBaseAngle) * rootRadius;
      const nextY = Math.sin(nextBaseAngle) * rootRadius;

      if (tooth === 0) {
        context.moveTo(rootX, rootY);
      } else {
        context.lineTo(rootX, rootY);
      }
      context.lineTo(tipX, tipY);
      context.lineTo(backX, backY);
      context.lineTo(nextX, nextY);
    }
    context.closePath();

    const wheelGradient = context.createRadialGradient(0, 0, radius * 0.15, 0, 0, radius);
    wheelGradient.addColorStop(0, visual.bodyColor);
    wheelGradient.addColorStop(1, visual.toothColor);
    context.fillStyle = wheelGradient;
    context.fill();

    context.strokeStyle = this.state === "releasing" ? visual.releaseGlow : visual.lockedStroke;
    context.lineWidth = this.state === "releasing" ? 1.8 : 1.1;
    context.stroke();

    // Inner ring and spokes
    context.strokeStyle = visual.rimColor;
    context.lineWidth = 1.2;
    context.beginPath();
    context.arc(0, 0, radius * 0.56, 0, TAU);
    context.stroke();

    for (let spoke = 0; spoke < 4; spoke += 1) {
      const spokeAngle = (spoke / 4) * TAU;
      context.beginPath();
      context.moveTo(Math.cos(spokeAngle) * radius * 0.18, Math.sin(spokeAngle) * radius * 0.18);
      context.lineTo(Math.cos(spokeAngle) * radius * 0.56, Math.sin(spokeAngle) * radius * 0.56);
      context.stroke();
    }

    // Center hub
    context.fillStyle = visual.hubColor;
    context.beginPath();
    context.arc(0, 0, radius * 0.16, 0, TAU);
    context.fill();
    context.strokeStyle = visual.rimColor;
    context.lineWidth = 1;
    context.stroke();

    context.restore();
  }
}

export class PalletFork {
  constructor(options = {}) {
    const config = { ...GAME_CONFIG.escapement.pallet, ...options };
    this.pivotX = config.pivotX;
    this.pivotY = config.pivotY;
    this.armLength = config.armLength;
    this.spanAngle = config.spanAngle;
    this.tiltAngle = config.tiltAngle;
    this.transitionSpeed = config.transitionSpeed ?? 18;
    this.visual = config.visual ?? GAME_CONFIG.escapement.pallet.visual;
    this.reset();
  }

  get targetAngle() {
    return this.activePallet === "left" ? -this.tiltAngle : this.tiltAngle;
  }

  reset() {
    this.activePallet = "left";
    this.angle = -this.tiltAngle;
  }

  setEngagedPallet(side) {
    this.activePallet = side === "right" ? "right" : "left";
  }

  toggle() {
    this.activePallet = this.activePallet === "left" ? "right" : "left";
  }

  update(deltaSeconds) {
    const target = this.targetAngle;
    const diff = target - this.angle;
    const step = Math.min(1, this.transitionSpeed * deltaSeconds);
    this.angle += diff * step;
  }

  render(context) {
    const { pivotX, pivotY, armLength, spanAngle, visual } = this;
    const leftAngle = Math.PI / 2 + spanAngle;
    const rightAngle = Math.PI / 2 - spanAngle;

    context.save();
    context.translate(pivotX, pivotY);
    context.rotate(this.angle);

    // Fork arms
    context.strokeStyle = visual.armColor;
    context.lineWidth = 4;
    context.lineCap = "round";
    for (const armAngle of [leftAngle, rightAngle]) {
      context.beginPath();
      context.moveTo(0, 0);
      context.lineTo(Math.cos(armAngle) * armLength, Math.sin(armAngle) * armLength);
      context.stroke();
    }

    context.strokeStyle = visual.armHighlight;
    context.lineWidth = 1.2;
    for (const armAngle of [leftAngle, rightAngle]) {
      context.beginPath();
      context.moveTo(0, 0);
      context.lineTo(Math.cos(armAngle) * armLength, Math.sin(armAngle) * armLength);
      context.stroke();
    }

    // Pallet stones (left = tick, right = tock)
    const pallets = [
      { side: "left", angle: leftAngle },
      { side: "right", angle: rightAngle },
    ];

    for (const pallet of pallets) {
      const tipX = Math.cos(pallet.angle) * armLength;
      const tipY = Math.sin(pallet.angle) * armLength;
      const engaged = this.activePallet === pallet.side;

      context.fillStyle = engaged ? visual.engagedJewelColor : visual.idleJewelColor;
      context.beginPath();
      context.arc(tipX, tipY, engaged ? 4.8 : 3.6, 0, TAU);
      context.fill();

      context.strokeStyle = visual.armHighlight;
      context.lineWidth = 1;
      context.stroke();
    }

    // Pivot jewel
    context.fillStyle = visual.pivotColor;
    context.beginPath();
    context.arc(0, 0, 5, 0, TAU);
    context.fill();
    context.strokeStyle = visual.armColor;
    context.lineWidth = 1.2;
    context.stroke();

    context.restore();
  }
}

export class Escapement {
  constructor(options = {}) {
    this.wheel = new EscapeWheel(options.wheel);
    this.palletFork = new PalletFork(options.pallet);
    this.impulse = options.impulse ?? GAME_CONFIG.escapement.impulse ?? 0;
    this.reset();
  }

  get state() {
    return this.wheel.state;
  }

  get activePallet() {
    return this.palletFork.activePallet;
  }

  get lastWheelDelta() {
    return this.wheel.lastDeltaAngle;
  }

  get cadenceBpm() {
    if (!this.lastStepInterval || this.lastStepInterval <= 0) {
      return 0;
    }
    const effectiveInterval = Math.max(this.lastStepInterval, this.elapsedSinceStep);
    return 60 / effectiveInterval;
  }

  reset(pendulum = null) {
    this.wheel.reset();
    this.palletFork.reset();
    this.tickCount = 0;
    this.tockCount = 0;
    this.lastEvent = null;
    this.elapsedSinceStep = 0;
    this.lastStepInterval = 0;
    this.previousAngle = pendulum ? pendulum.angle : null;
  }

  trigger(eventType) {
    if (eventType === "tick") {
      this.tickCount += 1;
      this.palletFork.setEngagedPallet("left");
    } else if (eventType === "tock") {
      this.tockCount += 1;
      this.palletFork.setEngagedPallet("right");
    } else {
      return false;
    }

    if (this.elapsedSinceStep > 0) {
      this.lastStepInterval = this.elapsedSinceStep;
    }
    this.elapsedSinceStep = 0;
    this.lastEvent = eventType;
    this.wheel.advanceStep();
    return true;
  }

  processPendulum(pendulum) {
    if (!pendulum) {
      return null;
    }

    const currentAngle = pendulum.angle;
    if (this.previousAngle === null) {
      this.previousAngle = currentAngle;
      return null;
    }

    let triggeredEvent = null;
    const crossedLeftToRight =
      this.previousAngle < 0 && currentAngle >= 0 && pendulum.angularVelocity > 0;
    const crossedRightToLeft =
      this.previousAngle > 0 && currentAngle <= 0 && pendulum.angularVelocity < 0;

    if (crossedLeftToRight && this.lastEvent !== "tick") {
      if (this.trigger("tick")) {
        triggeredEvent = "tick";
      }
    } else if (crossedRightToLeft && this.lastEvent !== "tock") {
      if (this.trigger("tock")) {
        triggeredEvent = "tock";
      }
    }

    if (
      triggeredEvent &&
      this.impulse > 0 &&
      typeof pendulum.applyImpulse === "function" &&
      Math.abs(pendulum.angularVelocity) < 2.2
    ) {
      pendulum.applyImpulse(Math.sign(pendulum.angularVelocity) * this.impulse);
    }

    this.previousAngle = currentAngle;
    return triggeredEvent;
  }

  update(deltaSeconds, pendulum = null) {
    this.elapsedSinceStep += deltaSeconds;
    this.wheel.update(deltaSeconds);
    this.palletFork.update(deltaSeconds);
    this.processPendulum(pendulum);
  }

  render(context) {
    this.wheel.render(context);
    this.palletFork.render(context);
  }
}
