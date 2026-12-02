import { GAME_CONFIG, GAME_STATES } from "./config.js";
import { GameManager } from "./game.js";
import { GearManager } from "./gear-manager.js";
import { Input } from "./input.js";
import { Pendulum } from "./pendulum.js";
import { Renderer } from "./renderer.js";

const canvas = document.querySelector("#game-canvas");

if (!(canvas instanceof HTMLCanvasElement)) {
  throw new Error("The game canvas element could not be found.");
}

const gearManager = new GearManager();
for (const gearConfig of GAME_CONFIG.gears) {
  gearManager.add(gearConfig);
}
const pendulum = new Pendulum();

const renderer = new Renderer(canvas, { gearManager, pendulum });
const input = new Input(canvas);
const game = new GameManager();
input.initialize();

let animationFrameId = null;
let lastFrameTimestamp = null;
let accumulatorMs = 0;
let running = false;

function handleStateInput() {
  if (input.consumeKeyPress("Enter")) {
    if (game.state === GAME_STATES.MENU || game.state === GAME_STATES.PAUSED) {
      game.transitionTo(GAME_STATES.PLAYING);
    }
  }

  if (input.consumeKeyPress("Escape")) {
    if (game.state === GAME_STATES.PLAYING) {
      game.transitionTo(GAME_STATES.PAUSED);
    } else if (game.state === GAME_STATES.PAUSED) {
      game.transitionTo(GAME_STATES.PLAYING);
    }
  }
}

function update(deltaSeconds) {
  game.update(deltaSeconds);
  if (game.state === GAME_STATES.PLAYING) {
    gearManager.update(deltaSeconds);
    pendulum.update(deltaSeconds);
  }
  renderer.update(deltaSeconds, game.state);
}

function render() {
  renderer.render(game.state);
}

function frame(timestamp) {
  if (!running) {
    return;
  }

  handleStateInput();

  if (lastFrameTimestamp === null) {
    lastFrameTimestamp = timestamp;
  }

  const elapsedMs = Math.min(
    Math.max(timestamp - lastFrameTimestamp, 0),
    GAME_CONFIG.timing.maxFrameDeltaMs,
  );
  lastFrameTimestamp = timestamp;
  accumulatorMs += elapsedMs;

  let updateSteps = 0;
  while (
    accumulatorMs >= GAME_CONFIG.timing.fixedStepMs &&
    updateSteps < GAME_CONFIG.timing.maxUpdateSteps
  ) {
    update(GAME_CONFIG.timing.fixedStepMs / 1000);
    accumulatorMs -= GAME_CONFIG.timing.fixedStepMs;
    updateSteps += 1;
  }

  if (
    updateSteps === GAME_CONFIG.timing.maxUpdateSteps &&
    accumulatorMs >= GAME_CONFIG.timing.fixedStepMs
  ) {
    accumulatorMs %= GAME_CONFIG.timing.fixedStepMs;
  }

  render();
  animationFrameId = window.requestAnimationFrame(frame);
}

function start() {
  if (running) {
    return;
  }

  running = true;
  lastFrameTimestamp = null;
  animationFrameId = window.requestAnimationFrame(frame);
}

function stop() {
  if (!running) {
    return;
  }

  running = false;
  if (animationFrameId !== null) {
    window.cancelAnimationFrame(animationFrameId);
  }
  animationFrameId = null;
  input.dispose();
}

window.addEventListener("pagehide", stop, { once: true });
start();
