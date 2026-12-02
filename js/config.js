export const GAME_CONFIG = Object.freeze({
  title: "Clockwork Cadence",
  canvas: Object.freeze({
    width: 1000,
    height: 600,
  }),
  colors: Object.freeze({
    background: "#111612",
    vignette: "#070a08",
    brass: "#9b8050",
    brassHighlight: "#c5a96f",
    mutedText: "#aaa080",
    primaryText: "#e8d8ae",
  }),
  timing: Object.freeze({
    targetFrameRate: 60,
    fixedStepMs: 1000 / 60,
    maxFrameDeltaMs: 100,
    maxUpdateSteps: 5,
  }),
  initialState: "MENU",
});
