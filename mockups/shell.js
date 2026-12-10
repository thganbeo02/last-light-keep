// The shared top bar. A page adds <header id="ws-top"></header> and <script type="module" src="./shell.js"></script>
// (../shell.js from a folder). This script finds the page in pages.js, then draws the back link, section and
// status, and sets the tab title to "Page · Asset Workshop", so those can't drift between pages.
import { PAGES } from './pages.js';

// Not new URL('.', import.meta.url): Vite rewrites that and drops the trailing slash.
const root = new URL(import.meta.url.slice(0, import.meta.url.lastIndexOf('/') + 1));
const here = PAGES.find(page => {
  const url = new URL(page.href, root);
  return location.pathname === url.pathname || location.pathname === url.pathname + 'index.html';
});
const bar = document.getElementById('ws-top');
if (here) {
  document.title = `${here.title} · Asset Workshop`;
  if (bar) {
    bar.className = 'ws-top';
    const home = Object.assign(document.createElement('a'), { href: root.pathname, textContent: 'Asset Workshop' });
    const sep = () => Object.assign(document.createElement('span'), { className: 'sep', textContent: '/' });
    const section = Object.assign(document.createElement('span'), { className: 'here', textContent: here.section });
    const title = Object.assign(document.createElement('h1'), { className: 'ws-title', textContent: here.title });
    const badge = Object.assign(document.createElement('span'), { className: 'ws-badge', textContent: here.status });
    badge.dataset.status = here.status;
    bar.replaceChildren(home, sep(), section, sep(), title, badge);
  }
}

// ---- shortcuts, the same on every preview page: Space plays and pauses, ← → step frames, F fires once, ? lists them.
// A page opts in by having the controls: #play (or #pause, or [data-play]), #scrub or Previous/Next frame buttons, and #fire. Missing ones are skipped and left off the sheet.
const find = {
  play: () => document.querySelector('#play, #pause, [data-play]'),
  step: () => document.getElementById('scrub') ?? document.querySelector('[aria-label="Next frame"]'),
  fire: () => document.getElementById('fire'),
};
const rows = [
  ['play', 'Space', 'Play or pause'], ['step', '← →', 'Step one frame back or forward'], ['fire', 'F', 'Fire once'],
];
const sheet = Object.assign(document.createElement('dialog'), { className: 'ws-keys' });
sheet.setAttribute('aria-label', 'Keyboard shortcuts');
addEventListener('keydown', ev => {
  if (ev.metaKey || ev.ctrlKey || ev.altKey || ev.target.closest?.('input:not([type=range]), textarea, select, [contenteditable]')) return;
  const key = ev.key.toLowerCase();
  if (key === '?') {
    const list = rows.filter(([id]) => find[id]()).concat([['help', '?', 'This sheet']]);
    sheet.innerHTML = `<h2>Keyboard shortcuts</h2><dl>${list.map(([, k, text]) => `<dt><kbd>${k}</kbd></dt><dd>${text}</dd>`).join('')}</dl><p>Esc closes. Shortcuts pause while you type in a field.</p>`;
    if (!sheet.isConnected) document.body.append(sheet);
    if (!sheet.open) sheet.showModal();
    return;
  }
  const act = key === ' ' ? 'play' : key === 'f' ? 'fire' : key === 'arrowleft' || key === 'arrowright' ? 'step' : null;
  const el = act && find[act]();
  if (!el || el.disabled) return;
  if (act === 'step' && el.type !== 'range') (document.querySelector(`[aria-label="${key === 'arrowright' ? 'Next' : 'Previous'} frame"]`) ?? el).click();
  else if (act === 'step') {
    if (ev.target === el) return; // the slider already steps itself
    el.value = Number(el.value) + (key === 'arrowright' ? 1 : -1);
    el.dispatchEvent(new Event('input', { bubbles: true }));
  } else if (ev.target.closest?.('button, a') && act === 'play') return; // Space on a focused button presses it
  else el.click();
  ev.preventDefault();
});
