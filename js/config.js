const targetFrameRate = 60;

export const GAME_STATES = Object.freeze({
  MENU: "MENU",
  PLAYING: "PLAYING",
  PAUSED: "PAUSED",
  LEVEL_COMPLETE: "LEVEL_COMPLETE",
  GAME_OVER: "GAME_OVER",
});

export const GAME_CONFIG = Object.freeze({
  title: "Clockwork Cadence",
  canvas: Object.freeze({
    width: 1000,
    height: 600,
  }),
  colors: Object.freeze({
    background: "#111612",
    vignette: "#070a08",
    ambientGlow: "rgba(91, 77, 48, 0.17)",
    brass: "#9b8050",
    brassHighlight: "#c5a96f",
    copper: "#704b31",
    copperHighlight: "#aa7950",
    steel: "#53544b",
    housingShadow: "#171b17",
    mutedText: "#aaa080",
    primaryText: "#e8d8ae",
  }),
  environment: Object.freeze({
    centerX: 500,
    centerY: 300,
    outerRadius: 278,
    housingInnerRadius: 245,
    innerRimRadius: 220,
    innerPlateRadius: 205,
    clearPlayfieldRadius: 180,
    stateLabelY: 38,
  }),
  decoration: Object.freeze({
    engravedMarkRadius: 236,
    engravedMarkCount: 60,
    majorMarkEvery: 5,
    majorMarkLength: 8,
    minorMarkLength: 4,
    gearTeeth: 12,
    gearOrbitRadius: 226,
    screwOrbitRadius: 259,
    gearRadius: 17,
    screwRadius: 4.5,
    connectingRodWidth: 3,
    gearAngles: Object.freeze([
      -Math.PI * 0.75,
      -Math.PI * 0.25,
      Math.PI * 0.25,
      Math.PI * 0.75,
    ]),
  }),
  animation: Object.freeze({
    gearAngularSpeeds: Object.freeze([0.11, -0.14, 0.09, -0.12]),
  }),
  timing: Object.freeze({
    targetFrameRate,
    fixedStepMs: 1000 / targetFrameRate,
    maxFrameDeltaMs: 100,
    maxUpdateSteps: 5,
  }),
  initialState: GAME_STATES.MENU,
});
