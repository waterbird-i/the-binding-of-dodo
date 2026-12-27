'use strict';
// A spread has a paper tint, a silhouette colour and two printing inks.
const FLOOR_THEMES = [
  ['墨水涨潮了', '#ead6ac', '#243b46', '#578985', '#dc5834'],
  ['雨伞码头',   '#c6dcd3', '#223d52', '#397888', '#ed8350'],
  ['风筝坡',     '#e6ddac', '#314737', '#789251', '#ce4835'],
  ['断桥渡口',   '#e9c5a1', '#463242', '#994f46', '#ed9142'],
  ['漂流瓶海',   '#b8dbd5', '#173c49', '#2b8882', '#e39d52'],
  ['守夜灯塔',   '#c3ccde', '#243153', '#556c98', '#faab4e'],
  ['退信温室',   '#e9c0b5', '#543041', '#ac5360', '#eda040'],
  ['章鱼印坊',   '#d5c4db', '#382a50', '#825d90', '#eb654f'],
  ['焚信车站',   '#e6b79a', '#3f2930', '#9e4230', '#ed782e'],
  ['云上邮路',   '#deebe0', '#304961', '#6598a4', '#e6a140'],
  ['金箔钟楼',   '#f0d18c', '#4a322c', '#a37030', '#c14a2f'],
  ['蓝鲸城',     '#b5cede', '#172d4b', '#415f8f', '#efa65c'],
].map(([name, floor, wall, wash, accent]) => ({name, floor, wall, wash, accent}));

const PAL = {
  outline:'#231e29', backdrop:'#18242d', blood:'#894037', bloodDark:'#622932',
  tear:'#54b5c2', tearOutline:'#214754', ...FLOOR_THEMES[0],
};
let THEME_DEPTH = 1;
function applyFloorTheme(depth) {
  THEME_DEPTH = clamp(depth, 1, FLOOR_THEMES.length);
  Object.assign(PAL, FLOOR_THEMES[THEME_DEPTH - 1]);
}

// Room art uses a private stream. Revisiting a room reuses the same page.
function buildRoomBase(room) {
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  Tidebook.bake(c.getContext('2d'), mulberry32(room.seed), room);
  room._base = c;
  return c;
}

const drawRock = Tidebook.rock;
const drawDoor = Tidebook.door;

const DOOR_POS = {
  N: { x: W / 2, y: FLOOR_Y, rot: 0 },
  S: { x: W / 2, y: FLOOR_Y + FLOOR_H, rot: Math.PI },
  W: { x: FLOOR_X, y: H / 2, rot: -Math.PI / 2 },
  E: { x: FLOOR_X + FLOOR_W, y: H / 2, rot: Math.PI / 2 },
};
// five-point star on the treasure door panels
function traceStar(g, x, y, r) {
  g.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i / 10) * TAU;
    const rr = i % 2 === 0 ? r : r * 0.45;
    const px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr;
    if (i === 0) g.moveTo(px, py); else g.lineTo(px, py);
  }
  g.closePath();
}

// blood stains on floor
function drawStain(g, s) {
  g.save();
  g.globalAlpha = 0.46;
  g.fillStyle = s.color || PAL.blood;
  const rng = mulberry32(s.seed);
  for (let i = 0; i < 5; i++) {
    g.beginPath();
    g.ellipse(s.x + (rng() - 0.5) * s.r * 1.6, s.y + (rng() - 0.5) * s.r * 1.2,
      s.r * (0.25 + rng() * 0.45), s.r * (0.2 + rng() * 0.35), rng() * TAU, 0, TAU);
    g.fill();
  }
  g.restore();
}

