// Story scenes for the dialogue panel (docs/TUTORIAL.md). Each plays once per save; seen ids go in save.learned.
// `mood` picks the portrait (src/art/portraits/<who>-<mood>.webp when available). Hessa stands right, everyone else left.

// Mark direct address explicitly. Otherwise the speaker faces the other characters.
export interface Line { who: 'hessa' | 'tam' | 'goblin' | 'aldric'; to?: 'player'; mood: string; text: string }

export const SPEAKERS = {
  hessa: { name: 'Hessa', color: '#4f8f28' },
  tam: { name: 'Tam', color: '#c07a2a' },
  goblin: { name: 'Goblin scout', color: '#6a7d3a' },
  aldric: { name: 'Aldric', color: '#3b6aa8' },
};

export const SCENES: Record<string, Line[]> = {
  'talk.mill.open': [
    { who: 'tam', mood: 'alarmed', text: 'Hessa! Goblins on the lane, marking our houses for a raid!' },
    { who: 'hessa', mood: 'worried', text: 'Our last seed cart is in the yard. Lose it, and nobody plants this spring.' },
    { who: 'hessa', to: 'player', mood: 'confident', text: 'Hold them off while I get it up the hill to the Keep.' },
  ],
  'talk.mill.orcs': [
    { who: 'tam', mood: 'grinning', text: "They're running!" },
    { who: 'goblin', mood: 'grinning', text: "Running for the big lads! Your grain's already been paid for." },
    { who: 'hessa', mood: 'worried', text: 'Orcs. Their shields blunt our arrows.' },
    { who: 'hessa', to: 'player', mood: 'confident', text: 'Build a Cannon for the group, then upgrade your Archer.' },
  ],
  'talk.mill.road2': [
    { who: 'tam', mood: 'worried', text: "Some of them are cutting through the orchard!" },
    { who: 'hessa', to: 'player', mood: 'urgent', text: "That's the old cart track, a second road. Put towers there too." },
  ],
  'talk.mill.last': [
    { who: 'tam', mood: 'smirking', text: "That's all of them, Hessa. Orcs in front, goblins behind!" },
    { who: 'hessa', to: 'player', mood: 'determined', text: 'Their last push, on both roads. Hold them and the cart gets through.' },
  ],
  'talk.mill.win': [
    { who: 'hessa', to: 'player', mood: 'proud', text: "The cart's at the Keep. We'll have seed for spring." },
    { who: 'tam', mood: 'skeptical', text: 'A goblin dropped this. It has the royal seal, and a count of our sacks.' },
    { who: 'hessa', mood: 'determined', text: "The king's men counted my grain before the goblins came. This raid was planned." },
  ],
  'talk.mill.lose': [
    { who: 'hessa', to: 'player', mood: 'sad', text: "They broke through, but the cart's still safe in the yard. Let's try again." },
  ],
  // 1-2 Millbrook Fields (docs/TUTORIAL.md): Aldric joins the defence.
  'talk.fields.open': [
    { who: 'tam', mood: 'calm', text: 'Two parties this time, Hessa. One from the north field, one down the lane!' },
    { who: 'aldric', mood: 'calm', text: 'Captain Aldric of the Keep. Your cart reached us. Now we hold for your neighbours.' },
  ],
  'talk.fields.north': [
    { who: 'hessa', to: 'player', mood: 'urgent', text: 'They’re coming over the north bridge! Towers at the junction can cover both roads.' },
  ],
  'talk.fields.last': [
    { who: 'tam', mood: 'alarmed', text: 'Both roads at once! The last sacks are still in the yard!' },
    { who: 'aldric', mood: 'calm', text: 'Hold the junction. Give them time.' },
  ],
  'talk.fields.win': [
    { who: 'hessa', to: 'player', mood: 'proud', text: 'The sacks are moving. Every farm will plant.' },
    { who: 'aldric', mood: 'calm', text: 'That chit has a royal seal. The ferryman at the river will know it.' },
  ],
  'talk.fields.lose': [
    { who: 'aldric', mood: 'calm', text: 'We fall back and try again.' },
  ],
};
