import { describe, expect, it } from 'vitest';
import { copyFileName, copySaveName, isCopyFileName, nextCopyNumber } from '../../../src/save/copies.js';

describe('copy names', () => {
  it('name a copy on disk and in the load menu after its session', () => {
    expect(copyFileName('space elevator next day air', 3)).toBe('space elevator next day air_ai_3.sav');
    expect(copySaveName('space elevator next day air', 3)).toBe('space elevator next day air AI 3');
  });

  it("tell copies from the game's own saves", () => {
    expect(isCopyFileName('bot_test_ai_12.sav')).toBe(true);
    expect(isCopyFileName('bot_test_autosave_1.sav')).toBe(false);
    expect(isCopyFileName('bot_test_251126-210940.sav')).toBe(false);
  });

  it('number a new copy after every number in use by file name or save name, in that session only', () => {
    expect(nextCopyNumber('bot_test', ['bot_test_autosave_0.sav'], ['bot_test_autosave_0'])).toBe(1);
    expect(nextCopyNumber('bot_test', ['bot_test_ai_2.sav', 'other_ai_9.sav'], ['bot_test AI 1'])).toBe(3);
    expect(nextCopyNumber('bot_test', ['BOT_TEST_AI_4.SAV'], ['bot_test AI 7', 'other AI 20'])).toBe(8);
  });

  it('treat a session name with pattern characters as plain text', () => {
    expect(nextCopyNumber('a.b (1)', ['a.b (1)_ai_2.sav', 'axb (1)_ai_5.sav'], [])).toBe(3);
  });
});
