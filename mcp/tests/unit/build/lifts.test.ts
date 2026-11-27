import { describe, expect, it } from 'vitest';
import type { PortAt } from '../../../src/build/belts.js';
import { liftBetween } from '../../../src/build/lifts.js';

const east = { x: 1, y: 0, z: 0 };
const west = { x: -1, y: 0, z: 0 };
const output: PortAt = { position: { x: 0, y: 0, z: 100 }, facing: east };
const input = (x: number, y: number, z: number, facing = west): PortAt => ({ position: { x, y, z }, facing });

describe('lifts between ports at different heights', () => {
  it('stand 4 m out along the output, facing back at it, with straight belts in and on', () => {
    const route = liftBetween(output, input(1200, 0, 600));
    if (typeof route === 'string') throw new Error(route);
    expect(route.lift).toEqual({ position: { x: 400, y: 0, z: 100 }, yaw: 180, height: 500, topYaw: 180 });
    expect([route.into.straight, Math.round(route.into.length)]).toEqual([true, 200]);
    expect(route.out.position).toEqual({ x: 400, y: 0, z: 600 });
    expect([route.out.straight, Math.round(route.out.length)]).toEqual([true, 800]);
  });

  it('go down as well as up', () => {
    const route = liftBetween(output, input(1200, 0, -300));
    expect(typeof route === 'string' ? route : route.lift.height).toBe(-400);
  });

  it('are whole metres tall, at least 2 m', () => {
    const height = (z: number): unknown => {
      const route = liftBetween(output, input(1200, 0, 100 + z));
      return typeof route === 'string' ? route : route.lift.height;
    };
    expect([height(210), height(260), height(1440)]).toEqual([200, 300, 1400]);
  });

  it('turn their output toward an input off to the side', () => {
    const route = liftBetween(output, input(400, 1000, 600, { x: 0, y: -1, z: 0 }));
    if (typeof route === 'string') throw new Error(route);
    expect(route.lift.topYaw).toBe(270);
    expect([route.out.straight, Math.round(route.out.length)]).toEqual([true, 1000]);
  });

  it('refuse a lift taller than 48 m, or from a port not facing a quarter turn', () => {
    expect(liftBetween(output, input(1200, 0, 5200))).toBe(
      'the lift would be 51 m tall; lifts go up to 48 m',
    );
    const skew = { position: output.position, facing: { x: Math.SQRT1_2, y: Math.SQRT1_2, z: 0 } };
    expect(liftBetween(skew, input(1200, 1200, 600))).toBe(
      'a lift is placed only from an output port facing a quarter turn',
    );
  });
});
