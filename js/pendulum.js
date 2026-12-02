import { GAME_CONFIG } from "./config.js";

const TAU = Math.PI * 2;

export class Pendulum {
  constructor(options = {}) {
    const config = { ...GAME_CONFIG.pendulum, ...options };
    this.pivotX = config.pivotX;
    this.pivotY = config.pivotY;
    this.length = config.length;
    this.gravity = config.gravity;
    this.damping = config.damping ?? 0;
    this.initialAngle = config.initialAngle ?? 0;
    this.initialAngularVelocity = config.initialAngularVelocity ?? 0;
    this.angle = this.initialAngle;
    this.angularVelocity = this.initialAngularVelocity;
    this.bobRadius = config.bobRadius;
    this.armWidth = config.armWidth;
    this.visual = config.visual ?? GAME_CONFIG.pendulum.visual;
  }

  get swingDirection() {
    if (this.angularVelocity > 0) {
      return "increasing";
    }
    if (this.angularVelocity < 0) {
      return "decreasing";
    }
    return "turning";
  }

  get bobX() {
    return this.pivotX + Math.sin(this.angle) * this.length;
  }

  get bobY() {
    return this.pivotY + Math.cos(this.angle) * this.length;
  }

  reset() {
    this.angle = this.initialAngle;
    this.angularVelocity = this.initialAngularVelocity;
  }

  update(deltaSeconds) {
    const angularAcceleration =
      -(this.gravity / this.length) * Math.sin(this.angle);
    this.angularVelocity += angularAcceleration * deltaSeconds;

    if (this.damping > 0) {
      this.angularVelocity *= 1 - this.damping * deltaSeconds;
    }

    this.angle += this.angularVelocity * deltaSeconds;

    if (this.angle > Math.PI) {
      this.angle -= TAU;
    } else if (this.angle < -Math.PI) {
      this.angle += TAU;
    }
  }

  render(context) {
    const { pivotX, pivotY, bobX, bobY, bobRadius, armWidth, visual } = this;

    context.save();

    const armGradient = context.createLinearGradient(pivotX, pivotY, bobX, bobY);
    armGradient.addColorStop(0, visual.armHighlight);
    armGradient.addColorStop(0.5, visual.armColor);
    armGradient.addColorStop(1, visual.armShadow);
    context.strokeStyle = armGradient;
    context.lineWidth = armWidth;
    context.lineCap = "round";
    context.beginPath();
    context.moveTo(pivotX, pivotY);
    context.lineTo(bobX, bobY);
    context.stroke();

    context.fillStyle = visual.pivotColor;
    context.beginPath();
    context.arc(pivotX, pivotY, armWidth * 1.4, 0, TAU);
    context.fill();
    context.strokeStyle = visual.armHighlight;
    context.lineWidth = 1;
    context.stroke();

    const bobGradient = context.createRadialGradient(
      bobX - bobRadius * 0.35,
      bobY - bobRadius * 0.35,
      bobRadius * 0.1,
      bobX,
      bobY,
      bobRadius,
    );
    bobGradient.addColorStop(0, visual.bobHighlight);
    bobGradient.addColorStop(0.6, visual.bobColor);
    bobGradient.addColorStop(1, visual.bobShadow);
    context.fillStyle = bobGradient;
    context.beginPath();
    context.arc(bobX, bobY, bobRadius, 0, TAU);
    context.fill();

    context.globalAlpha = 0.6;
    context.strokeStyle = visual.armHighlight;
    context.lineWidth = 1;
    context.stroke();

    context.restore();
  }
}