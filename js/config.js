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
    mutedText: "#aaa080",
    primaryText: "#e8d8ae",
  }),
  timing: Object.freeze({
    targetFrameRate,
    fixedStepMs: 1000 / targetFrameRate,
    maxFrameDeltaMs: 100,
    maxUpdateSteps: 5,
  }),
  initialState: GAME_STATES.MENU,
});
