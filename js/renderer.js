import { GAME_CONFIG } from "./config.js";

export class Renderer {
  constructor(canvas) {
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
  }

  render(state) {
    const context = this.context;
    const { width, height } = GAME_CONFIG.canvas;

    context.clearRect(0, 0, width, height);
    context.fillStyle = GAME_CONFIG.colors.background;
    context.fillRect(0, 0, width, height);
    this.drawAtmosphere(context, width, height);
    this.drawWatchOutline(context, width / 2, height / 2);
    this.drawState(context, state, width / 2, height / 2);
  }

  drawAtmosphere(context, width, height) {
    const gradient = context.createRadialGradient(
      width / 2,
      height / 2,
      60,
      width / 2,
      height / 2,
      width * 0.62,
    );
    gradient.addColorStop(0, GAME_CONFIG.colors.ambientGlow);
    gradient.addColorStop(1, GAME_CONFIG.colors.vignette);
    context.fillStyle = gradient;
    context.fillRect(0, 0, width, height);
  }

  drawWatchOutline(context, centerX, centerY) {
    const outerRadius = 176;

    context.save();
    context.globalAlpha = 0.52;
    context.strokeStyle = GAME_CONFIG.colors.brass;
    context.lineWidth = 1;
    context.beginPath();
    context.arc(centerX, centerY, outerRadius, 0, Math.PI * 2);
    context.stroke();

    context.globalAlpha = 0.25;
    context.strokeStyle = GAME_CONFIG.colors.brassHighlight;
    context.beginPath();
    context.arc(centerX, centerY, outerRadius - 9, 0, Math.PI * 2);
    context.stroke();

    for (let mark = 0; mark < 60; mark += 1) {
      const angle = (mark / 60) * Math.PI * 2 - Math.PI / 2;
      const majorMark = mark % 5 === 0;
      const innerRadius = majorMark ? 151 : 158;
      const outerMarkRadius = 163;

      context.lineWidth = majorMark ? 1.5 : 0.8;
      context.globalAlpha = majorMark ? 0.56 : 0.32;
      context.strokeStyle = majorMark
        ? GAME_CONFIG.colors.brassHighlight
        : GAME_CONFIG.colors.brass;
      context.beginPath();
      context.moveTo(
        centerX + Math.cos(angle) * innerRadius,
        centerY + Math.sin(angle) * innerRadius,
      );
      context.lineTo(
        centerX + Math.cos(angle) * outerMarkRadius,
        centerY + Math.sin(angle) * outerMarkRadius,
      );
      context.stroke();
    }

    context.globalAlpha = 0.24;
    context.strokeStyle = GAME_CONFIG.colors.brass;
    context.beginPath();
    context.arc(centerX, centerY, 76, 0, Math.PI * 2);
    context.stroke();
    context.restore();
  }

  drawState(context, state, centerX, centerY) {
    const stateHint = {
      MENU: "PRESS ENTER TO BEGIN",
      PLAYING: "ESC TO PAUSE",
      PAUSED: "ENTER TO RESUME",
      LEVEL_COMPLETE: "RETURN TO MENU",
      GAME_OVER: "RETURN TO MENU",
    }[state];

    context.save();
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillStyle = GAME_CONFIG.colors.mutedText;
    context.font = "12px Georgia, serif";
    context.letterSpacing = "3px";
    context.fillText(GAME_CONFIG.title.toUpperCase(), centerX, centerY - 19);

    context.fillStyle = GAME_CONFIG.colors.primaryText;
    context.font = "26px Georgia, serif";
    context.letterSpacing = "5px";
    context.fillText(state, centerX, centerY + 20);
    context.fillStyle = GAME_CONFIG.colors.mutedText;
    context.font = "11px Georgia, serif";
    context.letterSpacing = "2px";
    context.fillText(stateHint, centerX, centerY + 53);
    context.restore();
  }
}
