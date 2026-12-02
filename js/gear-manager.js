import { Gear } from "./gear.js";

export class GearManager {
  #gears = new Map();
  #connections = new Map();
  #nextId = 1;

  add(options) {
    const id = options.id ?? this.#nextId;
    if (options.id == null) {
      this.#nextId += 1;
    }
    const gear = new Gear({ ...options, id });
    this.#gears.set(id, gear);
    if (!this.#connections.has(id)) {
      this.#connections.set(id, new Set());
    }
    return gear;
  }

  remove(id) {
    this.#connections.delete(id);
    for (const neighbors of this.#connections.values()) {
      neighbors.delete(id);
    }
    return this.#gears.delete(id);
  }

  get(id) {
    return this.#gears.get(id);
  }

  has(id) {
    return this.#gears.has(id);
  }

  connect(gearAId, gearBId) {
    if (gearAId === gearBId || !this.#gears.has(gearAId) || !this.#gears.has(gearBId)) {
      return false;
    }
    this.#connections.get(gearAId).add(gearBId);
    this.#connections.get(gearBId).add(gearAId);
    return true;
  }

  disconnect(gearAId, gearBId) {
    this.#connections.get(gearAId)?.delete(gearBId);
    this.#connections.get(gearBId)?.delete(gearAId);
  }

  getConnections(id) {
    return Array.from(this.#connections.get(id) ?? []);
  }

  getCouplingRatio(sourceGear, targetGear) {
    if (!sourceGear || !targetGear || !targetGear.teeth) {
      return 0;
    }
    return -(sourceGear.teeth / targetGear.teeth);
  }

  propagateFromSource(source, deltaAngle, deltaSeconds = 0, targetIds = []) {
    if (!source || !Number.isFinite(deltaAngle)) {
      return;
    }

    const visited = new Set();
    const queue = [];

    for (const targetId of targetIds) {
      const targetGear = this.#gears.get(targetId);
      if (!targetGear || !targetGear.active || visited.has(targetId)) {
        continue;
      }
      const ratio = this.getCouplingRatio(source, targetGear);
      const targetDelta = deltaAngle * ratio;
      targetGear.applyCoupledDelta(targetDelta, deltaSeconds);
      visited.add(targetId);
      queue.push({ gear: targetGear, delta: targetDelta });
    }

    this.#propagateQueue(queue, visited, deltaSeconds);
  }

  propagateFrom(driverId, deltaAngle, deltaSeconds = 0) {
    const driver = this.#gears.get(driverId);
    if (!driver || !driver.active || !Number.isFinite(deltaAngle)) {
      return;
    }

    const visited = new Set([driverId]);
    driver.applyCoupledDelta(deltaAngle, deltaSeconds);
    const queue = [{ gear: driver, delta: deltaAngle }];
    this.#propagateQueue(queue, visited, deltaSeconds);
  }

  #propagateQueue(queue, visited, deltaSeconds) {
    let index = 0;
    while (index < queue.length) {
      const { gear: currentGear, delta: currentDelta } = queue[index];
      index += 1;

      const neighbors = this.#connections.get(currentGear.id);
      if (!neighbors) {
        continue;
      }

      for (const neighborId of neighbors) {
        if (visited.has(neighborId)) {
          continue;
        }
        const neighborGear = this.#gears.get(neighborId);
        if (!neighborGear || !neighborGear.active) {
          continue;
        }

        const ratio = this.getCouplingRatio(currentGear, neighborGear);
        const neighborDelta = currentDelta * ratio;
        neighborGear.applyCoupledDelta(neighborDelta, deltaSeconds);
        visited.add(neighborId);
        queue.push({ gear: neighborGear, delta: neighborDelta });
      }
    }
  }

  reset() {
    for (const gear of this.#gears.values()) {
      gear.reset();
    }
  }

  clear() {
    this.#gears.clear();
    this.#connections.clear();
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