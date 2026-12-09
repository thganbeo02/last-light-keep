// Story scenes for the dialogue panel (docs/TUTORIAL.md). Each plays once per save; seen ids go in save.learned.
// `mood` picks the portrait (src/art/portraits/<who>-<mood>.webp once painted). Hessa stands right, everyone else left.

export interface Line { who: 'hessa' | 'tam' | 'goblin'; mood: string; text: string }

export const SPEAKERS = {
  hessa: { name: 'Hessa', color: '#4f8f28' },
  tam: { name: 'Tam', color: '#c07a2a' },
  goblin: { name: 'Goblin scout', color: '#6a7d3a' },
};

export const SCENES: Record<string, Line[]> = {
  'talk.mill.open': [
    { who: 'tam', mood: 'alarmed', text: 'Hessa! Goblins on the lane, marking our houses for a raid!' },
    { who: 'hessa', mood: 'worried', text: 'Our last seed cart is in the yard. Lose it, and nobody plants this spring.' },
    { who: 'hessa', mood: 'calm', text: 'Hold them off while I get it up the hill to the Keep.' },
  ],
  'talk.mill.orcs': [
    { who: 'tam', mood: 'calm', text: "They're running!" },
    { who: 'goblin', mood: 'grinning', text: "Running for the big lads! Your grain's already been paid for." },
    { who: 'hessa', mood: 'worried', text: 'Orcs. Their shields stop arrows.' },
    { who: 'hessa', mood: 'calm', text: 'Stronger towers will break through. Upgrade, or build a cannon or frost tower.' },
  ],
  'talk.mill.road2': [
    { who: 'tam', mood: 'alarmed', text: "Some of them are cutting through the orchard!" },
    { who: 'hessa', mood: 'worried', text: "That's the old cart track, a second road. Put towers there too." },
  ],
  'talk.mill.last': [
    { who: 'tam', mood: 'alarmed', text: "That's all of them, Hessa. Orcs in front, goblins behind!" },
    { who: 'hessa', mood: 'calm', text: 'Their last push, on both roads. Hold them and the cart gets through.' },
  ],
  'talk.mill.win': [
    { who: 'hessa', mood: 'relieved', text: "The cart's at the Keep. We'll have seed for spring." },
    { who: 'tam', mood: 'calm', text: 'A goblin dropped this. It has the royal seal, and a count of our sacks.' },
    { who: 'hessa', mood: 'worried', text: "The king's men counted my grain before the goblins came. This raid was planned." },
  ],
  'talk.mill.lose': [
    { who: 'hessa', mood: 'calm', text: "They broke through, but the cart's still safe in the yard. Let's try again." },
  ],
};
