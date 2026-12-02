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
    {
      gearManager,
      pendulum,
      escapement,
      cadenceManager,
      mainspringManager,
      levelManager,
      tutorialManager,
    } = {},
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
    this.levelManager = levelManager;
    this.tutorialManager = tutorialManager;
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

  render(state, activePlayTimeSeconds = 0) {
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
    if (state === GAME_STATES.MENU) {
      this.drawLevelSelectOverlay(context);
      if (this.tutorialManager?.isOpen) {
        this.drawTutorialOverlay(context);
      }
      return;
    }

    this.drawMechanismPanel(context, state, activePlayTimeSeconds);
    this.drawCadencePanel(context);
    this.drawGuidancePanel(context, state);
    if (state === GAME_STATES.LEVEL_COMPLETE) {
      this.drawLevelCompleteOverlay(context, activePlayTimeSeconds);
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

  drawPanelFrame(context, x, y, width, height, title) {
    context.save();
    context.fillStyle = "rgba(18, 22, 18, 0.84)";
    context.strokeStyle = "rgba(155, 128, 80, 0.45)";
    context.lineWidth = 1.2;
    context.beginPath();
    context.roundRect(x, y, width, height, 6);
    context.fill();
    context.stroke();

    context.fillStyle = GAME_CONFIG.colors.brassHighlight;
    context.font = "11px Georgia, serif";
    context.textAlign = "left";
    context.textBaseline = "top";
    context.fillText(title, x + 12, y + 11);

    context.strokeStyle = "rgba(155, 128, 80, 0.25)";
    context.lineWidth = 1;
    context.beginPath();
    context.moveTo(x + 12, y + 29);
    context.lineTo(x + width - 12, y + 29);
    context.stroke();
    context.restore();
  }

  drawMechanismPanel(context, state, activePlayTimeSeconds) {
    const x = 22;
    const y = 115;
    const width = 184;
    const height = 310;
    this.drawPanelFrame(context, x, y, width, height, "MECHANISM");

    context.save();
    context.textAlign = "left";
    context.textBaseline = "top";

    // Weight indicator
    const weight = this.pendulum ? Math.round(this.pendulum.weightDistance) : 0;
    const minW = this.pendulum ? this.pendulum.minWeightDistance : 30;
    const maxW = this.pendulum ? this.pendulum.maxWeightDistance : 100;
    const weightNorm =
      maxW > minW ? (weight - minW) / (maxW - minW) : 0;

    context.fillStyle = GAME_CONFIG.colors.mutedText;
    context.font = "9px Georgia, serif";
    context.fillText("PENDULUM WEIGHT", x + 12, y + 40);
    context.fillStyle = GAME_CONFIG.colors.primaryText;
    context.font = "12px Georgia, serif";
    context.fillText(`${weight}  (${minW}–${maxW})`, x + 12, y + 54);

    context.fillStyle = "rgba(83, 84, 75, 0.5)";
    context.fillRect(x + 12, y + 74, width - 24, 4);
    context.fillStyle = GAME_CONFIG.colors.brassHighlight;
    context.fillRect(x + 12, y + 74, (width - 24) * weightNorm, 4);
    context.fillStyle = GAME_CONFIG.colors.mutedText;
    context.font = "8px Georgia, serif";
    context.fillText("FAST", x + 12, y + 82);
    context.textAlign = "right";
    context.fillText("SLOW", x + width - 12, y + 82);
    context.textAlign = "left";

    // Escapement tempo
    const bpm = this.escapement ? Math.round(this.escapement.cadenceBpm) : 0;
    const lastEvent = this.escapement?.lastEvent
      ? this.escapement.lastEvent.toUpperCase()
      : "IDLE";
    context.fillStyle = GAME_CONFIG.colors.mutedText;
    context.font = "9px Georgia, serif";
    context.fillText("ESCAPEMENT TEMPO", x + 12, y + 106);
    context.fillStyle = GAME_CONFIG.colors.primaryText;
    context.font = "12px Georgia, serif";
    context.fillText(`${bpm} BPM  [${lastEvent}]`, x + 12, y + 120);

    // Gear train output
    const isSlipping = Boolean(this.mainspringManager?.isSlipping);
    const mult = this.mainspringManager ? this.mainspringManager.outputMultiplier : 1;
    const gearLabel =
      state === GAME_STATES.PAUSED
        ? "PAUSED"
        : isSlipping
          ? `SLIPPING (${Math.round(mult * 100)}%)`
          : `COUPLED (${Math.round(mult * 100)}%)`;
    context.fillStyle = GAME_CONFIG.colors.mutedText;
    context.font = "9px Georgia, serif";
    context.fillText("GEAR TRAIN", x + 12, y + 150);
    context.fillStyle = isSlipping ? "#f07c65" : GAME_CONFIG.colors.primaryText;
    context.font = "12px Georgia, serif";
    context.fillText(gearLabel, x + 12, y + 164);

    // Mainspring tension
    const spring = this.mainspringManager?.all()?.[0];
    const tension = spring ? Math.round(spring.tension) : 0;
    const springState = spring ? spring.state.toUpperCase() : "NORMAL";
    const springColor =
      springState === "SLIPPING"
        ? "#d95b43"
        : springState === "WARNING"
          ? "#e3b25d"
          : springState === "RECOVERING"
            ? "#8fc48a"
            : GAME_CONFIG.colors.brassHighlight;

    context.fillStyle = GAME_CONFIG.colors.mutedText;
    context.font = "9px Georgia, serif";
    context.fillText("MAINSPRING", x + 12, y + 194);
    context.fillStyle = springColor;
    context.font = "12px Georgia, serif";
    context.fillText(`${tension}%  ${springState}`, x + 12, y + 208);

    context.fillStyle = "rgba(83, 84, 75, 0.5)";
    context.fillRect(x + 12, y + 228, width - 24, 5);
    context.fillStyle = springColor;
    context.fillRect(x + 12, y + 228, ((width - 24) * tension) / 100, 5);

    // Active play time
    context.fillStyle = GAME_CONFIG.colors.mutedText;
    context.font = "9px Georgia, serif";
    context.fillText("TIME", x + 12, y + 252);
    context.fillStyle = GAME_CONFIG.colors.primaryText;
    context.font = "12px Georgia, serif";
    context.fillText(`${activePlayTimeSeconds.toFixed(1)}s`, x + 12, y + 266);

    context.restore();
  }

  drawCadencePanel(context) {
    if (!this.cadenceManager) {
      return;
    }

    const x = 794;
    const y = 115;
    const width = 184;
    const platforms = this.cadenceManager.all();
    const rowSpacing = platforms.length >= 3 ? 52 : 68;
    const height = Math.max(160, 82 + platforms.length * rowSpacing);
    this.drawPanelFrame(context, x, y, width, height, "CADENCE TARGETS");

    let lockedCount = 0;

    context.save();
    context.textAlign = "left";
    context.textBaseline = "top";

    platforms.forEach((platform, idx) => {
      if (platform.isSynchronized) {
        lockedCount += 1;
      }
      const rowY = y + 40 + idx * rowSpacing;
      const name = platform.label;
      const statusColor = platform.isSynchronized
        ? "#9ee69a"
        : platform.syncState === "synchronized"
          ? "#aee8a8"
          : platform.syncState === "near"
            ? "#e3b25d"
            : GAME_CONFIG.colors.mutedText;

      context.fillStyle = GAME_CONFIG.colors.mutedText;
      context.font = "9px Georgia, serif";
      context.fillText(name, x + 12, rowY);

      context.fillStyle = statusColor;
      context.font = "11px Georgia, serif";
      context.fillText(
        `${Math.round(platform.currentCadence)} / ${Math.round(platform.targetCadence)} BPM`,
        x + 12,
        rowY + 13,
      );

      context.textAlign = "right";
      context.font = "9px Georgia, serif";
      context.fillText(platform.syncState.toUpperCase(), x + width - 12, rowY);
      context.textAlign = "left";

      context.fillStyle = "rgba(83, 84, 75, 0.5)";
      context.fillRect(x + 12, rowY + 30, width - 24, 5);
      context.fillStyle = statusColor;
      context.fillRect(x + 12, rowY + 30, (width - 24) * platform.progressRatio, 5);
    });

    context.fillStyle = GAME_CONFIG.colors.primaryText;
    context.font = "11px Georgia, serif";
    context.fillText(`LOCKED: ${lockedCount} / ${platforms.length}`, x + 12, y + height - 24);

    context.restore();
  }

  getLevelCardLayout() {
    const levels = this.levelManager?.allLevels ?? [];
    const cols = 4;
    const cardW = 182;
    const cardH = 136;
    const gapX = 16;
    const gapY = 16;
    const totalW = cols * cardW + (cols - 1) * gapX;
    const startX = GAME_CONFIG.environment.centerX - totalW / 2;
    const startY = 168;

    return levels.map((level, index) => {
      const col = index % cols;
      const row = Math.floor(index / cols);
      return {
        level,
        x: startX + col * (cardW + gapX),
        y: startY + row * (cardH + gapY),
        width: cardW,
        height: cardH,
      };
    });
  }

  hitTestLevelCard(pointerX, pointerY) {
    for (const card of this.getLevelCardLayout()) {
      if (
        pointerX >= card.x &&
        pointerX <= card.x + card.width &&
        pointerY >= card.y &&
        pointerY <= card.y + card.height
      ) {
        return card.level;
      }
    }
    return null;
  }

  getHowToPlayButtonBounds() {
    return { x: 758, y: 92, width: 134, height: 30 };
  }

  hitTestHowToPlayButton(pointerX, pointerY) {
    const b = this.getHowToPlayButtonBounds();
    return (
      pointerX >= b.x &&
      pointerX <= b.x + b.width &&
      pointerY >= b.y &&
      pointerY <= b.y + b.height
    );
  }

  getTutorialControlLayout() {
    const panelX = 110;
    const panelY = 74;
    const panelW = 780;
    const panelH = 452;
    const footerY = panelY + panelH - 54;

    return {
      panel: { x: panelX, y: panelY, width: panelW, height: panelH },
      close: { x: panelX + panelW - 86, y: panelY + 18, width: 68, height: 28 },
      prev: { x: panelX + 28, y: footerY, width: 116, height: 34 },
      back: {
        x: GAME_CONFIG.environment.centerX - 96,
        y: footerY,
        width: 192,
        height: 34,
      },
      next: { x: panelX + panelW - 144, y: footerY, width: 116, height: 34 },
    };
  }

  hitTestTutorialControl(pointerX, pointerY) {
    const layout = this.getTutorialControlLayout();
    for (const key of ["close", "prev", "back", "next"]) {
      const b = layout[key];
      if (
        pointerX >= b.x &&
        pointerX <= b.x + b.width &&
        pointerY >= b.y &&
        pointerY <= b.y + b.height
      ) {
        return key;
      }
    }
    return null;
  }

  drawLevelSelectOverlay(context) {
    if (!this.levelManager) {
      return;
    }

    const panelX = 86;
    const panelY = 74;
    const panelW = 828;
    const panelH = 452;
    const cards = this.getLevelCardLayout();

    context.save();
    context.fillStyle = "rgba(13, 17, 13, 0.9)";
    context.strokeStyle = GAME_CONFIG.colors.brass;
    context.lineWidth = 1.6;
    context.beginPath();
    context.roundRect(panelX, panelY, panelW, panelH, 12);
    context.fill();
    context.stroke();

    context.textAlign = "center";
    context.textBaseline = "top";
    context.fillStyle = GAME_CONFIG.colors.primaryText;
    context.font = "20px Georgia, serif";
    context.fillText("POCKET WATCH CAMPAIGN", GAME_CONFIG.environment.centerX, panelY + 22);

    context.fillStyle = GAME_CONFIG.colors.mutedText;
    context.font = "11px Georgia, serif";
    context.fillText(
      `PROGRESS: ${this.levelManager.completedCount} / ${this.levelManager.totalLevels} LEVELS COMPLETED`,
      GAME_CONFIG.environment.centerX,
      panelY + 54,
    );

    for (const card of cards) {
      const { level, x, y, width, height } = card;
      const unlocked = this.levelManager.isUnlocked(level.id);
      const completed = this.levelManager.isCompleted(level.id);
      const selected = this.levelManager.currentLevelId === level.id;

      context.fillStyle = !unlocked
        ? "rgba(20, 23, 20, 0.85)"
        : completed
          ? "rgba(32, 50, 34, 0.92)"
          : "rgba(38, 34, 24, 0.94)";
      context.strokeStyle = selected && unlocked
        ? GAME_CONFIG.colors.primaryText
        : completed
          ? "#8fc48a"
          : unlocked
            ? GAME_CONFIG.colors.brass
            : "rgba(83, 84, 75, 0.5)";
      context.lineWidth = selected && unlocked ? 2.2 : 1.2;

      context.beginPath();
      context.roundRect(x, y, width, height, 8);
      context.fill();
      context.stroke();

      context.textAlign = "left";
      context.fillStyle = unlocked ? GAME_CONFIG.colors.brassHighlight : "#727060";
      context.font = "10px Georgia, serif";
      context.fillText(`LEVEL ${String(level.id).padStart(2, "0")}`, x + 12, y + 12);

      context.textAlign = "right";
      context.fillStyle = unlocked ? GAME_CONFIG.colors.mutedText : "#616052";
      context.font = "10px Georgia, serif";
      context.fillText(level.difficulty, x + width - 12, y + 12);
      context.textAlign = "left";

      context.fillStyle = unlocked ? GAME_CONFIG.colors.primaryText : "#848270";
      context.font = "14px Georgia, serif";
      context.fillText(level.name, x + 12, y + 34, width - 24);

      const targetSummary = (level.platforms ?? [])
        .map((p) => `${Math.round(p.targetCadence)}`)
        .join(" / ");
      const objectiveText = `${level.platforms?.length ?? 0} target${(level.platforms?.length ?? 0) === 1 ? "" : "s"} · ${targetSummary} BPM`;
      context.fillStyle = unlocked ? GAME_CONFIG.colors.mutedText : "#616052";
      context.font = "10px Georgia, serif";
      context.fillText(objectiveText, x + 12, y + 62, width - 24);

      context.fillStyle = completed
        ? "#9ee69a"
        : unlocked
          ? "#e3b25d"
          : "#727060";
      context.font = "10px Georgia, serif";
      context.fillText(
        completed ? "COMPLETED" : unlocked ? "UNLOCKED" : "LOCKED",
        x + 12,
        y + height - 24,
      );
    }

    context.textAlign = "center";
    context.fillStyle = GAME_CONFIG.colors.mutedText;
    context.font = "11px Georgia, serif";
    context.fillText(
      "CLICK AN UNLOCKED LEVEL OR PRESS 1–8  ·  ENTER TO PLAY SELECTED LEVEL",
      GAME_CONFIG.environment.centerX,
      panelY + panelH - 30,
    );

    const howBtn = this.getHowToPlayButtonBounds();
    context.fillStyle = "rgba(44, 38, 25, 0.95)";
    context.strokeStyle = GAME_CONFIG.colors.brassHighlight;
    context.lineWidth = 1.2;
    context.beginPath();
    context.roundRect(howBtn.x, howBtn.y, howBtn.width, howBtn.height, 6);
    context.fill();
    context.stroke();

    context.fillStyle = GAME_CONFIG.colors.primaryText;
    context.font = "11px Georgia, serif";
    context.textBaseline = "middle";
    context.fillText(
      "HOW TO PLAY",
      howBtn.x + howBtn.width / 2,
      howBtn.y + howBtn.height / 2,
    );
    context.restore();
  }

  drawWrappedText(context, text, x, y, maxWidth, lineHeight) {
    const words = String(text).split(" ");
    let line = "";
    let currentY = y;

    for (const word of words) {
      const candidate = line ? `${line} ${word}` : word;
      if (context.measureText(candidate).width > maxWidth && line) {
        context.fillText(line, x, currentY);
        line = word;
        currentY += lineHeight;
      } else {
        line = candidate;
      }
    }
    if (line) {
      context.fillText(line, x, currentY);
      currentY += lineHeight;
    }
    return currentY;
  }

  drawTutorialButton(context, bounds, label, enabled = true, accent = false) {
    context.save();
    context.fillStyle = !enabled
      ? "rgba(22, 25, 22, 0.7)"
      : accent
        ? "rgba(50, 44, 28, 0.96)"
        : "rgba(32, 36, 31, 0.95)";
    context.strokeStyle = !enabled
      ? "rgba(83, 84, 75, 0.45)"
      : accent
        ? GAME_CONFIG.colors.primaryText
        : GAME_CONFIG.colors.brass;
    context.lineWidth = accent && enabled ? 1.5 : 1.1;
    context.beginPath();
    context.roundRect(bounds.x, bounds.y, bounds.width, bounds.height, 6);
    context.fill();
    context.stroke();

    context.fillStyle = !enabled
      ? "#656456"
      : accent
        ? GAME_CONFIG.colors.primaryText
        : GAME_CONFIG.colors.brassHighlight;
    context.font = "11px Georgia, serif";
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillText(
      label,
      bounds.x + bounds.width / 2,
      bounds.y + bounds.height / 2,
    );
    context.restore();
  }

  drawTutorialOverlay(context) {
    if (!this.tutorialManager) {
      return;
    }

    const page = this.tutorialManager.currentPage;
    const layout = this.getTutorialControlLayout();
    const { x: panelX, y: panelY, width: panelW, height: panelH } = layout.panel;

    context.save();
    context.fillStyle = "rgba(8, 10, 8, 0.72)";
    context.fillRect(0, 0, GAME_CONFIG.canvas.width, GAME_CONFIG.canvas.height);

    context.fillStyle = "rgba(15, 19, 15, 0.97)";
    context.strokeStyle = GAME_CONFIG.colors.brassHighlight;
    context.lineWidth = 1.6;
    context.beginPath();
    context.roundRect(panelX, panelY, panelW, panelH, 12);
    context.fill();
    context.stroke();

    // Header
    context.textAlign = "left";
    context.textBaseline = "top";
    context.fillStyle = GAME_CONFIG.colors.brassHighlight;
    context.font = "11px Georgia, serif";
    context.fillText(
      `HOW TO PLAY  ·  PAGE ${this.tutorialManager.currentPageNumber} / ${this.tutorialManager.totalPages}`,
      panelX + 28,
      panelY + 22,
    );

    context.fillStyle = GAME_CONFIG.colors.primaryText;
    context.font = "20px Georgia, serif";
    context.fillText(page.title, panelX + 28, panelY + 44);

    context.fillStyle = GAME_CONFIG.colors.mutedText;
    context.font = "12px Georgia, serif";
    context.fillText(page.subtitle, panelX + 28, panelY + 72);

    context.strokeStyle = "rgba(155, 128, 80, 0.35)";
    context.lineWidth = 1;
    context.beginPath();
    context.moveTo(panelX + 28, panelY + 98);
    context.lineTo(panelX + panelW - 28, panelY + 98);
    context.stroke();

    // Body items
    let itemY = panelY + 114;
    const contentWidth = panelW - 76;
    for (const item of page.items) {
      context.fillStyle = "rgba(28, 32, 26, 0.85)";
      context.strokeStyle = "rgba(155, 128, 80, 0.3)";
      context.lineWidth = 1;
      const boxHeight = page.items.length >= 5 ? 48 : 60;
      context.beginPath();
      context.roundRect(panelX + 28, itemY, panelW - 56, boxHeight, 6);
      context.fill();
      context.stroke();

      context.fillStyle = GAME_CONFIG.colors.brassHighlight;
      context.font = "12px Georgia, serif";
      context.fillText(item.label, panelX + 40, itemY + 8);

      context.fillStyle = GAME_CONFIG.colors.primaryText;
      context.font = "11px Georgia, serif";
      this.drawWrappedText(
        context,
        item.detail,
        panelX + 40,
        itemY + 25,
        contentWidth,
        14,
      );
      itemY += boxHeight + (page.items.length >= 5 ? 7 : 10);
    }

    // Navigation buttons
    this.drawTutorialButton(context, layout.close, "CLOSE", true, false);
    this.drawTutorialButton(
      context,
      layout.prev,
      "PREVIOUS",
      this.tutorialManager.canGoPrevious,
      false,
    );
    this.drawTutorialButton(
      context,
      layout.back,
      "BACK TO CAMPAIGN",
      true,
      false,
    );
    this.drawTutorialButton(
      context,
      layout.next,
      "NEXT",
      this.tutorialManager.canGoNext,
      this.tutorialManager.canGoNext,
    );

    context.textAlign = "center";
    context.fillStyle = GAME_CONFIG.colors.mutedText;
    context.font = "10px Georgia, serif";
    context.fillText(
      "LEFT / RIGHT ARROWS TO NAVIGATE  ·  ESC TO CLOSE",
      GAME_CONFIG.environment.centerX,
      panelY + panelH - 16,
    );
    context.restore();
  }

  drawLevelCompleteOverlay(context, activePlayTimeSeconds) {
    const level = this.levelManager?.getCurrentLevel();
    const campaignDone = Boolean(this.levelManager?.isCampaignComplete);
    const hasNext = level && level.id < (this.levelManager?.totalLevels ?? 8);

    const panelX = 275;
    const panelY = 200;
    const panelW = 450;
    const panelH = 200;

    context.save();
    context.fillStyle = "rgba(13, 17, 13, 0.92)";
    context.strokeStyle = "#9ee69a";
    context.lineWidth = 1.6;
    context.beginPath();
    context.roundRect(panelX, panelY, panelW, panelH, 10);
    context.fill();
    context.stroke();

    context.textAlign = "center";
    context.textBaseline = "top";
    context.fillStyle = "#9ee69a";
    context.font = "16px Georgia, serif";
    context.fillText(
      campaignDone ? "CAMPAIGN COMPLETE!" : `LEVEL ${level?.id ?? ""} COMPLETE`,
      GAME_CONFIG.environment.centerX,
      panelY + 26,
    );

    context.fillStyle = GAME_CONFIG.colors.primaryText;
    context.font = "14px Georgia, serif";
    context.fillText(
      level ? level.name : "",
      GAME_CONFIG.environment.centerX,
      panelY + 58,
    );

    context.fillStyle = GAME_CONFIG.colors.mutedText;
    context.font = "11px Georgia, serif";
    context.fillText(
      `Time: ${activePlayTimeSeconds.toFixed(1)}s  ·  Progress: ${this.levelManager?.completedCount ?? 0} / ${this.levelManager?.totalLevels ?? 8}`,
      GAME_CONFIG.environment.centerX,
      panelY + 90,
    );

    context.fillStyle = GAME_CONFIG.colors.brassHighlight;
    context.font = "11px Georgia, serif";
    context.fillText(
      hasNext
        ? "PRESS ENTER FOR NEXT LEVEL  ·  M FOR LEVEL SELECT"
        : "ALL 8 LEVELS MASTERED! PRESS ENTER FOR LEVEL SELECT",
      GAME_CONFIG.environment.centerX,
      panelY + 142,
    );
    context.restore();
  }

  getContextualGuidance(state) {
    const level = this.levelManager?.getCurrentLevel();
    if (state === GAME_STATES.MENU) {
      return level
        ? `${level.name}: ${level.description}`
        : "Select an unlocked level to begin.";
    }
    if (state === GAME_STATES.PAUSED) {
      return "Simulation paused. Press Enter or Esc to resume, or M for menu.";
    }
    if (state === GAME_STATES.LEVEL_COMPLETE) {
      if (this.levelManager?.isCampaignComplete) {
        return "Campaign complete! All 8 levels mastered. Press Enter for menu.";
      }
      return "Level complete! Press Enter for next level or M for level select.";
    }
    if (state === GAME_STATES.GAME_OVER) {
      return "Mechanism halted. Press Enter to return to menu.";
    }

    if (this.mainspringManager?.isSlipping) {
      return "Mainspring slipping! Slide weight outward (down) to slow tempo and recover.";
    }

    const spring = this.mainspringManager?.all()?.[0];
    if (spring?.state === "warning") {
      return "Spring tension high! Avoid staying at high speed too long.";
    }

    const platforms = this.cadenceManager?.all() ?? [];
    const unlocked = platforms.filter((p) => p.active && !p.isSynchronized);
    if (unlocked.length === 0 && platforms.length > 0) {
      return "All platforms synchronized!";
    }

    const syncing = unlocked.find((p) => p.syncState === "synchronized");
    if (syncing) {
      return "On target! Hold steady until the platform locks.";
    }

    const near = unlocked.find((p) => p.syncState === "near");
    if (near) {
      return "Close to target cadence. Fine-tune the weight position.";
    }

    const nextTarget = unlocked[0];
    if (nextTarget) {
      if (nextTarget.currentCadence < nextTarget.targetCadence) {
        return `Slide weight inward (up) to speed up toward ${Math.round(nextTarget.targetCadence)} BPM.`;
      }
      return `Slide weight outward (down) to slow down toward ${Math.round(nextTarget.targetCadence)} BPM.`;
    }

    return "Drag the pendulum weight to adjust tempo.";
  }

  drawGuidancePanel(context, state) {
    const x = 794;
    const platforms = this.cadenceManager?.all() ?? [];
    const cadenceBottom =
      115 + Math.max(160, 82 + platforms.length * (platforms.length >= 3 ? 52 : 68));
    const y = cadenceBottom + 14;
    const width = 184;
    const height = 132;
    this.drawPanelFrame(context, x, y, width, height, "GUIDANCE");

    const message = this.getContextualGuidance(state);
    const words = message.split(" ");
    const lines = [];
    let currentLine = "";

    context.save();
    context.font = "11px Georgia, serif";
    context.fillStyle = this.mainspringManager?.isSlipping
      ? "#f07c65"
      : GAME_CONFIG.colors.primaryText;
    context.textAlign = "left";
    context.textBaseline = "top";

    const maxWidth = width - 24;
    for (const word of words) {
      const candidate = currentLine ? `${currentLine} ${word}` : word;
      if (context.measureText(candidate).width > maxWidth && currentLine) {
        lines.push(currentLine);
        currentLine = word;
      } else {
        currentLine = candidate;
      }
    }
    if (currentLine) {
      lines.push(currentLine);
    }

    lines.forEach((line, index) => {
      context.fillText(line, x + 12, y + 40 + index * 16);
    });
    context.restore();
  }

  drawState(context, state, centerX, stateY) {
    const level = this.levelManager?.getCurrentLevel();
    const title =
      state === GAME_STATES.PLAYING && level
        ? `LEVEL ${level.id} · ${level.name.toUpperCase()}`
        : state;
    const stateHint = {
      MENU: "SELECT LEVEL OR PRESS ENTER",
      PLAYING: "ESC PAUSE · R RESET · M MENU",
      PAUSED: "ENTER RESUME · M MENU",
      LEVEL_COMPLETE: "ENTER CONTINUE · M MENU",
      GAME_OVER: "PRESS ENTER FOR MENU",
    }[state];

    context.save();
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillStyle = GAME_CONFIG.colors.primaryText;
    context.font = "15px Georgia, serif";
    context.letterSpacing = "3px";
    context.fillText(title, centerX, stateY);
    context.fillStyle = GAME_CONFIG.colors.mutedText;
    context.font = "8px Georgia, serif";
    context.letterSpacing = "1px";
    context.fillText(stateHint, centerX, stateY + 16);
    context.restore();
  }
}
