// Every Asset Workshop page. Home renders its cards from this list and shell.js reads it for each page's
// title, section and status, so a page is added here once and can't go missing from Home.
// status: 'In game' (art or behaviour that ships), 'Study' (exploration), 'Tool' (an editor or a measuring page).
// thumb: a game image under src/art, relative to this folder; the card falls back to a coloured mark.
export const SECTIONS = ['Towers', 'Enemies', 'Heroes', 'Motion', 'Environment', 'Tools', 'UI studies'];

export const PAGES = [
  { href: 'tower-animation/', title: 'Tower Animation', section: 'Towers', status: 'In game', desc: 'Animated Archer, Cannon and Frost towers, plus static Barracks, soldiers and Frost specialisations.', stage: '#788056', mark: 'T', thumb: '../src/art/almanac/arrow-3.webp' },
  { href: 'enemy-almanac.html', title: 'Enemy Almanac', section: 'Enemies', status: 'In game', desc: 'Art, stats and behaviour for every enemy.', stage: '#5f6e4a', mark: 'E' },
  { href: 'enemy-sprites.html', title: 'Enemy Sprites', section: 'Enemies', status: 'In game', desc: 'Goblin Raider, Orc Spearman, Ogre Brute and Goblin Shaman walk cycles, plus previews of the Thornwolf, Briar Pup and Briar Queen.', stage: '#6b7a52', mark: 'S', thumb: '../src/art/almanac/e_soldier.webp' },
  { href: 'aldric.html', title: 'Aldric', section: 'Heroes', status: 'In game', desc: 'Sprites, V1 and V2, and choreography on one page.', stage: '#6a5a3e', mark: 'A' },
  { href: 'movement-pacing.html', title: 'Movement Pacing', section: 'Motion', status: 'Tool', desc: 'Speed, cadence and foot sliding on two tracks, plus unit heights.', stage: '#3f5566', mark: 'M' },
  { href: 'attack-pacing.html', title: 'Attack Pacing', section: 'Motion', status: 'Tool', desc: 'Aldric’s attack speed and swing against an orc at battle size.', stage: '#3f5566', mark: 'P' },
  { href: 'millbrook-fields-motion.html', title: 'Millbrook Fields', section: 'Environment', status: 'In game', desc: 'Brook current, reed sway and wheat gusts.', stage: '#7c8f4f', mark: 'F' },
  { href: 'map-study.html', title: 'Map Study', section: 'Environment', status: 'Study', desc: 'The painted battlefield prototype.', stage: '#6e5a3c', mark: 'M' },
  { href: 'battle-sandbox.html', title: 'Battle Sandbox', section: 'Towers', status: 'Tool', desc: 'A real wave walks past one tower: targets, cooldowns and shot timing from the engine.', stage: '#3f5566', mark: 'B' },
  { href: 'road-editor.html', title: 'Road Editor', section: 'Tools', status: 'Tool', desc: 'Draw and tune the painted lanes.', stage: '#3f5566', mark: 'R' },
  { href: 'tutorial-polish.html', title: 'Tutorial Polish', section: 'UI studies', status: 'Study', desc: 'Before and after sketches for the dialogue card, tips, countdown and messages.', stage: '#4a3d2c', mark: 'U' },
  { href: 'tower-almanac.html', title: 'Tower Almanac', section: 'UI studies', status: 'Study', desc: 'The Almanac tower page as a League wiki box per form: art and words, a stat column per level or rank, and Level 4 abilities.', stage: '#4a3d2c', mark: 'W' },
  { href: 'new-enemy-card.html', title: 'New Enemy Card', section: 'UI studies', status: 'Study', desc: 'Wanted poster, field journal and herald plaque.', stage: '#4a3d2c', mark: 'C' },
];
