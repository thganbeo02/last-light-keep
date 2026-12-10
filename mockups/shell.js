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
