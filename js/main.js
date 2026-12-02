import { GAME_CONFIG } from "./config.js";
import { Input } from "./input.js";
import { Renderer } from "./renderer.js";

const canvas = document.querySelector("#game-canvas");

if (!(canvas instanceof HTMLCanvasElement)) {
  throw new Error("The game canvas element could not be found.");
}

const renderer = new Renderer(canvas);
const input = new Input(canvas);
input.initialize();
renderer.render(GAME_CONFIG.initialState);
