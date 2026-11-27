import { describe, expect, it } from 'vitest';
import { couponShop, sinkOptions, sinkStanding } from '../../../src/save/sink.js';
import { fixtureSave, sampleCatalog } from '../helpers/data.js';
import { sampleWorld } from '../helpers/world.js';

// mid.sav's sink: 1,071,930 points, 49 coupons earned, 3 ready to print.
const level = 'Persistent_Level:PersistentLevel.';

describe('the AWESOME Sink as the save stands', () => {
  it('reads points, the coupon level and coupons ready and held', () => {
    const standing = sinkStanding(fixtureSave('mid'), sampleCatalog());
    expect(standing).toMatchObject({ points: 1071930, dnaPoints: 0, pointLevel: 49 });
    expect(standing.coupons.ready).toBe(3);
    expect(standing.coupons.held).toBeGreaterThanOrEqual(0);
  });

  it('ranks what the player holds and the nearest rolled crash-site loot by the points it earns', () => {
    const from = sampleWorld().crashSites.find((c) => c.id === `${level}BP_DropPod1_0`)?.position;
    if (from == null) throw new Error('no site');
    const options = sinkOptions(fixtureSave('mid'), sampleCatalog(), sampleWorld(), { from, limit: 200 });
    expect(options.length).toBeGreaterThan(0);
    expect(options.every((o, i) => i === 0 || (options[i - 1]?.points ?? 0) >= o.points)).toBe(true);
    expect(options.every((o) => o.points === o.pointsEach * o.amount && o.pointsEach > 0)).toBe(true);
    const loot = options.filter((o) => o.from !== 'held');
    expect(loot.map((o) => (o.from as { crashSite: string }).crashSite)).toContain(`${level}BP_DropPod1_0`);
  });

  it('lists the coupon shop cheapest first with prices, marking what the save has bought', () => {
    const shop = couponShop(fixtureSave('mid'), sampleCatalog());
    expect(shop.length).toBe(27);
    expect(shop.every((s, i) => i === 0 || (shop[i - 1]?.coupons ?? 0) <= s.coupons)).toBe(true);
    expect(shop.some((s) => s.bought)).toBe(true);
    expect(couponShop(fixtureSave('new-run'), sampleCatalog()).some((s) => s.bought)).toBe(false);
  });
});
