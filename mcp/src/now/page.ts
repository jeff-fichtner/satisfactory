import type { NowBrief, Task } from './brief.js';

/**
 * The "what to do now" page: the step to work on as a checklist, the steps after it, the next
 * phase's delivery and the largest stocks. The page asks the server every few seconds whether
 * the newest save changed, and reloads itself when it did.
 */

/** How often (milliseconds) the page asks whether the newest save changed. */
const pollMs = 5000;

export function escapeHtml(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

const n = (value: number): string => Math.round(value).toLocaleString('en-US');

function taskHtml(task: Task): string {
  const inputs =
    task.inputs.length === 0
      ? ''
      : `<ul class="inputs">${task.inputs
          .map(
            (i) =>
              `<li class="${i.held >= i.amount ? 'ok' : 'short'}">needs ${n(i.amount)} ${escapeHtml(i.item)} <span class="held">(you hold ${n(i.held)})</span></li>`,
          )
          .join('')}</ul>`;
  return `<li class="task ${task.done ? 'done' : ''}">
  <span class="box">${task.done ? '&#10003;' : ''}</span>
  <div><div class="what"><b>${escapeHtml(task.item)}</b> <span class="count">${n(task.held)} / ${n(task.needed)}</span></div>
  <div class="action">${escapeHtml(task.action)}</div>${inputs}</div></li>`;
}

function body(brief: NowBrief): string {
  const doNow =
    brief.doNow === null
      ? `<section class="now"><h2>Nothing left to unlock</h2><p>Every step to the next phase is done: deliver it at the Space Elevator.</p></section>`
      : `<section class="now">
  <div class="label">Do now</div>
  <h2>${escapeHtml(brief.doNow.step)}</h2>
  <div class="meta">${escapeHtml(brief.doNow.kind)}, tier ${String(brief.doNow.tier)}${
    brief.doNow.unlocks.length > 0 ? ` &middot; for ${escapeHtml(brief.doNow.unlocks.join(', '))}` : ''
  }</div>
  <ul class="tasks">${brief.doNow.tasks.map(taskHtml).join('')}</ul>
  ${
    brief.doNow.tasks.every((t) => t.done)
      ? `<p class="ready">Everything is held: hand it in at the HUB terminal.</p>`
      : ''
  }
</section>`;
  const comingUp =
    brief.comingUp.length === 0
      ? ''
      : `<section><h3>Then</h3><ol class="then">${brief.comingUp
          .map(
            (s) =>
              `<li>${escapeHtml(s.step)} <span class="dim">${escapeHtml(s.kind)}, tier ${String(s.tier)}</span></li>`,
          )
          .join('')}</ol></section>`;
  const delivery =
    brief.delivery === null
      ? ''
      : `<section><h3>Space Elevator phase ${String(brief.delivery.phase)}</h3>${brief.delivery.items
          .map((i) => {
            const share = i.required === 0 ? 1 : Math.min(1, i.delivered / i.required);
            return `<div class="bar"><span>${escapeHtml(i.item)} ${n(i.delivered)} / ${n(i.required)}</span><div class="track"><div class="fill" style="width:${String(Math.round(share * 100))}%"></div></div></div>`;
          })
          .join('')}</section>`;
  const blocked =
    brief.blocked.length === 0
      ? ''
      : `<section class="blocked"><h3>Cannot reach yet</h3><ul>${brief.blocked.map((b) => `<li>${escapeHtml(b)}</li>`).join('')}</ul></section>`;
  const stock =
    brief.stock.length === 0
      ? ''
      : `<section><h3>You hold most of</h3><table>${brief.stock
          .map((s) => `<tr><td>${escapeHtml(s.item)}</td><td class="num">${n(s.total)}</td></tr>`)
          .join('')}</table></section>`;
  return `${doNow}<div class="side">${comingUp}${delivery}${blocked}${stock}</div>`;
}

function header(brief: NowBrief): string {
  const time = brief.save.time.toLocaleString('en-US', {
    weekday: 'short',
    hour: 'numeric',
    minute: '2-digit',
  });
  return `<header><h1>${escapeHtml(brief.save.session)}</h1><div class="dim">${escapeHtml(brief.save.name)} &middot; saved ${escapeHtml(time)} &middot; phase ${String(brief.phase)} &middot; tiers up to ${String(brief.tiersOpen)} open</div></header>`;
}

export function renderPage(content: { brief: NowBrief } | { error: string }, stamp: string): string {
  const main =
    'brief' in content
      ? `${header(content.brief)}<main>${body(content.brief)}</main>`
      : `<header><h1>What to do now</h1></header><main><section class="now error"><h2>Cannot read the save</h2><p>${escapeHtml(content.error)}</p></section></main>`;
  return `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>What to do now${'brief' in content ? ` - ${escapeHtml(content.brief.save.session)}` : ''}</title>
<style>${style}</style></head>
<body>${main}
<footer class="dim">Reloads itself when the game saves.</footer>
<script>
const stamp = ${JSON.stringify(stamp)};
setInterval(async () => {
  try {
    const r = await fetch('/stamp', { cache: 'no-store' });
    if ((await r.text()) !== stamp) location.reload();
  } catch {}
}, ${String(pollMs)});
</script></body></html>`;
}

const style = `
:root { color-scheme: dark; --bg:#16181c; --card:#20232a; --line:#2e323b; --text:#e8e6e3; --dim:#9aa0a6; --accent:#f39c4a; --ok:#6cc07a; --short:#e07a6a; }
* { box-sizing: border-box; }
body { margin:0; padding:24px; background:var(--bg); color:var(--text); font:15px/1.45 system-ui, "Segoe UI", sans-serif; }
header { max-width:1100px; margin:0 auto 16px; }
h1 { margin:0; font-size:22px; }
main { max-width:1100px; margin:0 auto; display:grid; grid-template-columns: minmax(0,3fr) minmax(0,2fr); gap:16px; align-items:start; }
@media (max-width: 800px) { main { grid-template-columns: 1fr; } }
section { background:var(--card); border:1px solid var(--line); border-radius:10px; padding:16px 18px; margin-bottom:16px; }
.side section:last-child { margin-bottom:0; }
.now { border-color: var(--accent); }
.label { color:var(--accent); text-transform:uppercase; letter-spacing:.08em; font-size:12px; font-weight:600; }
h2 { margin:2px 0 2px; font-size:26px; }
h3 { margin:0 0 10px; font-size:15px; color:var(--dim); font-weight:600; }
.meta, .dim { color:var(--dim); font-size:13px; }
.tasks { list-style:none; padding:0; margin:14px 0 0; }
.task { display:flex; gap:12px; padding:10px 0; border-top:1px solid var(--line); }
.box { flex:none; width:22px; height:22px; border:2px solid var(--accent); border-radius:5px; display:grid; place-items:center; color:var(--bg); font-weight:700; }
.task.done .box { background:var(--ok); border-color:var(--ok); }
.task.done .what, .task.done .action { color:var(--dim); }
.count { color:var(--dim); margin-left:6px; font-variant-numeric: tabular-nums; }
.action { margin-top:2px; }
.inputs { margin:4px 0 0; padding-left:18px; font-size:13px; }
.inputs .ok { color:var(--ok); }
.inputs .short { color:var(--short); }
.inputs .held { color:var(--dim); }
.ready { color:var(--ok); font-weight:600; margin:12px 0 0; }
.then { margin:0; padding-left:20px; }
.then li { padding:2px 0; }
.bar span { font-size:13px; }
.track { height:8px; background:var(--line); border-radius:4px; margin:4px 0 10px; overflow:hidden; }
.fill { height:100%; background:var(--accent); }
table { width:100%; border-collapse:collapse; font-size:13px; }
td { padding:3px 0; border-top:1px solid var(--line); }
.num { text-align:right; font-variant-numeric: tabular-nums; }
.error { border-color: var(--short); }
footer { max-width:1100px; margin:8px auto 0; }
`;
