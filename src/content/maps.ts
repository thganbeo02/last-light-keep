// units: type -> [first wave, base count, extra per wave], unless a written `script` lists each wave; bosses: wave -> count
export const MAPS = [
  {
    key: "mill",
    name: "Millbrook Lane",
    theme: "meadow",
    waves: 6,
    gold: 260, // towers only, no hero (was 200 with Aldric); difficulty alone scales enemy health
    hpBase: 1,
    callFrom: 4, // waves 2 and 3 come on their countdown; calling early opens with wave 4 (the tutorial's mill.early step)
    upgradeRush: 3, // upgrading a tower between waves 1 and 2 sends wave 2 in 3 s, not the full countdown
    callAt: 4, // and only with 4 enemies or fewer on the road
    growth: [1.18, 1.36], // health per wave in play (was 1.3: a new player's two towers lost half their runs in wave 3), then Watch
    plots: 12,
    castle: [42, 19],
    paths: [
      [
        [0, 8],
        [15, 8],
        [15, 23],
        [30, 23],
        [30, 11],
        [42, 11],
        [42, 15],
      ],
    ],
    // The painted battle (the wide road): its lanes and pads in tile coordinates, traced by hand over
    // src/art/battle/millbrook-lane.webp (the chevron routes in src/tutorial.ts are these same lanes). Both lanes start off the board's west edge, so enemies walk in, and end at
    // the Keep. The first runs under the orchard, the second over it. From wave `split`, each group picks a lane.
    painted: {
      split: 3,
      // Road Editor terrain, encoded as runs of blocked quarter-tile cells.
      blocked: [] as number[],
      wander: 0.38, // how far ground enemies drift sideways, in tiles (tune in mockups/road-editor.html)
      lanes: [
        [
          [-9, 22.2], [-7.5, 22.4], [-6, 22.6], [-4.4, 22.6], [-2.9, 22.6], [-1.4, 22.4], [0.4, 22.9], [2.2, 22.5],
          [3.9, 22], [5.6, 21.2], [7.9, 19.1], [9.4, 19], [10.9, 19.2], [12.5, 19.7], [14, 20.7], [15.2, 22.5], [15.5,
          24], [16.3, 26], [17.5, 27.4], [19, 28.3], [20.5, 28.8], [22.1, 29], [23.6, 28.8], [25.2, 28.4], [26.7, 27.6],
          [28.2, 27], [29.8, 26.7], [31.3, 26.8], [33.6, 26.9], [35.1, 26.6], [36.9, 25.8], [38.1, 24.6], [38.8, 23.1],
          [38.8, 21.2], [38.2, 19.6], [37.2, 18.5], [36.1, 17.3], [35.6, 15.8], [35.8, 14.3], [37.1, 12.7], [38.7,
          11.6], [40.4, 10.4], [40.8, 10.1], [41.5, 8.5], [43.5, 7.5]
        ],
        [
          [-9, 22.2], [-7.5, 22.4], [-6, 22.6], [-4.4, 22.6], [-2.9, 22.6], [-1.4, 22.4], [0.4, 22.9], [2.2, 22.5],
          [3.9, 22], [5.6, 21.2], [7.1, 20.2], [8.4, 18.9], [9.5, 17.5], [10.4, 15.9], [11.4, 14.4], [12.6, 13], [14.1,
          11.9], [15.7, 11.1], [17.4, 10.6], [19.2, 10.4], [21, 10.5], [22.8, 10.9], [24.5, 11.5], [26.2, 12.2], [27.9,
          12.9], [29.7, 13.4], [31.5, 13.7], [33.3, 13.8], [35.1, 13.6], [36.8, 13.1], [38.5, 12.3], [39.9, 11.2],
          [41.3, 9.9], [42.6, 8.7], [43.5, 7.5]
        ],
      ],
      pads: [
        [20.9, 23.9], [33.9, 21.7], [9.3, 22.7], [37.7, 28.7], [29.2, 30.2], [40.2, 15.1], [43.7, 20.7], [14.7, 15.9], [19.3, 13.3],
      ],
    },
    liquid: null,
    village: [17, 25, 28, 30],
    hills: 0.5,
    // Millbrook's waves are written out, as hand-built TD campaigns do; `units` only says when each type first appears.
    script: [
      { runner: 4 },
      { runner: 5, soldier: 2 },
      { runner: 6, soldier: 2 },
      { runner: 7, soldier: 3 },
      { runner: 7, soldier: 3 },
      { runner: 8, soldier: 4 }, // the last push: the orcs lead on both roads, the goblins bunched behind them
    ],
    units: { runner: [1, 0, 0], soldier: [2, 0, 0] }, // no ogre: he debuts in River Crossing
    bosses: {},
  },
  {
    key: "river",
    name: "River Crossing",
    theme: "meadow",
    waves: 10,
    gold: 250,
    hpBase: 1,
    growth: [1.32, 1.41],
    plots: 16,
    castle: [41, 21],
    paths: [
      [
        [0, 6],
        [9, 6],
        [9, 15],
        [4, 15],
        [4, 26],
        [17, 26],
        [17, 10],
        [25, 10],
        [25, 21],
        [36, 21],
        [36, 9],
        [41, 9],
        [41, 17],
      ],
    ],
    liquid: {
      kind: "water",
      axis: "z",
      c: (z: number) => 31 + 1.6 * Math.sin(z * .28 + .5),
      w: 1.45,
    },
    village: [6, 17, 15, 24],
    hills: 1,
    units: {
      runner: [1, 3, 1.5],
      soldier: [1, 2, 1.15],
      flyer: [3, 1, 0.75],
      brute: [5, 0, 0.5],
    },
    bosses: {},
  },
  {
    key: "thorn",
    name: "Thornwood",
    theme: "forest",
    waves: 10,
    gold: 280,
    hpBase: 0.95,
    growth: [1.3, 1.38],
    plots: 14,
    castle: [41, 19],
    trees: 1.9,
    paths: [
      [
        [0, 16],
        [7, 16],
        [7, 5],
        [15, 5],
        [15, 26],
        [23, 26],
        [23, 6],
        [32, 6],
        [32, 12],
        [41, 12],
        [41, 15],
      ],
    ],
    liquid: null,
    village: [25, 16, 30, 23],
    hills: 0.8,
    units: {
      runner: [1, 3, 1.3],
      soldier: [1, 2, 1],
      sapper: [2, 1, 0.5],
      flyer: [3, 1, 0.6],
      brute: [4, 0, 0.5],
    },
    bosses: {},
  },
  {
    key: "mire",
    name: "Mire’s Edge",
    theme: "mire",
    waves: 12,
    gold: 280,
    hpBase: 1.1,
    growth: [1.3, 1.37],
    plots: 14,
    castle: [41, 19],
    paths: [
      [
        [0, 5],
        [9, 5],
        [9, 26],
        [20, 26],
        [20, 5],
        [31, 5],
        [31, 12],
        [41, 12],
        [41, 15],
      ],
    ],
    liquid: {
      kind: "bog",
      lake: [14.5, 15.5, 3, 6],
    },
    village: [23, 16, 29, 23],
    hills: 0.6,
    bog: [
      [0.24, 0.4],
      [0.56, 0.7],
    ],
    units: {
      runner: [1, 3, 1.3],
      soldier: [1, 2, 1.1],
      rider: [2, 1, 0.9],
      sapper: [3, 1, 0.4],
      flyer: [3, 1, 0.7],
      shaman: [5, 1, 0.35],
      brute: [5, 0, 0.55],
      gruk: [12, 1, 0],
    },
    bosses: {},
  },
  {
    key: "pass",
    name: "Highland Pass",
    theme: "alpine",
    waves: 12,
    gold: 300,
    hpBase: 1.15,
    growth: [1.27, 1.325],
    plots: 16,
    castle: [40, 19],
    paths: [
      [
        [0, 4],
        [13, 4],
        [13, 13],
        [4, 13],
        [4, 24],
        [22, 24],
        [22, 5],
        [33, 5],
        [33, 12],
        [40, 12],
        [40, 15],
      ],
    ],
    liquid: null,
    village: [25, 15, 31, 21],
    hills: 1.7,
    units: {
      runner: [1, 3, 1.2],
      soldier: [1, 2, 1],
      knight: [2, 1, 0.7],
      shaman: [3, 1, 0.35],
      brute: [4, 0, 0.4],
      golem: [5, 0, 0.45],
      flyer: [6, 1, 0.6],
    },
    bosses: {
      "6": 1,
      "12": 1,
    },
  },
  {
    key: "frost",
    name: "Frostmere",
    theme: "snow",
    waves: 12,
    gold: 320,
    hpBase: 1.25,
    growth: [1.26, 1.32],
    plots: 18,
    castle: [41, 19],
    paths: [
      [
        [0, 6],
        [8, 6],
        [8, 26],
        [24, 26],
        [24, 20],
        [34, 20],
        [34, 10],
        [41, 10],
        [41, 15],
      ],
      [
        [20, 0],
        [20, 14],
        [24, 14],
        [24, 20],
        [34, 20],
        [34, 10],
        [41, 10],
        [41, 15],
      ],
    ],
    liquid: {
      kind: "ice",
      lake: [14, 18, 3.6, 5],
    },
    village: [26, 22, 33, 28],
    hills: 1.1,
    units: {
      runner: [1, 4, 1.3],
      soldier: [1, 2, 1],
      wraith: [2, 1, 0.8],
      flyer: [3, 1, 0.6],
      knight: [4, 1, 0.6],
      shaman: [5, 1, 0.35],
      brute: [6, 0, 0.5],
      golem: [8, 0, 0.4],
    },
    bosses: {
      "6": 1,
      "12": 2,
    },
  },
  {
    key: "crater",
    name: "Ember Crater",
    theme: "ember",
    waves: 15,
    gold: 380,
    hpBase: 1.35,
    growth: [1.24, 1.275],
    plots: 18,
    castle: [38, 19],
    paths: [
      [
        [0, 10],
        [9, 10],
        [9, 3],
        [18, 3],
        [18, 24],
        [30, 24],
        [30, 8],
        [38, 8],
        [38, 15],
      ],
      [
        [0, 28],
        [24, 28],
        [24, 24],
        [30, 24],
        [30, 8],
        [38, 8],
        [38, 15],
      ],
    ],
    liquid: {
      kind: "lava",
      axis: "x",
      c: (x: number) => 16 + 1.5 * Math.sin(x * .3 + 1),
      w: 1.3,
      maxX: 32,
    },
    village: [10, 20, 16, 25],
    hills: 1.2,
    units: {
      runner: [1, 4, 1.2],
      soldier: [1, 3, 0.9],
      knight: [2, 1, 0.6],
      shaman: [3, 1, 0.3],
      flyer: [3, 1, 0.5],
      wraith: [4, 1, 0.6],
      brute: [5, 0, 0.45],
      golem: [6, 0, 0.4],
    },
    bosses: {
      "5": 1,
      "10": 1,
      "15": 2,
    },
  },
  // Appended, not inserted: the 3.x maps above keep their indices (test/fixtures/maps-3x.json, test/baseline.json).
  {
    key: "fields",
    // Deck centre in painted tiles, radius of the narrow stretch and lateral room per side.
    bridges: [
      { x: 17.3, z: 12.1, radius: 1.9, halfWidth: .55, lead: 1 },
      { x: 34.7, z: 21.8, radius: 2.3, halfWidth: .55, lead: -1 },
    ],
    name: "Millbrook Fields",
    theme: "meadow",
    waves: 8,
    gold: 280, // first pass, before Aldric and the wave tuning (see docs/TUTORIAL.md)
    hpBase: 1,
    growth: [1.18, 1.36],
    plots: 10,
    castle: [44, 17],
    // the grid roads under the painting: only the engine's tile grid reads these
    paths: [
      [[0, 23], [22, 23], [22, 21], [33, 21], [33, 18], [45, 18]],
      [[12, 0], [12, 10], [17, 10], [17, 21], [33, 21], [33, 18], [45, 18]],
    ],
    // Traced from src/art/battle/millbrook-fields.webp, the 4K plate (64 × 36 tiles; the 46 × 32 board starts 9 tiles
    // in and 2 down). The west road (lane 0) and the north road over the brook (lane 1) meet at the Y-junction near
    // (22, 21), then share the road east over the second bridge and off the board. From wave `split`, the north road opens.
    painted: {
      split: 3,
      // Road Editor terrain, encoded as runs of blocked quarter-tile cells.
      blocked: [57,61,142,152,241,245,325,337,425,429,508,521,609,613,692,706,722,724,736,739,793,797,876,890,903,911,920,926,977,981,1060,1073,1086,1096,1104,1113,1162,1166,1244,1257,1263,1269,1270,1280,1288,1300,1346,1350,1429,1440,1446,1465,1472,1487,1530,1534,1614,1623,1628,1649,1656,1672,1714,1720,1800,1805,1812,1833,1840,1857,1898,1906,1995,2017,2024,2041,2083,2092,2179,2201,2210,2226,2269,2278,2316,2320,2362,2384,2397,2410,2455,2463,2500,2505,2546,2568,2584,2595,2641,2649,2684,2689,2715,2718,2730,2750,2770,2779,2827,2835,2868,2872,2897,2903,2914,2930,2955,2964,3013,3021,3079,3086,3099,3114,3139,3148,3198,3206,3261,3270,3283,3297,3324,3333,3384,3390,3443,3452,3468,3481,3508,3517,3570,3573,3625,3634,3652,3664,3693,3702,3807,3816,3838,3847,3877,3886,3948,3949,3989,3998,4023,4029,4062,4071,4131,4135,4171,4180,4246,4256,4315,4321,4355,4362,4431,4442,4499,4507,4539,4544,4615,4627,4685,4693,4716,4718,4724,4726,4800,4813,4870,4879,4898,4903,4984,4999,5056,5065,5080,5087,5169,5188,5242,5251,5262,5271,5355,5377,5428,5437,5443,5453,5540,5566,5614,5623,5625,5635,5726,5751,5800,5817,5912,5937,5986,5998,6097,6122,6172,6180,6283,6308,6358,6362,6470,6493,6659,6678,6849,6862,7035,7047,7221,7232,7406,7417,7591,7603,7776,7790,7961,7977,8146,8161,8331,8346,8351,8352,8515,8530,8535,8540,8701,8714,8720,8727,8887,8898,8904,8913,9074,9083,9088,9098,9260,9267,9272,9284,9448,9451,9457,9470,9641,9656,9825,9841,10011,10026,10197,10210,10383,10395,10568,10580,10754,10764,10939,10949,11124,11134,11309,11318,11493,11504,11678,11689,11863,11875,12047,12061,12232,12249,12417,12440,12602,12630,12788,12818,12974,13005,13159,13191,13345,13378,13531,13564,13721,13750,13911,13935,14101,14120,14289,14305,14475,14490,14662,14675,14848,14859,15033,15044,15218,15229,15403,15413,15588,15594,15773,15775,16152,16154,16334,16338,16515,16523,16698,16708,16882,16893,17067,17078,17252,17264,17437,17451,17622,17637,17807,17824,17991,18011,18176,18197,18361,18383,18548,18568,18734,18753,18921,18938,19108,19124,19139,19142,19294,19309,19321,19326,19341,19350,19481,19494,19504,19510,19522,19536,19667,19679,19688,19694,19704,19722,19852,19863,19872,19876,19887,19907,20037,20048,20056,20058,20070,20092,20222,20233,20254,20277,20408,20417,20437,20461,20592,20602,20621,20645,20777,20787,20805,20829,20962,20971,20990,21013,21146,21156,21174,21196,21331,21342,21359,21379,21393,21395,21516,21527,21545,21562,21574,21582,21700,21712,21730,21744,21756,21768,21885,21896,21916,21925,21940,21952,22070,22080,22095,22105,22124,22136,22254,22264,22275,22289,22308,22320,22440,22448,22454,22472,22483,22486,22494,22502,22626,22632,22634,22652,22666,22672,22681,22683,22811,22832,22850,22858,22997,23011,23035,23044,23183,23191,23221,23229,23368,23370,23407,23413],
      wander: 0.25, // how far ground enemies drift sideways, in tiles (tune in mockups/road-editor.html)
      lanes: [
        [
          [-8.87, 23.05], [-7, 23.1], [-4, 23.05], [-1, 23], [1, 22.9], [3, 22.6], [4, 21.9],
          [5, 21.2], [6, 20.6], [7, 20.2], [8, 19.75], [10, 19.35], [11, 19.4], [12, 19.65],
          [13, 20.45], [14, 20.75], [15, 21.05], [16, 21.35], [17, 21.55], [18.37, 21.43], [20.1, 21.05],
          [22, 21.1], [24.06, 21.13], [25.74, 21.74], [28, 22.1], [30, 22.4], [32, 22.5], [35, 21.75],
          [38, 21], [40, 20.35], [42, 19], [44.22, 17.52], [46, 16.75], [48, 16.3], [50.19, 16.05],
        ],
        [
          [10.3, -2.6], [10.55, -2], [11.65, -1.2], [12.1, -0.4], [12.5, 1.2], [12.6, 2.8], [12.9, 4.4],
          [13.55, 6], [14.6, 7.6], [16.1, 9.2], [16.85, 10.8], [17.35, 12.15], [17.75, 14], [18.4, 15.6],
          [20, 17.2], [21.05, 18.8], [21.4, 20.2], [22, 21.1], [24.06, 21.13], [25.74, 21.74], [28, 22.1],
          [30, 22.4], [32, 22.5], [35, 21.75], [38, 21], [40, 20.35], [42, 19], [44.22, 17.52],
          [46, 16.75], [48, 16.3], [50.19, 16.05],
        ],
      ],
      towerZ: 0, // tiles a tower's foot sits in front of its pad point: these pads are the rings' centres (1-1's sit 0.3 behind)
      // the centres of the painted ovals
      pads: [
        [1.85, 18.2], [10, 23.1], [15.45, 16.5], [9.6, 5.25], [19.9, 8.6], [21.65, 24.5], [27, 14.75],
        [30.3, 25.5], [40.9, 15.75], [44.55, 21.2],
      ],
    },
    liquid: null,
    village: [0, 0, -1, -1], // none
    hills: 0.5,
    // first pass; tune with the bot once Aldric and Militia Call are in
    script: [
      { runner: 5 },
      { runner: 6, soldier: 2 },
      { runner: 7, soldier: 2 },
      { runner: 7, soldier: 3 },
      { runner: 8, soldier: 3 },
      { runner: 8, soldier: 4 },
      { runner: 9, soldier: 4 },
      { runner: 10, soldier: 5 },
    ],
    units: { runner: [1, 0, 0], soldier: [2, 0, 0] },
    bosses: {},
  },
];

export const LIQ = {
  water: {
    color: 4034518,
    emissive: 733013,
    opacity: 0.82,
    bob: 0.045,
    y: 0.55,
    ground: 0.7,
  },
  lava: {
    color: 16738842,
    emissive: 16726528,
    opacity: 1,
    bob: 0.03,
    y: 0.45,
    ground: 0.6,
  },
  bog: {
    color: 5204532,
    emissive: 1187850,
    opacity: 0.92,
    bob: 0.02,
    y: 0.5,
    ground: 0.65,
  },
  ice: {
    color: 13627130,
    emissive: 2771546,
    opacity: 0.95,
    bob: 0,
    y: 0.6,
    ground: 0.75,
  },
};
