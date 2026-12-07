// The campaign save and how two copies of it merge: the browser's local copy and the cloud copy in the artifact's
// database (data/users/<id>/save). Both live under voxelSiege.* keys that predate the rename; never change them.

/** Star track per map: best stars on [casual, normal, impossible]. Claims mark first-clear bounties the same way. */
type Track = number[];

export interface Save {
  stars: Record<string, number>; // best stars on any difficulty, per map key
  sd?: Record<string, Track>;
  claims?: Record<string, Track>;
  seen?: Record<string, unknown>;
  tree?: Record<string, Record<string, unknown>>; // War Council picks
  treeT?: number; // when the picks last changed: the newer set wins
  diff?: string;
  dev?: boolean; // testing mode
  tierSeen?: number;
  seenPatch?: string;
  learned?: string[]; // tutorial steps already done (src/tutorial.ts)
  epoch?: number; // bumped when progress is reset: a copy from an older epoch is dropped
}

/**
 * Merges copy `o` into `s` and returns `s`. Progress only grows: the best stars, star tracks and claims of either copy
 * win, as do the tutorial steps learned on either, and the newer War Council picks win. Settings (difficulty, testing mode, the last patch seen) fill in only where
 * `s` has none. A copy from a newer epoch replaces `s` entirely; one from an older epoch is ignored.
 */
export function mergeSave(s: Save, o: Save): Save {
  if ((o.epoch || 0) > (s.epoch || 0)) { for (const k of Object.keys(s)) delete (s as Partial<Save>)[k as keyof Save]; return Object.assign(s, structuredClone(o)); }
  if ((s.epoch || 0) > (o.epoch || 0)) return s;
  s.stars = s.stars || {}; for (const k in o.stars || {}) s.stars[k] = Math.max(s.stars[k] || 0, o.stars[k] || 0);
  s.seen = Object.assign({}, o.seen || {}, s.seen || {});
  s.sd = s.sd || {}; for (const k in o.sd || {}) { const a = s.sd[k] || [0, 0, 0]; s.sd[k] = a.map((v, i) => Math.max(v, o.sd![k][i] || 0)); }
  if ((o.treeT || 0) > (s.treeT || 0)) { s.tree = structuredClone(o.tree || {}); s.treeT = o.treeT; }
  s.claims = s.claims || {}; for (const k in o.claims || {}) { const a = s.claims[k] || [0, 0, 0]; s.claims[k] = a.map((v, i) => v || o.claims![k][i] ? 1 : 0); }
  if (o.learned?.length) s.learned = [...new Set([...(s.learned || []), ...o.learned])];
  if (s.diff == null && o.diff) s.diff = o.diff;
  if (s.dev == null && o.dev != null) s.dev = o.dev;
  if (s.seenPatch == null && o.seenPatch != null) s.seenPatch = o.seenPatch;
  if (o.tierSeen != null) s.tierSeen = Math.max(s.tierSeen ?? 0, o.tierSeen);
  return s;
}
