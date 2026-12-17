import { LEVELS } from './content/campaign.ts';
import { MAPS } from './content/maps.ts';
import { ED, ATK, ATKX } from './content/enemies.ts';
import { waveCounts, type MapDef } from './engine/waves.ts';

// Map storage order differs from campaign order. A configured wave can also round to zero spawns.
const debuts = new Map<string, { map: MapDef; wave: number }>();
for (const level of LEVELS) {
  const map = MAPS.find(m => m.key === level.map);
  if (!map) continue;
  for (let wave = 1; wave <= map.waves; wave++) {
    for (const [id, count] of Object.entries(waveCounts(map, wave))) {
      if (count > 0 && !debuts.has(id)) debuts.set(id, { map, wave });
    }
  }
}

export function atkText(id: keyof typeof ED) {
  const attack = ATK[id as keyof typeof ATK];
  if (!attack) return 'None: flies over soldiers';
  const [damage, interval, range, type] = attack;
  const extra = ATKX[id as keyof typeof ATKX];
  return `${damage} per hit, every ${interval} s, ${Number(range) > 1.5 ? 'ranged ' + range + ' tiles' : 'melee'}${type === 'magic' ? ', magic' : ''}${extra ? '; ' + extra : ''}`;
}

export function enemyGuide(id: keyof typeof ED) {
  const debut = debuts.get(id);
  return {
    ...ED[id], id, boss: id === 'gruk' || id === 'boss', attack: atkText(id),
    bounty: Math.round(ED[id].reward * 1.6),
    firstSeen: debut ? `${debut.map.name}, wave ${debut.wave}` : '—',
    map: debut?.map,
  };
}
