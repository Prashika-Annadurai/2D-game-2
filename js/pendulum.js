import { GAME_CONFIG } from "./config.js";

const TAU = Math.PI * 2;
const MIN_EFFECTIVE_LENGTH = 1;

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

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
    this.minWeightDistance = config.minWeightDistance ?? 0;
    this.maxWeightDistance = config.maxWeightDistance ?? config.length;
    this.initialWeightDistance = clamp(
      config.initialWeightDistance ?? config.length,
      this.minWeightDistance,
      this.maxWeightDistance,
    );
    this.weightDistance = this.initialWeightDistance;
    this.hovered = false;
    this.selected = false;
    this.dragging = false;
    this.visual = config.visual ?? GAME_CONFIG.pendulum.visual;
    this.weightVisual = config.weightVisual ?? GAME_CONFIG.pendulum.weightVisual;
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

  get effectiveLength() {
    return Math.max(this.weightDistance, MIN_EFFECTIVE_LENGTH);
  }

  get weightX() {
    return this.pivotX + Math.sin(this.angle) * this.weightDistance;
  }

  get weightY() {
    return this.pivotY + Math.cos(this.angle) * this.weightDistance;
  }

  get bobX() {
    return this.weightX;
  }

  get bobY() {
    return this.weightY;
  }

  hitTestWeight(pointerX, pointerY) {
    const reach = this.bobRadius + 6;
    return Math.hypot(pointerX - this.weightX, pointerY - this.weightY) <= reach;
  }

  setHovered(isHovered) {
    this.hovered = Boolean(isHovered);
  }

  select() {
    this.selected = true;
  }

  deselect() {
    this.selected = false;
  }

  beginDrag(pointerX, pointerY) {
    this.selected = true;
    this.dragging = true;
    this.dragTo(pointerX, pointerY);
  }

  dragTo(pointerX, pointerY) {
    const directionX = Math.sin(this.angle);
    const directionY = Math.cos(this.angle);
    const projected =
      (pointerX - this.pivotX) * directionX +
      (pointerY - this.pivotY) * directionY;
    this.weightDistance = clamp(
      projected,
      this.minWeightDistance,
      this.maxWeightDistance,
    );
  }

  endDrag() {
    this.dragging = false;
  }

  applyImpulse(deltaAngularVelocity) {
    if (!Number.isFinite(deltaAngularVelocity) || deltaAngularVelocity === 0) {
      return;
    }
    this.angularVelocity += deltaAngularVelocity;
  }

  configure(options = {}) {
    if (options.minWeightDistance != null) {
      this.minWeightDistance = options.minWeightDistance;
    }
    if (options.maxWeightDistance != null) {
      this.maxWeightDistance = options.maxWeightDistance;
    }
    if (options.initialWeightDistance != null) {
      this.initialWeightDistance = clamp(
        options.initialWeightDistance,
        this.minWeightDistance,
        this.maxWeightDistance,
      );
    }
    this.reset();
  }

  reset() {
    this.angle = this.initialAngle;
    this.angularVelocity = this.initialAngularVelocity;
    this.weightDistance = this.initialWeightDistance;
    this.hovered = false;
    this.dragging = false;
    this.selected = false;
  }

  update(deltaSeconds) {
    const angularAcceleration =
      -(this.gravity / this.effectiveLength) * Math.sin(this.angle);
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
    const armLength = Math.max(this.length, this.weightDistance);
    const tipX = pivotX + Math.sin(this.angle) * armLength;
    const tipY = pivotY + Math.cos(this.angle) * armLength;

    context.save();

    const armGradient = context.createLinearGradient(pivotX, pivotY, tipX, tipY);
    armGradient.addColorStop(0, visual.armHighlight);
    armGradient.addColorStop(0.5, visual.armColor);
    armGradient.addColorStop(1, visual.armShadow);
    context.strokeStyle = armGradient;
    context.lineWidth = armWidth;
    context.lineCap = "round";
    context.beginPath();
    context.moveTo(pivotX, pivotY);
    context.lineTo(tipX, tipY);
    context.stroke();

    if (this.hovered || this.selected || this.dragging) {
      const sinA = Math.sin(this.angle);
      const cosA = Math.cos(this.angle);
      const minX = pivotX + sinA * this.minWeightDistance;
      const minY = pivotY + cosA * this.minWeightDistance;
      const maxX = pivotX + sinA * this.maxWeightDistance;
      const maxY = pivotY + cosA * this.maxWeightDistance;

      context.save();
      context.strokeStyle = this.weightVisual.ringColor;
      context.globalAlpha = this.dragging ? 0.5 : 0.3;
      context.lineWidth = 2;
      context.setLineDash([3, 3]);
      context.beginPath();
      context.moveTo(minX, minY);
      context.lineTo(maxX, maxY);
      context.stroke();
      context.setLineDash([]);

      // Range end caps
      const perpX = cosA * 5;
      const perpY = -sinA * 5;
      context.beginPath();
      context.moveTo(minX - perpX, minY - perpY);
      context.lineTo(minX + perpX, minY + perpY);
      context.moveTo(maxX - perpX, maxY - perpY);
      context.lineTo(maxX + perpX, maxY + perpY);
      context.stroke();
      context.restore();
    }

    context.fillStyle = visual.pivotColor;
    context.beginPath();
    context.arc(pivotX, pivotY, armWidth * 1.4, 0, TAU);
    context.fill();
    context.strokeStyle = visual.armHighlight;
    context.lineWidth = 1;
    context.stroke();

    if (this.hovered || this.selected || this.dragging) {
      context.globalAlpha = this.dragging ? 0.92 : this.selected ? 0.65 : 0.4;
      context.strokeStyle = this.weightVisual.ringColor;
      context.lineWidth = this.dragging ? 2.2 : 1.6;
      context.beginPath();
      context.arc(bobX, bobY, bobRadius + 5, 0, TAU);
      context.stroke();
      context.globalAlpha = 1;
    }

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
    context.globalAlpha = 1;

    if (this.hovered || this.selected || this.dragging) {
      context.fillStyle = this.weightVisual.labelColor;
      context.font = "10px Georgia, serif";
      context.textAlign = "center";
      context.textBaseline = "middle";
      context.fillText(
        `W: ${Math.round(this.weightDistance)}`,
        bobX,
        bobY - bobRadius - 13,
      );
    }

    context.restore();
  }
}