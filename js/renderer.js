import { GAME_CONFIG } from "./config.js";
import { GAME_STATES } from "./config.js";
import {
  drawConnectingRod,
  drawDecorativeGear,
  drawEngravedMarkings,
  drawMechanicalRing,
  drawMechanicalScrew,
} from "./mechanical-components.js";

export class Renderer {
  constructor(
    canvas,
    { gearManager, pendulum, escapement, cadenceManager, mainspringManager } = {},
  ) {
    this.canvas = canvas;
    this.context = canvas.getContext("2d", { alpha: false });

    if (!this.context) {
      throw new Error("Unable to initialize the 2D canvas context.");
    }

    canvas.width = GAME_CONFIG.canvas.width;
    canvas.height = GAME_CONFIG.canvas.height;
    this.context.imageSmoothingEnabled = true;
    this.context.lineCap = "round";
    this.context.lineJoin = "round";
    this.gearRotations = GAME_CONFIG.animation.gearAngularSpeeds.map(() => 0);
    this.gearManager = gearManager;
    this.pendulum = pendulum;
    this.escapement = escapement;
    this.cadenceManager = cadenceManager;
    this.mainspringManager = mainspringManager;
  }

  update(deltaSeconds, state) {
    if (!Number.isFinite(deltaSeconds) || deltaSeconds < 0) {
      throw new RangeError("Renderer updates require a finite, non-negative delta.");
    }

    if (state === GAME_STATES.PAUSED) {
      return;
    }

    for (let index = 0; index < this.gearRotations.length; index += 1) {
      const speed = GAME_CONFIG.animation.gearAngularSpeeds[index];
      this.gearRotations[index] =
        (this.gearRotations[index] + speed * deltaSeconds) % (Math.PI * 2);
      if (this.gearRotations[index] < 0) {
        this.gearRotations[index] += Math.PI * 2;
      }
    }
  }

  render(state) {
    const context = this.context;
    const { width, height } = GAME_CONFIG.canvas;
    const { centerX, centerY } = GAME_CONFIG.environment;

    context.clearRect(0, 0, width, height);
    this.drawBackground(context, width, height);
    this.drawWatchHousing(context, centerX, centerY);
    this.drawInnerRings(context, centerX, centerY);
    this.drawDecorativeComponents(context, centerX, centerY);
    this.drawPlatformLinkages(context);
    if (this.gearManager) {
      this.gearManager.render(context);
    }
    if (this.escapement) {
      this.escapement.render(context);
    }
    if (this.mainspringManager) {
      this.mainspringManager.render(context);
    }
    if (this.cadenceManager) {
      this.cadenceManager.render(context);
    }
    if (this.pendulum) {
      this.pendulum.render(context);
    }
    this.drawState(
      context,
      state,
      centerX,
      GAME_CONFIG.environment.stateLabelY,
    );
  }

  drawBackground(context, width, height) {
    context.fillStyle = GAME_CONFIG.colors.background;
    context.fillRect(0, 0, width, height);

    const metalGradient = context.createLinearGradient(0, 0, 0, height);
    metalGradient.addColorStop(0, "#1c201c");
    metalGradient.addColorStop(0.52, GAME_CONFIG.colors.background);
    metalGradient.addColorStop(1, GAME_CONFIG.colors.vignette);
    context.fillStyle = metalGradient;
    context.fillRect(0, 0, width, height);

    const { centerX, centerY, outerRadius } = GAME_CONFIG.environment;
    const ambientGradient = context.createRadialGradient(
      centerX,
      centerY,
      24,
      centerX,
      centerY,
      outerRadius * 1.18,
    );
    ambientGradient.addColorStop(0, GAME_CONFIG.colors.ambientGlow);
    ambientGradient.addColorStop(0.72, "rgba(77, 57, 34, 0.08)");
    ambientGradient.addColorStop(1, "rgba(7, 10, 8, 0)");
    context.fillStyle = ambientGradient;
    context.fillRect(0, 0, width, height);

    this.drawSurfaceTexture(context, width, height, centerX, centerY, outerRadius);
  }

  drawSurfaceTexture(context, width, height, centerX, centerY, innerRadius) {
    context.save();
    context.beginPath();
    context.rect(0, 0, width, height);
    context.arc(centerX, centerY, innerRadius + 10, 0, Math.PI * 2);
    context.clip("evenodd");

    context.strokeStyle = GAME_CONFIG.colors.brassHighlight;
    context.globalAlpha = 0.035;
    context.lineWidth = 0.7;
    for (let y = 8; y < height; y += 12) {
      context.beginPath();
      context.moveTo(0, y);
      context.lineTo(width, y);
      context.stroke();
    }
    context.restore();
  }

  drawWatchHousing(context, centerX, centerY) {
    const { outerRadius, housingInnerRadius } = GAME_CONFIG.environment;
    context.save();
    context.beginPath();
    context.arc(centerX, centerY, outerRadius, 0, Math.PI * 2);
    const housingGradient = context.createLinearGradient(
      0,
      centerY - outerRadius,
      0,
      centerY + outerRadius,
    );
    housingGradient.addColorStop(0, GAME_CONFIG.colors.copperHighlight);
    housingGradient.addColorStop(0.12, GAME_CONFIG.colors.brassHighlight);
    housingGradient.addColorStop(0.32, GAME_CONFIG.colors.copper);
    housingGradient.addColorStop(0.68, GAME_CONFIG.colors.housingShadow);
    housingGradient.addColorStop(0.9, GAME_CONFIG.colors.copper);
    housingGradient.addColorStop(1, GAME_CONFIG.colors.brass);
    context.fillStyle = housingGradient;
    context.fill();

    context.beginPath();
    context.arc(centerX, centerY, housingInnerRadius, 0, Math.PI * 2);
    context.fillStyle = GAME_CONFIG.colors.housingShadow;
    context.fill();

    context.globalAlpha = 0.82;
    context.strokeStyle = GAME_CONFIG.colors.brassHighlight;
    context.lineWidth = 1.2;
    context.beginPath();
    context.arc(centerX, centerY, outerRadius - 2, 0, Math.PI * 2);
    context.stroke();

    context.globalAlpha = 0.48;
    context.strokeStyle = GAME_CONFIG.colors.brassHighlight;
    context.lineWidth = 1;
    context.beginPath();
    context.arc(centerX, centerY, outerRadius - 10, 0, Math.PI * 2);
    context.stroke();

    context.globalAlpha = 0.65;
    context.strokeStyle = GAME_CONFIG.colors.brass;
    context.lineWidth = 1.5;
    context.beginPath();
    context.arc(centerX, centerY, housingInnerRadius + 1, 0, Math.PI * 2);
    context.stroke();
    context.restore();
  }

  drawInnerRings(context, centerX, centerY) {
    const { housingInnerRadius, innerRimRadius, innerPlateRadius } =
      GAME_CONFIG.environment;

    context.save();
    const plateGradient = context.createRadialGradient(
      centerX - 56,
      centerY - 90,
      12,
      centerX,
      centerY,
      housingInnerRadius,
    );
    plateGradient.addColorStop(0, "#292a23");
    plateGradient.addColorStop(0.58, "#191d19");
    plateGradient.addColorStop(1, "#101410");
    context.fillStyle = plateGradient;
    context.beginPath();
    context.arc(centerX, centerY, housingInnerRadius - 2, 0, Math.PI * 2);
    context.fill();

    context.strokeStyle = GAME_CONFIG.colors.copperHighlight;
    context.globalAlpha = 0.7;
    context.lineWidth = 2;
    context.beginPath();
    context.arc(centerX, centerY, innerRimRadius + 9, 0, Math.PI * 2);
    context.stroke();

    context.strokeStyle = GAME_CONFIG.colors.brass;
    context.globalAlpha = 0.42;
    context.lineWidth = 1;
    context.beginPath();
    context.arc(centerX, centerY, innerRimRadius, 0, Math.PI * 2);
    context.stroke();

    context.strokeStyle = GAME_CONFIG.colors.steel;
    context.globalAlpha = 0.58;
    context.lineWidth = 1.5;
    context.beginPath();
    context.arc(centerX, centerY, innerPlateRadius, 0, Math.PI * 2);
    context.stroke();

    context.strokeStyle = GAME_CONFIG.colors.brassHighlight;
    context.globalAlpha = 0.22;
    context.lineWidth = 0.8;
    context.beginPath();
    context.arc(centerX, centerY, innerPlateRadius - 7, 0, Math.PI * 2);
    context.stroke();
    context.restore();
  }

  drawDecorativeComponents(context, centerX, centerY) {
    const { clearPlayfieldRadius } = GAME_CONFIG.environment;
    const {
      engravedMarkRadius,
      gearOrbitRadius,
      screwOrbitRadius,
      gearRadius,
      screwRadius,
      connectingRodWidth,
      gearAngles,
    } = GAME_CONFIG.decoration;

    drawMechanicalRing(
      context,
      centerX,
      centerY,
      clearPlayfieldRadius + 14,
      clearPlayfieldRadius + 10,
      GAME_CONFIG.colors.steel,
      GAME_CONFIG.colors.brass,
      0.32,
    );
    drawEngravedMarkings(context, centerX, centerY, engravedMarkRadius);

    for (let index = 0; index < gearAngles.length; index += 1) {
      const angle = gearAngles[index];
      const directionX = Math.cos(angle);
      const directionY = Math.sin(angle);
      const gearX = centerX + directionX * gearOrbitRadius;
      const gearY = centerY + directionY * gearOrbitRadius;
      const screwX = centerX + directionX * screwOrbitRadius;
      const screwY = centerY + directionY * screwOrbitRadius;

      drawConnectingRod(
        context,
        centerX + directionX * (gearOrbitRadius + gearRadius - 1),
        centerY + directionY * (gearOrbitRadius + gearRadius - 1),
        centerX + directionX * (screwOrbitRadius - 5),
        centerY + directionY * (screwOrbitRadius - 5),
        connectingRodWidth,
      );
      drawDecorativeGear(
        context,
        gearX,
        gearY,
        gearRadius,
        this.gearRotations[index],
      );
      drawMechanicalScrew(context, screwX, screwY, screwRadius);
    }
  }

  drawPlatformLinkages(context) {
    if (!this.cadenceManager || !this.gearManager) {
      return;
    }

    context.save();
    context.setLineDash([4, 4]);
    context.lineWidth = 1.2;
    for (const platform of this.cadenceManager.all()) {
      if (!platform.active || !platform.sourceGearId) {
        continue;
      }
      const gear = this.gearManager.get(platform.sourceGearId);
      if (!gear) {
        continue;
      }
      context.strokeStyle = platform.isSynchronized
        ? "rgba(158, 230, 154, 0.55)"
        : "rgba(197, 169, 111, 0.32)";
      context.beginPath();
      context.moveTo(gear.x, gear.y);
      context.lineTo(platform.x, platform.y);
      context.stroke();
    }
    context.restore();
  }

  drawState(context, state, centerX, stateY) {
    const stateHint = {
      MENU: "PRESS ENTER TO BEGIN",
      PLAYING: "ESC TO PAUSE | R TO RESET",
      PAUSED: "ENTER TO RESUME",
      LEVEL_COMPLETE: "PRESS ENTER FOR MENU",
      GAME_OVER: "PRESS ENTER FOR MENU",
    }[state];

    context.save();
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillStyle = GAME_CONFIG.colors.primaryText;
    context.font = "15px Georgia, serif";
    context.letterSpacing = "3px";
    context.fillText(state, centerX, stateY);
    context.fillStyle = GAME_CONFIG.colors.mutedText;
    context.font = "8px Georgia, serif";
    context.letterSpacing = "1px";
    context.fillText(stateHint, centerX, stateY + 16);
    context.restore();
  }
}
