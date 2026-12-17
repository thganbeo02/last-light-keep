export const SPELLS = {
  militia: {
    name: "Militia Call",
    cd: 20,
    r: 2.5,
    col: 0x4ad05a,
    desc: "Two militiamen rise on the road and block for 12 s.",
    icon: "<path d=\"M6 21V9M3 9h6M3 5v4M6 5v4M9 5v4\"/><path d=\"M14 21v-6l3-3 3 3v6\"/><circle cx=\"17\" cy=\"8\" r=\"2.5\"/>",
  },
  catapult: {
    name: "Catapult Barrage",
    cd: 45,
    r: 2,
    col: 0xe04a3a,
    desc: "After 3 s, five boulders land in the marked area: 60 damage each and a short stun.",
    icon: "<circle cx=\"17\" cy=\"16\" r=\"4\"/><path d=\"M3 20c2-9 7-13 13-13\"/><path d=\"M13 4l3 3-3 3\"/>",
  },
  nova: {
    name: "Frost Nova",
    cd: 60,
    r: 2.5,
    col: 0x7ad8ff,
    desc: "Freezes ground enemies in the marked area for 2.5 s. Bosses are slowed instead.",
    icon: "<path d=\"M12 2v20M3.3 7l17.4 10M3.3 17L20.7 7M9 4l3 2 3-2M9 20l3-2 3 2\"/><circle cx=\"12\" cy=\"12\" r=\"3\"/>",
  },
};

export const MILITIA = {
  n: 2,
  unit: "militia",
  hp: 50,
  dmg: 4,
  rate: 1,
  armor: 0,
  mr: 0,
  resp: 99,
  rad: SPELLS.militia.r,
};
