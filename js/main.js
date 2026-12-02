import { CadenceManager } from "./cadence-platform.js";
import { Escapement } from "./escapement.js";
import { GAME_CONFIG, GAME_STATES } from "./config.js";
import { GameManager } from "./game.js";
import { GearManager } from "./gear-manager.js";
import { Input } from "./input.js";
import { CAMPAIGN_LEVELS } from "./levels.js";
import { LevelManager } from "./level-manager.js";
import { MainspringManager } from "./mainspring.js";
import { Pendulum } from "./pendulum.js";
import { Renderer } from "./renderer.js";
import { TutorialManager } from "./tutorial.js";

const canvas = document.querySelector("#game-canvas");

if (!(canvas instanceof HTMLCanvasElement)) {
  throw new Error("The game canvas element could not be found.");
}

const gearManager = new GearManager();
for (const gearConfig of GAME_CONFIG.gears) {
  gearManager.add(gearConfig);
}
for (const [gearAId, gearBId] of GAME_CONFIG.gearCouplings.links) {
  gearManager.connect(gearAId, gearBId);
}
const pendulum = new Pendulum();
const escapement = new Escapement();
const cadenceManager = new CadenceManager();
const mainspringManager = new MainspringManager();
const levelManager = new LevelManager(CAMPAIGN_LEVELS);
const tutorialManager = new TutorialManager();

const renderer = new Renderer(canvas, {
  gearManager,
  pendulum,
  escapement,
  cadenceManager,
  mainspringManager,
  levelManager,
  tutorialManager,
});
const input = new Input(canvas);
const game = new GameManager();
input.initialize();

let animationFrameId = null;
let lastFrameTimestamp = null;
let accumulatorMs = 0;
let running = false;

function loadLevel(levelConfig) {
  if (!levelConfig) {
    return;
  }

  pendulum.configure(levelConfig.pendulum ?? {});
  gearManager.reset();
  escapement.reset(pendulum);

  cadenceManager.clear();
  const basePlatform = GAME_CONFIG.platforms[0] ?? {};
  for (const platformConfig of levelConfig.platforms ?? []) {
    cadenceManager.add({
      ...basePlatform,
      ...platformConfig,
    });
  }

  mainspringManager.clear();
  const baseSpring = GAME_CONFIG.mainsprings[0] ?? {};
  mainspringManager.add({
    ...baseSpring,
    ...(levelConfig.mainspring ?? {}),
  });
}

function resetMechanism() {
  loadLevel(levelManager.getCurrentLevel());
}

loadLevel(levelManager.getCurrentLevel());

function handleStateInput() {
  if (game.state === GAME_STATES.MENU && tutorialManager.isOpen) {
    if (input.consumeKeyPress("ArrowRight") || input.consumeKeyPress("KeyD")) {
      tutorialManager.nextPage();
    }
    if (input.consumeKeyPress("ArrowLeft") || input.consumeKeyPress("KeyA")) {
      tutorialManager.previousPage();
    }
    if (input.consumeKeyPress("Escape") || input.consumeKeyPress("KeyM")) {
      tutorialManager.close();
    }
    input.consumeKeyPress("Enter");
    for (let id = 1; id <= levelManager.totalLevels; id += 1) {
      input.consumeKeyPress(`Digit${id}`);
    }
    return;
  }

  if (game.state === GAME_STATES.MENU) {
    if (input.consumeKeyPress("KeyH")) {
      tutorialManager.open(0);
      return;
    }
    for (let id = 1; id <= levelManager.totalLevels; id += 1) {
      if (input.consumeKeyPress(`Digit${id}`) && levelManager.isUnlocked(id)) {
        levelManager.selectLevel(id);
        resetMechanism();
        game.transitionTo(GAME_STATES.PLAYING);
        return;
      }
    }
  }

  if (input.consumeKeyPress("Enter")) {
    if (game.state === GAME_STATES.MENU) {
      resetMechanism();
      game.transitionTo(GAME_STATES.PLAYING);
    } else if (game.state === GAME_STATES.PAUSED) {
      game.transitionTo(GAME_STATES.PLAYING);
    } else if (game.state === GAME_STATES.LEVEL_COMPLETE) {
      const nextLevel = levelManager.advanceToNextLevel();
      if (nextLevel) {
        game.transitionTo(GAME_STATES.MENU);
        loadLevel(nextLevel);
        game.transitionTo(GAME_STATES.PLAYING);
      } else {
        game.transitionTo(GAME_STATES.MENU);
      }
    } else if (game.state === GAME_STATES.GAME_OVER) {
      game.transitionTo(GAME_STATES.MENU);
    }
  }

  if (input.consumeKeyPress("KeyM")) {
    if (
      game.state === GAME_STATES.PLAYING ||
      game.state === GAME_STATES.PAUSED ||
      game.state === GAME_STATES.LEVEL_COMPLETE ||
      game.state === GAME_STATES.GAME_OVER
    ) {
      pendulum.endDrag();
      pendulum.setHovered(false);
      pendulum.deselect();
      game.transitionTo(GAME_STATES.MENU);
    }
  }

  if (input.consumeKeyPress("Escape")) {
    if (game.state === GAME_STATES.PLAYING) {
      pendulum.endDrag();
      pendulum.setHovered(false);
      game.transitionTo(GAME_STATES.PAUSED);
    } else if (game.state === GAME_STATES.PAUSED) {
      game.transitionTo(GAME_STATES.PLAYING);
    }
  }

  if (input.consumeKeyPress("KeyR") && game.state === GAME_STATES.PLAYING) {
    resetMechanism();
  }
}

function handlePointerInput() {
  const justPressed = input.consumeButtonPress(0);
  const justReleased = input.consumeButtonRelease(0);
  const pressed = input.isButtonPressed(0);

  if (game.state === GAME_STATES.MENU) {
    if (pendulum.dragging) {
      pendulum.endDrag();
    }
    pendulum.setHovered(false);
    pendulum.deselect();

    if (tutorialManager.isOpen) {
      const hoveredControl = input.pointer.inside
        ? renderer.hitTestTutorialControl(input.pointer.x, input.pointer.y)
        : null;
      const controlEnabled =
        hoveredControl === "close" ||
        hoveredControl === "back" ||
        (hoveredControl === "prev" && tutorialManager.canGoPrevious) ||
        (hoveredControl === "next" && tutorialManager.canGoNext);
      canvas.style.cursor = controlEnabled ? "pointer" : "default";

      if (justPressed && controlEnabled) {
        if (hoveredControl === "prev") {
          tutorialManager.previousPage();
        } else if (hoveredControl === "next") {
          tutorialManager.nextPage();
        } else if (hoveredControl === "close" || hoveredControl === "back") {
          tutorialManager.close();
        }
      }
      return;
    }

    const hoveringHowToPlay =
      input.pointer.inside &&
      renderer.hitTestHowToPlayButton(input.pointer.x, input.pointer.y);
    if (hoveringHowToPlay) {
      canvas.style.cursor = "pointer";
      if (justPressed) {
        tutorialManager.open(0);
      }
      return;
    }

    const hoveredLevel = input.pointer.inside
      ? renderer.hitTestLevelCard(input.pointer.x, input.pointer.y)
      : null;
    const canEnterHovered = Boolean(
      hoveredLevel && levelManager.isUnlocked(hoveredLevel.id),
    );
    canvas.style.cursor = canEnterHovered ? "pointer" : "default";

    if (justPressed && canEnterHovered) {
      levelManager.selectLevel(hoveredLevel.id);
      resetMechanism();
      game.transitionTo(GAME_STATES.PLAYING);
    }
    return;
  }

  if (game.state !== GAME_STATES.PLAYING) {
    if (pendulum.dragging) {
      pendulum.endDrag();
    }
    pendulum.setHovered(false);
    pendulum.deselect();
    canvas.style.cursor = "default";
    return;
  }

  const hoveringWeight =
    input.pointer.inside && pendulum.hitTestWeight(input.pointer.x, input.pointer.y);
  pendulum.setHovered(hoveringWeight);

  if (justPressed) {
    if (pendulum.hitTestWeight(input.pointer.x, input.pointer.y)) {
      pendulum.beginDrag(input.pointer.x, input.pointer.y);
    } else {
      pendulum.deselect();
    }
  }

  if (pendulum.dragging) {
    if (pressed) {
      pendulum.dragTo(input.pointer.x, input.pointer.y);
    } else {
      pendulum.endDrag();
    }
  }

  if (justReleased && pendulum.dragging) {
    pendulum.endDrag();
  }

  if (pendulum.dragging) {
    canvas.style.cursor = "grabbing";
  } else if (hoveringWeight) {
    canvas.style.cursor = "grab";
  } else {
    canvas.style.cursor = "default";
  }
}

function update(deltaSeconds) {
  game.update(deltaSeconds);
  if (game.state === GAME_STATES.PLAYING) {
    gearManager.update(deltaSeconds);
    pendulum.update(deltaSeconds);
    escapement.update(deltaSeconds, pendulum);
    mainspringManager.update(deltaSeconds, escapement.cadenceBpm);

    const outputMultiplier = mainspringManager.outputMultiplier;
    const isSlipping = mainspringManager.isSlipping;

    gearManager.propagateFromSource(
      escapement.wheel,
      escapement.lastWheelDelta * outputMultiplier,
      deltaSeconds,
      GAME_CONFIG.gearCouplings.escapementTargets,
    );
    cadenceManager.update(
      deltaSeconds,
      escapement.cadenceBpm * outputMultiplier,
      gearManager,
      isSlipping,
    );
    if (!isSlipping && cadenceManager.allSynchronized) {
      pendulum.endDrag();
      pendulum.setHovered(false);
      levelManager.completeCurrentLevel();
      game.transitionTo(GAME_STATES.LEVEL_COMPLETE);
    }
  }
  renderer.update(deltaSeconds, game.state);
}

function render() {
  renderer.render(game.state, game.activePlayTimeSeconds);
}

function frame(timestamp) {
  if (!running) {
    return;
  }

  handleStateInput();
  handlePointerInput();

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
