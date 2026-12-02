import { GAME_CONFIG, GAME_STATES } from "./config.js";

const ALLOWED_TRANSITIONS = Object.freeze({
  [GAME_STATES.MENU]: Object.freeze([GAME_STATES.PLAYING]),
  [GAME_STATES.PLAYING]: Object.freeze([
    GAME_STATES.PAUSED,
    GAME_STATES.LEVEL_COMPLETE,
    GAME_STATES.GAME_OVER,
    GAME_STATES.MENU,
  ]),
  [GAME_STATES.PAUSED]: Object.freeze([
    GAME_STATES.PLAYING,
    GAME_STATES.MENU,
  ]),
  [GAME_STATES.LEVEL_COMPLETE]: Object.freeze([GAME_STATES.MENU]),
  [GAME_STATES.GAME_OVER]: Object.freeze([GAME_STATES.MENU]),
});

export class GameManager {
  #state = GAME_CONFIG.initialState;
  #activePlayTimeSeconds = 0;

  get state() {
    return this.#state;
  }

  get activePlayTimeSeconds() {
    return this.#activePlayTimeSeconds;
  }

  transitionTo(nextState) {
    if (!ALLOWED_TRANSITIONS[this.#state].includes(nextState)) {
      return false;
    }

    if (nextState === GAME_STATES.MENU) {
      this.#activePlayTimeSeconds = 0;
    } else if (
      this.#state === GAME_STATES.MENU &&
      nextState === GAME_STATES.PLAYING
    ) {
      this.#activePlayTimeSeconds = 0;
    }

    this.#state = nextState;
    return true;
  }

  update(deltaSeconds) {
    if (!Number.isFinite(deltaSeconds) || deltaSeconds < 0) {
      throw new RangeError("Game updates require a finite, non-negative delta.");
    }

    if (this.#state === GAME_STATES.PLAYING) {
      this.#activePlayTimeSeconds += deltaSeconds;
    }
  }
}
