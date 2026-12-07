import { describe, expect, it } from 'vitest';
import { mergeSave, type Save } from '../src/save.ts';

/** A 3.6 save from a player partway through the campaign. */
const phone = (): Save => ({
  stars: { millbrook: 3, river: 2 },
  sd: { millbrook: [3, 2, 0], river: [2, 0, 0] },
  claims: { millbrook: [1, 1, 0], river: [1, 0, 0] },
  seen: { goblin: 1, bat: 1 },
  tree: { arrow: { range: 1 } }, treeT: 100,
  diff: 'normal', tierSeen: 2, seenPatch: '3.5',
});
/** The same player on a laptop: further on one map, behind on another, with newer War Council picks. */
const laptop = (): Save => ({
  stars: { millbrook: 2, river: 3, thornwood: 1 },
  sd: { millbrook: [2, 0, 1], river: [3, 1, 0], thornwood: [1, 0, 0] },
  claims: { millbrook: [1, 0, 1], river: [1, 1, 0], thornwood: [1, 0, 0] },
  seen: { goblin: 2, wolf: 1 },
  tree: { cannon: { splash: 1 } }, treeT: 200,
  diff: 'impossible', tierSeen: 3, seenPatch: '3.6',
});
const clone = <T>(x: T): T => structuredClone(x);

describe('mergeSave', () => {
  it('keeps the best stars, star tracks and claims of both copies', () => {
    const s = mergeSave(phone(), laptop());
    expect(s.stars).toEqual({ millbrook: 3, river: 3, thornwood: 1 });
    expect(s.sd).toEqual({ millbrook: [3, 2, 1], river: [3, 1, 0], thornwood: [1, 0, 0] });
    expect(s.claims).toEqual({ millbrook: [1, 1, 1], river: [1, 1, 0], thornwood: [1, 0, 0] });
    expect(s.tierSeen).toBe(3);
  });

  it('gives the same progress whichever copy merges into which, and merging again changes nothing', () => {
    const a = mergeSave(phone(), laptop()), b = mergeSave(laptop(), phone());
    for (const k of ['stars', 'sd', 'claims', 'tree', 'treeT', 'tierSeen'] as const) expect(a[k]).toEqual(b[k]);
    expect(mergeSave(clone(a), laptop())).toEqual(a);
    expect(mergeSave(clone(a), phone())).toEqual(a);
  });

  it('takes the newer War Council picks as a whole, and keeps its own on a tie', () => {
    const o = laptop(), s = mergeSave(phone(), o);
    expect(s.tree).toEqual({ cannon: { splash: 1 } });
    expect(s.treeT).toBe(200);
    s.tree!.cannon.splash = 0;
    expect(o.tree!.cannon.splash).toBe(1); // a copy, not shared with the other save
    expect(mergeSave(phone(), { ...laptop(), treeT: 100 }).tree).toEqual({ arrow: { range: 1 } });
  });

  it('keeps its own settings and fills only missing ones from the other copy', () => {
    const s = mergeSave(phone(), laptop());
    expect([s.diff, s.seenPatch]).toEqual(['normal', '3.5']);
    expect(s.seen).toEqual({ goblin: 1, bat: 1, wolf: 1 });
    const bare = mergeSave({ stars: {} }, { ...laptop(), dev: false });
    expect([bare.diff, bare.seenPatch, bare.dev]).toEqual(['impossible', '3.6', false]);
    expect(mergeSave({ ...phone(), dev: false }, { ...laptop(), dev: true }).dev).toBe(false);
  });

  it('merges a save from before star tracks, claims and the War Council', () => {
    const s = mergeSave({ stars: { millbrook: 1 } }, laptop());
    expect(s.stars.millbrook).toBe(2);
    expect(s.sd!.river).toEqual([3, 1, 0]);
    expect(s.tree).toEqual({ cannon: { splash: 1 } });
    expect(mergeSave(laptop(), { stars: { millbrook: 1 } }).stars).toEqual(laptop().stars);
  });

  it('keeps every tutorial step learned on either copy, and a save without any still merges', () => {
    const a = mergeSave({ stars: {}, learned: ['mill.look', 'mill.build'] }, { stars: {}, learned: ['mill.build', 'mill.wave'] });
    expect(a.learned).toEqual(['mill.look', 'mill.build', 'mill.wave']);
    expect(mergeSave({ stars: {} }, { stars: {}, learned: ['mill.look'] }).learned).toEqual(['mill.look']);
    expect(mergeSave({ stars: {}, learned: ['mill.look'] }, { stars: {} }).learned).toEqual(['mill.look']);
  });
  it('drops the older copy when progress was reset in a newer epoch', () => {
    const fresh: Save = { stars: {}, epoch: 2, diff: 'normal' };
    const s = phone(), out = mergeSave(s, fresh);
    expect(out).toBe(s);
    expect(out).toEqual(fresh);
    expect(mergeSave(fresh, phone())).toEqual({ stars: {}, epoch: 2, diff: 'normal' }); // an older copy can't bring progress back
  });
});
