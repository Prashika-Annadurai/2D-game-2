import { Gear } from "./gear.js";

export class GearManager {
  #gears = new Map();
  #nextId = 1;

  add(options) {
    const id = options.id ?? this.#nextId;
    if (options.id == null) {
      this.#nextId += 1;
    }
    const gear = new Gear({ ...options, id });
    this.#gears.set(id, gear);
    return gear;
  }

  remove(id) {
    return this.#gears.delete(id);
  }

  get(id) {
    return this.#gears.get(id);
  }

  has(id) {
    return this.#gears.has(id);
  }

  clear() {
    this.#gears.clear();
  }

  update(deltaSeconds) {
    for (const gear of this.#gears.values()) {
      gear.update(deltaSeconds);
    }
  }

  render(context) {
    for (const gear of this.#gears.values()) {
      gear.render(context);
    }
  }
}