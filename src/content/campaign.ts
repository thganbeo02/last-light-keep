export const AREAS = [
  {
    name: "Greenvale",
    land: "River lowlands, farms and a bog",
    col: "#8cc06a",
    ink: "#3f6a2a",
  },
  {
    name: "Highcrag",
    land: "Mountain passes and old copper mines",
    col: "#b3ab9c",
    ink: "#5a5248",
  },
  {
    name: "Frostmere Reach",
    land: "Snowfields and a frozen lake",
    col: "#e4eef6",
    ink: "#5a7a9a",
  },
  {
    name: "Cinderwaste",
    land: "Ash plains, lava rivers, the King’s tomb",
    col: "#6a4a40",
    ink: "#2a1a14",
  },
];

// x and y are percentages of the painted campaign map.
// map: key of a built map in MAPS, or null while the level is still planned
export const LEVELS = [
  {
    id: "1-1",
    area: 0,
    name: "Millbrook Lane",
    map: "mill",
    x: 31,
    y: 91,
    story: "A royal levy has claimed the grain Hessa Millward set aside for spring planting. Goblin scouts are already on the cart road. Hold the lane while Hessa gets the last seed cart uphill to the Keep.",
    victory: "The seed cart reached the Keep. A levy chit left by the raiders shows who counted Hessa’s grain.",
    tut: true,
    noHero: true, // towers only: Aldric joins at 1-2 (see docs/TUTORIAL.md)
  },
  {
    id: "1-2",
    area: 0,
    name: "Millbrook Fields",
    map: "fields",
    x: 20,
    y: 82,
    story: "The levy sends a second party through the orchards. Hold both approaches while Hessa’s neighbors move the remaining seed sacks to safety.",
    victory: "The neighbors’ sacks are on the road to the Keep. Every farm in Millbrook will plant this spring.",
  },
  {
    id: "1-3",
    area: 0,
    name: "River Crossing",
    map: "river",
    x: 18,
    y: 51,
    story: "Families fleeing the levy are stranded at the River Alder. Hold the crossing long enough for them to get clear. The ferryman may know who stamped the order found at Millbrook.",
    victory: "The families made it across. The ferryman recognized the royal seal and pointed Aldric toward the Thornwood.",
  },
  {
    id: "1-4",
    area: 0,
    name: "Thornwood",
    map: "thorn",
    x: 27,
    y: 45,
    story: "The royal transport order leads to a charcoal kiln in the Thornwood. Corwin Ashguard has found the same royal seal on a seized shipment. Hold the foresters’ road while he traces where it went.",
    victory: "The foresters got clear. Corwin traced the shipment to a barge bound for the marsh.",
  },
  {
    id: "1-5",
    area: 0,
    name: "Mire’s Edge",
    map: "mire",
    x: 31,
    y: 63,
    story: "Gruk was promised grain for his marsh settlements when the Crown closed their supply roads. His riders are coming to collect at the barge market. Hold the causeway and find out who made the deal.",
    victory: "The barges can move again. Gruk’s papers point to Highcrag, and Hessa leaves with the Greenvale ember.",
  },
  {
    id: "2-1",
    area: 1,
    name: "Highland Pass",
    map: "pass",
    x: 39,
    y: 57,
    story: "Sir Garran’s armored troops have seized the old toll gates. Hold the mountain road while the freed mule train makes for the lift landing.",
    victory: "The mule train got through. The way to the Copperdeep lifts is open.",
  },
  {
    id: "2-2",
    area: 1,
    name: "Copperdeep Mines",
    map: null,
    x: 43,
    y: 48,
    story: "Garran has pressed the Copperdeep crews into casting fittings for the royal bell. Cover the lift while Mara Flint gets the last shift out of the mine.",
  },
  {
    id: "2-3",
    area: 1,
    name: "Eagle’s Rest",
    map: null,
    x: 52,
    y: 40,
    story: "The Crown has ordered the cliff garrison sealed inside. Aldric sends the soldiers across the ridge and holds the signal platform long enough to warn Frostmere.",
  },
  {
    id: "3-1",
    area: 2,
    name: "Frostmere",
    map: "frost",
    x: 60,
    y: 35,
    story: "The royal muster has called the dead out onto the lake. Hold the winter shelter while Edda Reed guides stranded families off the shore.",
    victory: "The families reached the shelter. Edda found her grandfather’s name under the bell’s seal.",
  },
  {
    id: "3-2",
    area: 2,
    name: "Whitepine Hollow",
    map: null,
    x: 82,
    y: 31,
    story: "The bell still binds the Rime Matriarch to her winter oath. Hold the longhouse while the hearthkeepers recover the words that can release her and carry the Frostmere ember to safety.",
  },
  {
    id: "4-1",
    area: 3,
    name: "Ember Crater",
    map: "crater",
    x: 70,
    y: 79,
    story: "Royal commanders have gathered the levy’s forces at the furnace bridge. Hold off the assault while Nessa Vale and the Cinderwell crews get across. Nessa knows a way into Edren’s tomb.",
    victory: "Nessa and the crews crossed the bridge. Corwin entrusted her with Cinderwell’s ember.",
  },
  {
    id: "4-2",
    area: 3,
    name: "Obsidian Road",
    map: null,
    x: 77,
    y: 88,
    story: "The column is carrying four live embers across the old burial road. Hold the causeway while Garran leads the hearthkeepers to the tomb’s service ramp.",
  },
  {
    id: "4-3",
    area: 3,
    name: "The Ashen Throne",
    map: null,
    x: 92,
    y: 91,
    story: "Edren’s guard holds the court of the muster bell. Keep the way out open while the four hearthkeepers return their embers to the bell and speak the words that end the royal muster.",
  },
];

export function previousPlayableLevel(index: number): number {
  for (let i = index - 1; i >= 0; i--) {
    if (LEVELS[i].map) return i;
  }
  return -1;
}

export function campaignLevelState(index: number, stars: Record<string, number>, dev = false) {
  const level = LEVELS[index];
  if (level.map && stars[level.map] > 0) return "done";
  const previous = LEVELS[previousPlayableLevel(index)]?.map;
  if (!dev && previous && !stars[previous]) return "locked";
  return level.map ? "open" : "soon";
}

// what the player has unlocked, by furthest level reached (Kingdom Rush style); Watch mode has everything
export const UNLOCKS = [
  {
    towers: ["arrow", "cannon", "frost"],
    max: 2,
    spec: false,
    note: "",
  },
  {
    towers: ["arrow", "cannon", "frost", "tesla"],
    max: 3,
    spec: false,
    note: "New tower: Tesla Coil. Every tower can now reach level 3.",
  },
  {
    towers: ["arrow", "cannon", "frost", "tesla", "flame"],
    max: 3,
    spec: true,
    note: "New tower: Flame Tower. Specialisations and their ranks are open.",
  },
  {
    towers: ["arrow", "cannon", "frost", "tesla", "flame", "barracks"],
    max: 3,
    spec: true,
    note: "New tower: Barracks. Its soldiers block the road and fight enemies hand to hand.",
  },
  {
    towers: ["arrow", "cannon", "frost", "tesla", "flame", "barracks", "drum"],
    max: 3,
    spec: true,
    note: "New tower: War Drum. The towers around it fire faster.",
  },
];

export const DIFFS = [
  {
    k: "casual",
    name: "Casual",
    mul: 1,
    dmg: 1,
    note: "Enemies at their base health and damage",
  },
  {
    k: "normal",
    name: "Normal",
    mul: 1.25,
    dmg: 1.25,
    note: "Enemies have 25% more health and deal 25% more damage",
  },
  {
    k: "impossible",
    name: "Impossible",
    mul: 1.5,
    dmg: 1.5,
    note: "Enemies have 50% more health and deal 50% more damage",
  },
];

export const BOUNTY = [0, 1, 3];
