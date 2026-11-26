import { describe, expect, it } from 'vitest';
import {
  boxAt,
  footprint,
  isQuarterTurn,
  overlaps,
  placeBox,
  placePoint,
  rotate,
  solidBoxes,
  turn,
  yawRotation,
  type QuarterTurn,
} from '../../../src/build/geometry.js';
import { sampleWorld } from '../helpers/world.js';

const v = (x: number, y: number, z: number): { x: number; y: number; z: number } => ({ x, y, z });
const close = (a: { x: number; y: number; z: number }, b: { x: number; y: number; z: number }): void => {
  expect(a.x).toBeCloseTo(b.x, 6);
  expect(a.y).toBeCloseTo(b.y, 6);
  expect(a.z).toBeCloseTo(b.z, 6);
};

describe('quarter turns', () => {
  it('turn +X toward +Y, as the game turns yaw', () => {
    expect(turn(v(1, 0, 5), 90)).toEqual(v(-0, 1, 5));
    expect(turn(v(1, 2, 0), 180)).toEqual(v(-1, -2, 0));
    expect(turn(v(1, 2, 0), 270)).toEqual(v(2, -1, 0));
  });

  it('match the rotation the game stores for each quarter turn', () => {
    for (const yaw of [0, 90, 180, 270] as QuarterTurn[]) {
      close(rotate(yawRotation(yaw), v(3, -7, 2)), turn(v(3, -7, 2), yaw));
    }
  });

  it('are the only rotations the builder places at', () => {
    expect([0, 90, 180, 270].every(isQuarterTurn)).toBe(true);
    expect([45, -90, 360, 91].some(isQuarterTurn)).toBe(false);
  });
});

describe('ports and boxes in world space', () => {
  const smelter = sampleWorld().buildable('Build_SmelterMk1_C');
  if (smelter === undefined) throw new Error('sample lacks the smelter');

  it("place a smelter's input port with the smelter's turn", () => {
    const input = smelter.components.find((c) => c.name === 'Input0')?.position;
    if (input === undefined || input === null) throw new Error('no input');
    expect(placePoint(v(1000, 0, 0), 90, input)).toEqual(v(1300, 0, 100));
  });

  it("turn a smelter's box with it", () => {
    const box = solidBoxes(smelter)[0];
    if (box === undefined) throw new Error('no box');
    expect(placeBox(v(0, 0, 0), 90, box)).toEqual({ min: v(-500, -250, 0), max: v(500, 250, 450) });
  });

  it("enclose a box on a building at the game's own stored rotation", () => {
    // A rotation the game wrote for a half turn, with its float noise.
    const halfTurn = { x: 0, y: 0, z: 1, w: 6.123234262925839e-17 };
    const box = boxAt(v(100, 100, 0), halfTurn, { min: v(-250, -500, 0), max: v(250, 500, 450) });
    close(box.min, v(-150, -400, 0));
    close(box.max, v(350, 600, 450));
  });

  it('count only solid boxes for overlap and footprint, or soft ones for pieces with nothing else', () => {
    expect(solidBoxes(smelter)).toHaveLength(2);
    expect(footprint(smelter)).toEqual({ min: v(-250, -500, 0), max: v(250, 500, 850) });
    const foundation = sampleWorld().buildable('Build_Foundation_8x4_01_C');
    if (foundation === undefined) throw new Error('sample lacks the foundation');
    expect(footprint(foundation)).toEqual({ min: v(-400, -400, -200), max: v(400, 400, 200) });
    const belt = sampleWorld().buildable('Build_ConveyorBeltMk1_C');
    if (belt === undefined) throw new Error('sample lacks the belt');
    expect(footprint(belt)).toBeUndefined();
  });
});

describe('overlap', () => {
  const a = { min: v(0, 0, 0), max: v(500, 1000, 450) };

  it('is found when boxes share space', () => {
    expect(overlaps(a, { min: v(490, 0, 0), max: v(990, 1000, 450) })).toBe(true);
  });

  it('is not found for neighbours that touch or stand apart', () => {
    expect(overlaps(a, { min: v(500, 0, 0), max: v(1000, 1000, 450) })).toBe(false);
    expect(overlaps(a, { min: v(0, 0, 450), max: v(500, 1000, 900) })).toBe(false);
    expect(overlaps(a, { min: v(600, 0, 0), max: v(1100, 1000, 450) })).toBe(false);
  });
});
