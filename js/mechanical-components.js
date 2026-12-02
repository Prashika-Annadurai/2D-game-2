import { GAME_CONFIG } from "./config.js";

export function drawMechanicalRing(
  context,
  centerX,
  centerY,
  outerRadius,
  innerRadius,
  color,
  highlight,
  opacity = 1,
) {
  context.save();
  context.globalAlpha *= opacity;
  const gradient = context.createLinearGradient(
    centerX - outerRadius,
    centerY - outerRadius,
    centerX + outerRadius,
    centerY + outerRadius,
  );
  gradient.addColorStop(0, highlight);
  gradient.addColorStop(0.5, color);
  gradient.addColorStop(1, highlight);

  context.beginPath();
  context.arc(centerX, centerY, outerRadius, 0, Math.PI * 2);
  context.arc(centerX, centerY, innerRadius, 0, Math.PI * 2, true);
  context.fillStyle = gradient;
  context.fill("evenodd");

  context.lineWidth = 0.8;
  context.strokeStyle = highlight;
  context.beginPath();
  context.arc(centerX, centerY, outerRadius, 0, Math.PI * 2);
  context.stroke();
  context.strokeStyle = color;
  context.beginPath();
  context.arc(centerX, centerY, innerRadius, 0, Math.PI * 2);
  context.stroke();
  context.restore();
}

export function drawEngravedMarkings(context, centerX, centerY, radius) {
  const { brass, brassHighlight } = GAME_CONFIG.colors;
  const { engravedMarkCount, majorMarkEvery, majorMarkLength, minorMarkLength } =
    GAME_CONFIG.decoration;

  context.save();
  for (let mark = 0; mark < engravedMarkCount; mark += 1) {
    const angle = (mark / engravedMarkCount) * Math.PI * 2 - Math.PI / 2;
    const majorMark = mark % majorMarkEvery === 0;
    const outerRadius = radius + 1;
    const innerRadius = radius - (majorMark ? majorMarkLength : minorMarkLength);

    context.globalAlpha = majorMark ? 0.68 : 0.34;
    context.strokeStyle = majorMark ? brassHighlight : brass;
    context.lineWidth = majorMark ? 1.25 : 0.7;
    context.beginPath();
    context.moveTo(
      centerX + Math.cos(angle) * innerRadius,
      centerY + Math.sin(angle) * innerRadius,
    );
    context.lineTo(
      centerX + Math.cos(angle) * outerRadius,
      centerY + Math.sin(angle) * outerRadius,
    );
    context.stroke();
  }
  context.restore();
}

export function drawDecorativeGear(context, centerX, centerY, radius, rotation) {
  const teeth = GAME_CONFIG.decoration.gearTeeth;
  const rootRadius = radius * 0.78;
  const toothStep = (Math.PI * 2) / teeth;

  context.save();
  context.translate(centerX, centerY);
  context.rotate(rotation);
  context.beginPath();
  for (let tooth = 0; tooth < teeth; tooth += 1) {
    const baseAngle = tooth * toothStep;
    const points = [
      [0, rootRadius],
      [0.16, rootRadius],
      [0.24, radius],
      [0.7, radius],
      [0.78, rootRadius],
      [1, rootRadius],
    ];

    for (const [fraction, pointRadius] of points) {
      const angle = baseAngle + fraction * toothStep;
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

  const gearGradient = context.createRadialGradient(
    0,
    0,
    radius * 0.36,
    0,
    0,
    radius,
  );
  gearGradient.addColorStop(0, GAME_CONFIG.colors.steel);
  gearGradient.addColorStop(0.72, GAME_CONFIG.colors.housingShadow);
  gearGradient.addColorStop(1, GAME_CONFIG.colors.copper);
  context.fillStyle = gearGradient;
  context.globalAlpha = 0.88;
  context.fill();
  context.strokeStyle = GAME_CONFIG.colors.brass;
  context.globalAlpha = 0.74;
  context.lineWidth = 0.9;
  context.stroke();

  context.strokeStyle = GAME_CONFIG.colors.brassHighlight;
  context.globalAlpha = 0.46;
  context.lineWidth = 0.8;
  for (let spoke = 0; spoke < 4; spoke += 1) {
    const angle = (spoke / 4) * Math.PI * 2;
    context.beginPath();
    context.moveTo(Math.cos(angle) * radius * 0.2, Math.sin(angle) * radius * 0.2);
    context.lineTo(Math.cos(angle) * radius * 0.55, Math.sin(angle) * radius * 0.55);
    context.stroke();
  }

  drawMechanicalRing(
    context,
    0,
    0,
    radius * 0.48,
    radius * 0.34,
    GAME_CONFIG.colors.copper,
    GAME_CONFIG.colors.brassHighlight,
    0.9,
  );
  context.fillStyle = GAME_CONFIG.colors.brassHighlight;
  context.globalAlpha = 0.82;
  context.beginPath();
  context.arc(0, 0, radius * 0.12, 0, Math.PI * 2);
  context.fill();
  context.restore();
}

export function drawMechanicalScrew(context, centerX, centerY, radius) {
  context.save();
  const screwGradient = context.createRadialGradient(
    centerX - radius * 0.3,
    centerY - radius * 0.35,
    radius * 0.12,
    centerX,
    centerY,
    radius,
  );
  screwGradient.addColorStop(0, GAME_CONFIG.colors.steel);
  screwGradient.addColorStop(0.74, GAME_CONFIG.colors.housingShadow);
  screwGradient.addColorStop(1, GAME_CONFIG.colors.copper);
  context.fillStyle = screwGradient;
  context.beginPath();
  context.arc(centerX, centerY, radius, 0, Math.PI * 2);
  context.fill();

  context.strokeStyle = GAME_CONFIG.colors.brassHighlight;
  context.globalAlpha = 0.72;
  context.lineWidth = 0.8;
  context.stroke();

  context.strokeStyle = GAME_CONFIG.colors.brass;
  context.globalAlpha = 0.8;
  context.lineWidth = 1;
  context.beginPath();
  context.moveTo(centerX - radius * 0.45, centerY + radius * 0.45);
  context.lineTo(centerX + radius * 0.45, centerY - radius * 0.45);
  context.stroke();
  context.restore();
}

export function drawConnectingRod(
  context,
  startX,
  startY,
  endX,
  endY,
  width,
) {
  const length = Math.hypot(endX - startX, endY - startY);
  const angle = Math.atan2(endY - startY, endX - startX);

  context.save();
  context.translate(startX, startY);
  context.rotate(angle);
  context.lineCap = "round";

  context.strokeStyle = GAME_CONFIG.colors.housingShadow;
  context.lineWidth = width + 2;
  context.beginPath();
  context.moveTo(0, 0);
  context.lineTo(length, 0);
  context.stroke();

  const rodGradient = context.createLinearGradient(0, -width / 2, 0, width / 2);
  rodGradient.addColorStop(0, GAME_CONFIG.colors.brassHighlight);
  rodGradient.addColorStop(0.5, GAME_CONFIG.colors.copper);
  rodGradient.addColorStop(1, GAME_CONFIG.colors.housingShadow);
  context.strokeStyle = rodGradient;
  context.lineWidth = width;
  context.beginPath();
  context.moveTo(0, 0);
  context.lineTo(length, 0);
  context.stroke();

  context.strokeStyle = GAME_CONFIG.colors.brassHighlight;
  context.globalAlpha = 0.55;
  context.lineWidth = 0.65;
  context.beginPath();
  context.moveTo(width * 0.35, -width * 0.14);
  context.lineTo(length - width * 0.35, -width * 0.14);
  context.stroke();
  context.restore();
}
