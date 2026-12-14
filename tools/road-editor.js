import { readFileSync, writeFileSync, renameSync } from 'node:fs';
import { resolve } from 'node:path';

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const point = p => Array.isArray(p) && p.length === 2 && p.every(n => Number.isFinite(n) && Math.abs(n) <= 80);
const format = points => points.map(p => '[' + p.join(', ') + ']').join(', ');

// Only replace numeric literals in the selected map. Preserve comments, split, towerZ and unrelated edits.
export function editRoads(source, { key, base, draft }) {
  if (!['mill', 'fields'].includes(key)) throw Error('Unknown map.');
  const start = source.indexOf('    key: "' + key + '",');
  const end = source.indexOf('\n  },', start);
  const block = source.slice(start, end);
  if (start < 0 || end < 0 || !block.includes('    painted: {')) throw Error('Cannot find painted map.');
  if (!Array.isArray(draft.lanes) || draft.lanes.length !== 2 ||
      !draft.lanes.every(l => Array.isArray(l) && l.length >= 2 && l.every(point) && l.every((p,i) => !i || !same(p,l[i-1]))) ||
      !Array.isArray(draft.pads) || !draft.pads.every(p => point(p) && p[0] >= 0 && p[0] < 45.5 && p[1] >= 0 && p[1] < 31.5) ||
      !Number.isFinite(draft.wander) || draft.wander < 0 || draft.wander > 1.2) throw Error('Check road points, pads and amplitude.');
  let result = block;
  const runs = draft.blocked;
  if (!Array.isArray(runs) || runs.length % 2 || runs.some((n,i) =>
    !Number.isInteger(n) || n < 0 || n > 46*32*16 || (i && n <= runs[i-1]))) throw Error('Invalid terrain mask.');
  const terrain = /      blocked: (\[[0-9, ]*\])(?: as number\[\])?,/;
  const saved = block.match(terrain);
  if (!saved || !same(JSON.parse(saved[1]),base.blocked)) throw Error('Terrain changed on disk. Copy your draft, then reload and reset to the file.');
  if (!same(runs,base.blocked)) result = result.replace(terrain, '      blocked: ' + JSON.stringify(runs) + ' as number[],');
  for (const field of ['wander', 'lanes', 'pads']) {
    const pattern = new RegExp('      ' + field + ': (' + (field === 'wander' ? '[0-9.]+' : '\\[[\\s\\d.,\\[\\]\\-]+?\\n      \\]') + '),');
    const match = result.match(pattern);
    if (!match) throw Error('Unexpected map format.');
    const current = JSON.parse(match[1].replace(/,\s*\]/g, ']'));
    if (!same(current, base[field])) throw Error('Map changed on disk. Copy your draft, then reload and reset to the file.');
    if (field === 'pads' && draft.pads.length !== current.length) throw Error('Unexpected pad count.');
    if (same(current, draft[field])) continue;
    const value = field === 'wander' ? String(draft.wander) : '[\n        ' +
      (field === 'pads' ? format(draft.pads) : draft.lanes.map(l => '[' + format(l) + ']').join(',\n        ')) + ',\n      ]';
    result = result.replace(pattern, '      ' + field + ': ' + value + ',');
  }
  return source.slice(0,start) + result + source.slice(end);
}

export function roadEditor() {
  return { name: 'local-road-editor', apply: 'serve', configureServer(server) {
    const file = resolve(server.config.root, 'src/content/maps.ts');
    server.middlewares.use('/__apply-roads', async (req, res) => {
      const host = req.headers.host;
      if (req.method !== 'POST' || !/^(localhost|127\.0\.0\.1|\[::1\]):5219$/.test(host) ||
          req.headers.origin !== 'http://' + host || req.headers['content-type'] !== 'application/json') {
        res.writeHead(403).end('Apply is available on the local dev server only.');
        return;
      }
      try {
        let body = '';
        for await (const chunk of req) {
          body += chunk;
          if (body.length > 262144) throw Error('Draft too large.');
        }
        const source = readFileSync(file, 'utf8');
        const next = editRoads(source, JSON.parse(body));
        if (next !== source) {
          writeFileSync(file + '.tmp', next, { flag: 'wx' });
          renameSync(file + '.tmp', file);
        }
        res.end('Applied');
      } catch (error) { res.writeHead(400).end(error.message); }
    });
  } };
}
