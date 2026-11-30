// Frame naming, timing and pose registration for the ten gallery forms.
const TOWER_ART = [
  { id: 'arrow-1', name: 'Archer Lookout', family: 'Archer', suffix: 'Level 1' },
  { id: 'arrow-2', name: 'Archer Tower', family: 'Archer', suffix: 'Level 2' },
  { id: 'arrow-3', name: 'Fortified Archer Tower', family: 'Archer', suffix: 'Level 3' },
  { id: 'arrow-a', name: 'Longbow', family: 'Archer', suffix: 'Specialisation', tempo: 1.45 },
  {
    id: 'arrow-b', name: 'Volley', family: 'Archer', suffix: 'Specialisation',
    slots: [[195, 175, -.68], [315, 175, .68], [165, 205, -.72], [345, 205, .72]],
  },
  { id: 'cannon-1', name: 'Cannon', family: 'Cannon', suffix: 'Level 1', crew: false, groundMount: true },
  { id: 'cannon-2', name: 'Reinforced Cannon', family: 'Cannon', suffix: 'Level 2', groundMount: true },
  { id: 'cannon-3', name: 'Twin Battery', family: 'Cannon', suffix: 'Level 3', groundMount: true },
  { id: 'cannon-a', name: 'Siege Mortar', family: 'Cannon', suffix: 'Specialisation', crew: false, tempo: 1.65 },
  { id: 'cannon-b', name: 'Scattergun', family: 'Cannon', suffix: 'Specialisation', crew: false },
];
const TOWER_FRAMES = {
  Archer: [['Ready', 210], ['Raise', 100], ['Draw', 125], ['Aim', 140], ['Release', 90], ['Recover', 185]],
  Cannon: [['Ready', 250], ['Prime', 150], ['Fire', 75], ['Recoil', 100], ['Smoke', 210], ['Settle', 260]],
};
