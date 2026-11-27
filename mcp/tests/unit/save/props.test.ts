import type { SaveObject } from '@etothepii/satisfactory-file-parser';
import { describe, expect, it } from 'vitest';
import { bool } from '../../../src/save/props.js';

describe('reading saved properties', () => {
  it('reads an on/off property from its tag flags, where the parser leaves its value false', () => {
    const object = {
      properties: {
        fromFlags: { type: 'BoolProperty', flags: 16, value: false },
        off: { type: 'BoolProperty', flags: 0, value: false },
        olderTag: { type: 'BoolProperty', value: true },
      },
    } as unknown as SaveObject;
    expect([
      bool(object, 'fromFlags'),
      bool(object, 'off'),
      bool(object, 'olderTag'),
      bool(object, 'absent'),
    ]).toEqual([true, false, true, false]);
  });
});
