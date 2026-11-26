import { describe, expect, it } from 'vitest';
import { beltBetween, facingOf, maxBeltLength, type BeltShape } from '../../../src/build/belts.js';

// Every straight belt in the user's grass_1.11 save has two points, unit outer tangents and
// inner tangents of half its length, at most 6 m.
const at = (x: number, y: number, z = 100): { x: number; y: number; z: number } => ({ x, y, z });
const shape = (result: BeltShape | string): BeltShape => {
  if (typeof result === 'string') throw new Error(result);
  return result;
};

describe('belts', () => {
  it('face the way a yaw points, +X turning toward +Y', () => {
    expect(facingOf(0)).toEqual({ x: 1, y: 0, z: 0 });
    expect(facingOf(90)).toEqual({ x: 0, y: 1, z: 0 });
    expect(facingOf(-90)).toEqual({ x: 0, y: -1, z: 0 });
  });

  it('run straight from an output to an input dead ahead, with the tangents the game writes', () => {
    const belt = shape(
      beltBetween(
        { position: at(0, 800), facing: facingOf(90) },
        { position: at(0, 1200), facing: facingOf(-90) },
      ),
    );
    expect(belt.straight).toBe(true);
    expect(belt.length).toBe(400);
    expect(belt.position).toEqual(at(0, 800));
    expect(belt.points).toEqual([
      {
        location: { x: 0, y: 0, z: 0 },
        arriveTangent: { x: 0, y: 1, z: 0 },
        leaveTangent: { x: 0, y: 200, z: 0 },
      },
      {
        location: { x: 0, y: 400, z: 0 },
        arriveTangent: { x: 0, y: 200, z: 0 },
        leaveTangent: { x: 0, y: 1, z: 0 },
      },
    ]);
  });

  it('cap the inner tangents at 6 m on a long straight belt', () => {
    const belt = shape(
      beltBetween(
        { position: at(0, 0), facing: facingOf(0) },
        { position: at(2000, 0), facing: facingOf(180) },
      ),
    );
    expect(belt.points[0]?.leaveTangent.x).toBeCloseTo(600, 9);
    expect(belt.points[1]?.arriveTangent.x).toBeCloseTo(600, 9);
  });

  it('curve to meet an input off to one side, following both ports', () => {
    const belt = shape(
      beltBetween(
        { position: at(0, 0), facing: facingOf(0) },
        { position: at(1000, 400), facing: facingOf(180) },
      ),
    );
    expect(belt.straight).toBe(false);
    expect(belt.length).toBeGreaterThan(Math.hypot(1000, 400));
    expect(belt.points[0]?.arriveTangent).toEqual({ x: 1, y: 0, z: 0 });
    expect(belt.points[1]?.leaveTangent).toEqual({ x: 1, y: -0, z: -0 });
  });

  it('refuse an input behind the output, an input facing away, and a belt longer than 56 m', () => {
    expect(
      beltBetween(
        { position: at(0, 0), facing: facingOf(0) },
        { position: at(-500, 0), facing: facingOf(0) },
      ),
    ).toBe('the input is behind the output port');
    expect(
      beltBetween(
        { position: at(0, 0), facing: facingOf(0) },
        { position: at(500, 100), facing: facingOf(0) },
      ),
    ).toBe('the input port faces away from the output');
    expect(
      beltBetween(
        { position: at(0, 0), facing: facingOf(0) },
        { position: at(maxBeltLength + 100, 0), facing: facingOf(180) },
      ),
    ).toBe('the belt would be 57.0 m long; the game lays belts up to 56 m');
  });
});
