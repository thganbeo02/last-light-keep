import { readDraft } from '../mockups/road-draft.js';
import { Readable } from 'node:stream';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { readFileSync, mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { expect, it } from 'vitest';
import { MAPS } from '../src/content/maps.ts';
import { editRoads, roadEditor } from '../tools/road-editor.js';

const source = readFileSync('src/content/maps.ts', 'utf8');
for (const key of ['mill', 'fields']) {
  const { lanes, pads, wander, blocked } = MAPS.find(m => m.key === key).painted;
  const base = { lanes, pads, wander, blocked };
  it('applies only the selected painted data for ' + key, () => {
    expect(editRoads(source, { key, base, draft: base })).toBe(source);
    const draft = structuredClone(base);
    draft.blocked = [10, 14, 17, 20];
    draft.wander = 0.51;
    draft.lanes[0][1][0] += .05;
    draft.pads[0][0] += .05;
    const changed = editRoads(source, { key, base, draft });
    expect(changed).toContain('towerZ: 0.35,');
    expect(changed).toContain('blocked: [10,14,17,20]');
    expect(() => editRoads(source, { key, base, draft: { ...draft, blocked: [2,1] } })).toThrow(/terrain mask/);
    expect(changed).toContain('wander: 0.51,');
    expect(editRoads(changed, { key, base: draft, draft })).toBe(changed);
    expect(() => editRoads(changed, { key, base, draft })).toThrow(/changed on disk/);
    expect(() => editRoads(source, { key, base, draft: { ...draft, wander: 'bad' } })).toThrow();
  });
}


it('writes through the local editor endpoint only for same-origin requests', async () => {
  const root = mkdtempSync(join(tmpdir(), 'road-editor-'));
  try {
    mkdirSync(join(root, 'src/content'), { recursive: true });
    const file = join(root, 'src/content/maps.ts');
    writeFileSync(file, source);
    let handler;
    roadEditor().configureServer({ config: { root }, middlewares: { use: (_, fn) => { handler = fn; } } });
    const base = MAPS.find(m => m.key === 'fields').painted;
    const post = async origin => {
      const req = Readable.from([JSON.stringify({ key: 'fields', base, draft: { ...base, wander: .47 } })]);
      req.method = 'POST';
      req.headers = { host: 'localhost:5219', origin, 'content-type': 'application/json' };
      const res = { writeHead(code) { this.code = code; return this; }, end(message) { this.message = message; } };
      await handler(req, res);
      return res;
    };
    expect((await post('https://example.org')).code).toBe(403);
    expect(readFileSync(file, 'utf8')).toBe(source);
    expect((await post('http://localhost:5219')).message).toBe('Applied');
    const start = source.indexOf('    key: "fields"');
    expect(readFileSync(file, 'utf8')).toBe(source.slice(0, start) +
      source.slice(start).replace('wander: ' + base.wander + ',', 'wander: 0.47,'));
  } finally { rmSync(root, { recursive: true }); }
});


it('preserves the original comparison base across reloads and rejects stale drafts', () => {
  const key = 'fields';
  const { lanes, pads, wander, blocked } = MAPS.find(m => m.key === key).painted;
  const disk = { lanes, pads, wander, blocked };
  const saved = readDraft(null, JSON.stringify(disk));
  saved.draft.pads[0][0] += .1;
  expect(saved.base).toEqual(disk);
  const newer = { ...disk, wander: wander === .43 ? .44 : .43 };
  const changed = editRoads(source, { key, base: disk, draft: newer });
  const restored = readDraft(JSON.stringify(saved), JSON.stringify(newer));
  expect(() => editRoads(changed, { key, ...restored })).toThrow(/changed on disk/);
  expect(readDraft(JSON.stringify(saved), JSON.stringify(saved.draft)).base).toEqual(saved.draft);
  expect(readDraft(JSON.stringify({ lanes, pads, wander }), JSON.stringify(disk)).draft.blocked).toEqual(blocked);
});
