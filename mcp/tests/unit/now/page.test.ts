import { describe, expect, it } from 'vitest';
import type { NowBrief } from '../../../src/now/brief.js';
import { escapeHtml, renderPage } from '../../../src/now/page.js';

const brief = (over: Partial<NowBrief> = {}): NowBrief => ({
  save: { name: 'fxmas_autosave_2', session: 'fxmas', time: new Date('2026-12-11T20:00:00Z') },
  phase: 0,
  tiersOpen: 2,
  doNow: {
    step: 'Base Building',
    kind: 'milestone',
    tier: 1,
    unlocks: ['Foundation (4 m)'],
    tasks: [
      {
        item: 'Concrete',
        needed: 200,
        held: 47,
        done: false,
        action: 'make 153 in a Constructor (Concrete)',
        inputs: [{ item: 'Limestone', amount: 459, held: 100 }],
      },
      { item: 'Iron Rod', needed: 100, held: 100, done: true, action: 'have all 100', inputs: [] },
    ],
  },
  comingUp: [{ step: 'Logistics', kind: 'milestone', tier: 1 }],
  delivery: { phase: 1, items: [{ item: 'Smart Plating', delivered: 10, required: 50 }] },
  blocked: [],
  stock: [{ item: 'Leaves', total: 466 }],
  ...over,
});

describe('the page', () => {
  it('shows the step, each task with what it needs, the next steps, the delivery and the stock', () => {
    const html = renderPage({ brief: brief() }, 'stamp');
    for (const text of [
      'Base Building',
      'make 153 in a Constructor (Concrete)',
      'needs 459 Limestone',
      'you hold 100',
      'Logistics',
      'Smart Plating 10 / 50',
      'width:20%',
      'Leaves',
      'phase 0',
    ]) {
      expect(html).toContain(text);
    }
    expect(html).not.toContain('hand it in');
  });

  it('says to hand the step in once every part is held', () => {
    const done = brief();
    if (done.doNow === null) throw new Error('brief has no step');
    done.doNow.tasks = done.doNow.tasks.map((t) => ({ ...t, held: t.needed, done: true }));
    expect(renderPage({ brief: done }, 'stamp')).toContain('hand it in at the HUB terminal');
  });

  it('says when nothing is left to unlock', () => {
    expect(renderPage({ brief: brief({ doNow: null }) }, 'stamp')).toContain('Nothing left to unlock');
  });

  it('shows why the save cannot be read', () => {
    const html = renderPage({ error: 'Save fxmas is being written by the game' }, 'stamp');
    expect(html).toContain('Cannot read the save');
    expect(html).toContain('Save fxmas is being written by the game');
  });

  it('escapes text from the save and the game data', () => {
    expect(escapeHtml(`<b a="1">'&'</b>`)).toBe('&lt;b a=&quot;1&quot;&gt;&#39;&amp;&#39;&lt;/b&gt;');
    const html = renderPage({ brief: brief({ stock: [{ item: '<script>x</script>', total: 1 }] }) }, 's');
    expect(html).not.toContain('<script>x</script>');
  });

  it('reloads when the stamp it was served with changes', () => {
    const html = renderPage({ brief: brief() }, 'C:\\saves\\a.sav|1|2');
    expect(html).toContain(JSON.stringify('C:\\saves\\a.sav|1|2'));
    expect(html).toContain("fetch('/stamp'");
  });
});
