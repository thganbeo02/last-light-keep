// Frame naming, timing and pose registration for the gallery forms.
export const TOWER_ART = [
  { id: 'arrow-1', name: 'Archer Lookout', family: 'Archer', suffix: 'Level 1', archerRow: 0 },
  { id: 'arrow-2', name: 'Archer Tower', family: 'Archer', suffix: 'Level 2', archerRow: 1 },
  { id: 'arrow-3', name: 'Fortified Archer Tower', family: 'Archer', suffix: 'Level 3', archerRow: 2 },
  { id: 'arrow-a', name: 'Longbow', family: 'Archer', suffix: 'Specialisation', archerRow: 3, tempo: 1.45 },
  { id: 'arrow-b', name: 'Volley', family: 'Archer', suffix: 'Specialisation', archerRow: 4 },
  { id: 'cannon-1', name: 'Cannon', family: 'Cannon', suffix: 'Level 1', cannonRow: 0 },
  { id: 'cannon-2', name: 'Reinforced Cannon', family: 'Cannon', suffix: 'Level 2', cannonRow: 1 },
  { id: 'cannon-3', name: 'Twin Battery', family: 'Cannon', suffix: 'Level 3', cannonRow: 2 },
  { id: 'cannon-a', name: 'Siege Mortar', family: 'Cannon', suffix: 'Specialisation', cannonRow: 3, tempo: 1.65 },
  { id: 'cannon-b', name: 'Scattergun', family: 'Cannon', suffix: 'Specialisation', cannonRow: 4 },
  { id: 'frost-1', name: 'Frost Spire', family: 'Frost Spire', suffix: 'Level 1', spireLevel: 0 },
  { id: 'frost-2', name: 'Frost Spire', family: 'Frost Spire', suffix: 'Level 2', spireLevel: 1 },
  { id: 'frost-3', name: 'Frost Spire', family: 'Frost Spire', suffix: 'Level 3', spireLevel: 2 },
];
export const TOWER_FRAMES = {
  Archer: [['Ready', 210], ['Raise', 100], ['Draw', 125], ['Aim', 140], ['Release', 90], ['Recover', 185]],
  Cannon: [['Ready', 250], ['Prime', 150], ['Fire', 75], ['Recoil', 100], ['Smoke', 210], ['Settle', 260]],
  'Frost Spire': [['Idle', 360], ['Staff raised', 140], ['Gather light', 180], ['Full glow', 220], ['Frost burst', 120], ['Follow-through', 260]],
};

export const FROST_SPIRE = {
  sourceSize: 1254,
  bounds: [4, 4.4, 504],
  mageX: 256,
  // Each front rim is traced in source pixels to occlude the mage's waist.
  levels: [
    {
      file: 'frost-spire-empty.png', mageY: 195.4,
      rim: [[497, 439], [526, 426], [568, 448], [691, 448], [728, 425], [758, 437],
        [758, 487], [709, 514], [546, 514], [497, 488]],
    },
    {
      file: 'frost-spire-level-2-1254.png', mageY: 179.3,
      rim: [[459, 365], [487, 354], [516, 367], [562, 385], [590, 384],
        [600, 408], [651, 408], [659, 385], [693, 382], [734, 366], [771, 354],
        [792, 362], [792, 415], [749, 434], [706, 457], [547, 460], [502, 442], [459, 416]],
    },
    {
      file: 'frost-spire-level-3-1254.png', mageY: 160.1,
      rim: [[464, 333], [492, 322], [531, 338], [549, 332], [590, 338],
        [595, 358], [661, 358], [664, 339], [705, 332], [725, 340], [756, 323],
        [786, 331], [786, 383], [737, 402], [730, 413], [680, 433], [661, 419],
        [584, 419], [568, 433], [519, 416], [514, 401], [464, 382]],
    },
  ],
};
