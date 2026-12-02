export class Input {
  constructor(canvas) {
    this.canvas = canvas;
    this.pointer = { x: 0, y: 0, inside: false };
    this.pressedButtons = new Set();
    this.justPressedButtons = new Set();
    this.justReleasedButtons = new Set();
    this.pressedKeys = new Set();
    this.justPressedKeys = new Set();
    this.lastClick = null;
    this.initialized = false;

    this.handlePointerMove = this.handlePointerMove.bind(this);
    this.handlePointerEnter = this.handlePointerEnter.bind(this);
    this.handlePointerLeave = this.handlePointerLeave.bind(this);
    this.handlePointerDown = this.handlePointerDown.bind(this);
    this.handlePointerUp = this.handlePointerUp.bind(this);
    this.handleClick = this.handleClick.bind(this);
    this.handleKeyDown = this.handleKeyDown.bind(this);
    this.handleKeyUp = this.handleKeyUp.bind(this);
    this.handleWindowBlur = this.handleWindowBlur.bind(this);
  }

  initialize() {
    if (this.initialized) {
      return;
    }

    this.canvas.addEventListener("pointermove", this.handlePointerMove);
    this.canvas.addEventListener("pointerenter", this.handlePointerEnter);
    this.canvas.addEventListener("pointerleave", this.handlePointerLeave);
    this.canvas.addEventListener("pointerdown", this.handlePointerDown);
    this.canvas.addEventListener("click", this.handleClick);
    window.addEventListener("pointerup", this.handlePointerUp);
    window.addEventListener("keydown", this.handleKeyDown);
    window.addEventListener("keyup", this.handleKeyUp);
    window.addEventListener("blur", this.handleWindowBlur);
    this.initialized = true;
  }

  dispose() {
    if (!this.initialized) {
      return;
    }

    this.canvas.removeEventListener("pointermove", this.handlePointerMove);
    this.canvas.removeEventListener("pointerenter", this.handlePointerEnter);
    this.canvas.removeEventListener("pointerleave", this.handlePointerLeave);
    this.canvas.removeEventListener("pointerdown", this.handlePointerDown);
    this.canvas.removeEventListener("click", this.handleClick);
    window.removeEventListener("pointerup", this.handlePointerUp);
    window.removeEventListener("keydown", this.handleKeyDown);
    window.removeEventListener("keyup", this.handleKeyUp);
    window.removeEventListener("blur", this.handleWindowBlur);
    this.pressedButtons.clear();
    this.justPressedButtons.clear();
    this.justReleasedButtons.clear();
    this.pressedKeys.clear();
    this.justPressedKeys.clear();
    this.initialized = false;
  }

  consumeKeyPress(code) {
    return this.justPressedKeys.delete(code);
  }

  isButtonPressed(button) {
    return this.pressedButtons.has(button);
  }

  consumeButtonPress(button) {
    return this.justPressedButtons.delete(button);
  }

  consumeButtonRelease(button) {
    return this.justReleasedButtons.delete(button);
  }

  updatePointerPosition(event) {
    const bounds = this.canvas.getBoundingClientRect();
    if (bounds.width === 0 || bounds.height === 0) {
      return;
    }

    this.pointer.x = ((event.clientX - bounds.left) / bounds.width) * this.canvas.width;
    this.pointer.y = ((event.clientY - bounds.top) / bounds.height) * this.canvas.height;
  }

  handlePointerMove(event) {
    this.updatePointerPosition(event);
  }

  handlePointerEnter(event) {
    this.pointer.inside = true;
    this.updatePointerPosition(event);
  }

  handlePointerLeave() {
    this.pointer.inside = false;
  }

  handlePointerDown(event) {
    this.updatePointerPosition(event);
    if (!this.pressedButtons.has(event.button)) {
      this.justPressedButtons.add(event.button);
    }
    this.pressedButtons.add(event.button);
  }

  handlePointerUp(event) {
    this.updatePointerPosition(event);
    if (this.pressedButtons.delete(event.button)) {
      this.justReleasedButtons.add(event.button);
    }
  }

  handleClick(event) {
    this.updatePointerPosition(event);
    this.lastClick = { x: this.pointer.x, y: this.pointer.y };
  }

  handleKeyDown(event) {
    if (!this.pressedKeys.has(event.code)) {
      this.justPressedKeys.add(event.code);
    }
    this.pressedKeys.add(event.code);
  }

  handleKeyUp(event) {
    this.pressedKeys.delete(event.code);
  }

  handleWindowBlur() {
    this.pressedButtons.clear();
    this.justPressedButtons.clear();
    this.justReleasedButtons.clear();
    this.pressedKeys.clear();
    this.justPressedKeys.clear();
  }
}
