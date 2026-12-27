'use strict';
// Dodo 镇邮局。轮廓、阴影和纸面分开印，所有 Path2D 只使用固定笔画。
const POST_INK = {
  ink: '#231f2b', blue: '#294450', sea: '#3e8281', paper: '#fff3cf', gold: '#f6b742',
  red: '#dd4933', sky: '#90d8df', rust: '#9f4130',
};

function drawHeartShape(g, x, y, s, fill, outline) {
  const {pose, path} = Sketch;
  pose(g, x, y);
  g.scale(s / 20, s / 20);
  path(g, 'M0 12Q-12 2 -10 -6Q-7 -15 0 -7Q8 -15 10 -5Q11 2 0 12Z',
    fill, outline ? 2.7 : 0, outline);
  if (fill && s > 8) {
    path(g, 'M-1 9Q5 0 9 -3Q8 3 0 10Z', '#21183752');
    path(g, 'M-7 -3Q-7 -7 -4 -7', null, 2, '#fff8dec2');
  }
  g.restore();
}

// The same embossed pennant appears on the shop tickets and loose change.
function drawPostCoin(g, x, y, scale) {
  const {pose, path, dot} = Sketch;
  const {gold, paper, rust} = POST_INK;
  pose(g, x, y, -0.16);
  g.scale(scale, scale);
  dot(g,0,0,11.2,11.6);
  dot(g,0,0,9.1,9.4,rust);
  dot(g,0,-1.2,9,8.5,gold);
  path(g,'M-7 -3Q-5 -9 2 -8M5 5L7 3',null,1.7,paper);
  path(g,'M-4 -4L5 -2L-1 1L-3 5Z',rust,1.4);
  path(g,'M-3 -3L3 -2L-1 0Z',paper);
  g.restore();
}

function drawPostCell(g, color) {
  const {path} = Sketch;
  path(g,'M-3 -8V-13H3L4 -8Z','#b0b697',2);
  path(g,'M-7 -9L7 -10L8 10L-7 11Z',color,2.5);
  path(g,'M-6 -6L-6 -8L6 -9L6 -6Z','#f9d67c');
  path(g,'M2 -6L-5 3L-1 3L-2 9L5 -1H1Z','#ffdf48',1.25);
}

// An unopened ink bottle has a red wick. A burning one gains a white fuse star.
function drawInkBomb(g, burn, t, blink, color) {
  const {path, dot, pose} = Sketch;
  const {paper, gold, red, blue} = POST_INK;
  const lit = burn != null;
  const x = lit ? 4 + 5 * burn : 7;
  const y = lit ? -14 - 6 * burn : -16;
  g.beginPath(); g.moveTo(1,-9); g.quadraticCurveTo(x + 4,-11,x,y);
  g.lineWidth = 4; g.strokeStyle = '#241f2a'; g.stroke();
  g.lineWidth = 1.8; g.strokeStyle = gold; g.stroke();
  path(g,'M-3 -7L-2 -12L6 -11L5 -6Z',gold,2);
  const body = 'M-3 -8Q6 -10 10 -3Q16 10 3 13Q-10 15 -12 5Q-13 -4 -3 -8Z';
  path(g,body,paper,4,paper);
  path(g,body,blink ? red : color || blue,2.7);
  path(g,'M-8 0Q-7 -4 -3 -4',null,2.3,paper);
  path(g,'M-4 9L-1 11M0 8L3 10M4 7L6 8',null,1,'#fcdb9588');
  if (lit) {
    path(g,'M1 -5L4 -4L2 3H0Z',paper);
    dot(g,1,5.5,1.55,1.55,paper);
    pose(g,x,y,t * 4);
    const pulse = 1 + 0.18 * Math.cos(t * 41);
    g.scale(pulse,pulse);
    path(g,'M0 -8L2 -2L7 0L2 2L0 7L-2 2L-7 0L-2 -2Z',gold,1.7,red);
    dot(g,0,0,2.7,2.7,paper);
    g.restore();
  } else dot(g,x,y,2.5,2.5,red);
}

function drawPickup(g, p) {
  const {pose, path, shadow, dot} = Sketch;
  const {ink, paper, sea, red, gold} = POST_INK;
  const bob = Math.sin(p.anim * 4) * 2;
  pose(g,p.x,p.y);
  shadow(g,0,12,p.kind === 'chest' ? 17 : 10);
  g.translate(0,bob);
  switch (p.kind) {
    case 'heart':
    case 'halfheart':
    case 'soulheart': {
      const soul = p.kind === 'soulheart';
      if (soul) dot(g,0,0,14+bob,14+bob,'#6bd8ff52');
      drawHeartShape(g,0,0,18,paper,paper);
      drawHeartShape(g,0,0,16,soul ? '#76b9eb' : red,ink);
      if (p.kind === 'halfheart') {
        path(g,'M0 -5Q6 -12 8 -4Q9 1 0 9L-1 3L2 0L-1 -2Z','#f1dec1',1.6);
      }
      if (soul) path(g,'M6 -12L7 -8L11 -7L7 -6L6 -2L5 -6L1 -7L5 -8Z',paper);
      break;
    }
    case 'coin':
      drawPostCoin(g,0,0,0.98);
      break;
    case 'chest':
      // A travelling mail trunk with brass fittings, a red strap and hanging lock.
      path(g,'M-16 -5L15 -8L16 9L-14 12Z',sea,2.6);
      path(g,'M-16 -4Q-17 -14 -9 -14L10 -15Q16 -15 16 -8L16 -5L-16 -1Z','#467176',2.5);
      path(g,'M-14 -9L-12 -12L-2 -13M-12 2L-11 7M12 0V6',null,1.3,paper);
      path(g,'M-6 -13L-1 -14L2 10L-3 11Z',red,1.5);
      path(g,'M-16 -5L16 -8L16 -4L-16 -1ZM-5 -5L4 -6L4 2L-3 4Z',gold,1.7);
      dot(g,0,-1,1.4,1.7);
      break;
    case 'bomb':
      g.scale(0.79,0.79);
      drawInkBomb(g,null);
      break;
    case 'battery':
      g.rotate(0.14);
      drawPostCell(g,sea);
      break;
    case 'soulflame':
      g.scale(1,1 + 0.07*Math.sin(p.anim*9));
      path(g,'M-2 -16Q7 -9 5 -3L9 -6Q13 11 0 12Q-12 11 -9 0L-6 3Q-1 -3 -2 -16Z','#548ada',2.3);
      path(g,'M0 -6Q10 6 0 10Q-7 7 0 -6Z','#a4f2ee');
      dot(g,0,5,2.6,4,paper);
      break;
  }
  g.restore();
}

function drawLiveBomb(g, b) {
  const panic = b.t < 0.6;
  const blink = panic && Math.floor(b.t * 12) % 2 === 0;
  Sketch.pose(g,b.x,b.y);
  Sketch.shadow(g,0,12,13);
  const pulse = 1 + Math.sin(b.anim * (panic ? 22 : 9)) * 0.05;
  g.scale(pulse,pulse);
  drawInkBomb(g,clamp(b.t / b.maxT,0,1),b.anim,blink);
  g.restore();
}

function drawPedestal(g, it) {
  const {path, dot, pose, shadow} = Sketch;
  const {blue, paper, gold, red} = POST_INK;
  pose(g,it.x,it.y);
  shadow(g,0,17,23);
  // A stack of undelivered envelopes sealed with wax.
  path(g,'M-18 6L15 3L20 14L-17 18Z','#bd8451',2.5);
  path(g,'M-18 6L15 3L18 11L-18 14Z',paper,1.8);
  path(g,'M-13 11L-5 10M5 8L16 7M0 15L14 14',null,1.1,'#76553d');
  path(g,'M-19 9L-13 -1L14 -2L19 6Z',blue,2.5);
  path(g,'M-15 1L11 -1L0 6Z',paper);
  dot(g,0,7,5,4);
  dot(g,0,7,4,3,it.devilPrice ? '#8e2534' : red);
  dot(g,-1,6,1.8,0.9,gold,-0.4);
  if (!it.taken && it.def) {
    const bob = Math.sin(it.anim * 3) * 3;
    g.translate(0,-21+bob);
    g.scale(1.19,1.19);
    drawItemIcon(g,0,0,it.def);
  }
  g.restore();
}

function drawShopWare(g, w, coins) {
  if (w.kind === 'item' || w.kind === 'active') drawPedestal(g,w);
  else if (!w.taken) drawPickup(g,w);
  if (w.taken) return;
  const {pose, path} = Sketch;
  const {paper, ink, blue} = POST_INK;
  const can = coins >= w.price;
  pose(g,w.x,w.y+34,-0.04);
  g.font = 'bold 15px ' + UI_SANS;
  // Give the paper tag enough space for two digits at touch font sizes.
  const k = Math.max(1,(g.measureText(String(w.price)).width + 4)/24);
  g.save(); g.scale(k,Math.max(1,UIK*0.87));
  path(g,'M-26 0L-19 -11L24 -10L22 -5L25 -2L23 2L25 9L-19 11Z',paper,2.1,ink);
  path(g,'M-4 -7V-5M-4 -2V0M-4 3V6',null,1.2,'#96765a');
  g.restore();
  drawPostCoin(g,-14*k,0,0.67);
  g.fillStyle = can ? blue : '#b8281b';
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(String(w.price),9*k,1);
  g.restore();
}

// info card pinned to the object's top-left: name, effect and price.
// tips = { name, desc, price?, x, y }; wares carry a price, free pickups
// (hearts/coins/chests) show "碰撞获取" instead.
function drawItemTooltip(g, t, coins) {
  const action = t.priceLabel != null ? t.priceLabel
    : (t.price != null ? '价格　' + t.price + ' 金币' : '碰撞获取');
  g.save();
  g.font = 'bold 16px ' + UI_SANS;
  const wName = g.measureText(t.name).width;
  g.font = '13px ' + UI_SANS;
  const wDesc = g.measureText(t.desc).width;
  const wPrice = g.measureText(action).width;
  const pw = Math.max(wName, wDesc, wPrice) + 28;
  // The card's box is sized from measured text, so it has to grow with the font
  // scale too — otherwise the three lines collide on a phone (UIK > 1).
  const ph = 76 * UIK;
  const pad = 14;
  const ly1 = ph * 0.24, ly2 = ph * 0.53, ly3 = ph * 0.79;
  // anchor: card sits to the upper-left of the object
  const px = clamp(t.x - pw - 18, 8, W - pw - 8);
  const py = clamp(t.y - ph - 26, 8, H - ph - 8);
  Tidebook.panel(g, px, py, pw, ph);
  g.textAlign = 'left'; g.textBaseline = 'middle';
  g.font = 'bold 16px ' + UI_SANS;
  g.fillStyle = '#ffdb78';
  g.fillText(t.name, px + pad, py + ly1);
  g.font = '13px ' + UI_SANS;
  g.fillStyle = '#fff3dc';
  g.fillText(t.desc, px + pad, py + ly2);
  const affordable = t.priceLabel != null ? t.can !== false
    : (t.price == null || coins >= t.price);
  g.fillStyle = affordable ? '#a6e5b3' : '#ff9883';
  g.fillText(action, px + pad, py + ly3);
  g.restore();
}

// A red wax seal pierced by seven fountain-pen nibs.
function drawSpikeBed(g, x, y, anim) {
  const {pose, shadow, path, dot} = Sketch;
  const {red, gold, paper, ink, blue} = POST_INK;
  pose(g,x,y);
  shadow(g,0,14,52);
  path(g,'M-45 8Q-54 3 -40 -3L-28 -10L-16 -8Q-2 -18 8 -10L30 -9L33 -3Q49 -5 46 9Q54 15 33 20L15 19Q6 26 -7 21L-30 22L-32 18Q-51 19 -45 8Z','#952b38',2.7);
  dot(g,0,5,44,14,red);
  dot(g,0,6,38,10,ink);
  path(g,'M-39 12L-24 16M-18 17L-12 17M28 16L42 12',null,1.4,'#ff9a62');
  for (const i of [0,2,4,6,1,3,5]) {
    pose(g,-36+i*12,(i%2)*7-2,(i-3)*0.065);
    path(g,'M-6 10L-7 2L0 -17L7 3L5 10Z',paper,2);
    path(g,'M0 -13L5 3L3 8H0Z','#79a3a7');
    path(g,'M0 -15V0M-5 6H4', null,1.3,blue);
    dot(g,0,0,1.7,2);
    path(g,'M-6 6L5 6L5 10L-6 10Z',gold,1.2);
    if (Math.sin(anim*2+i) > 0.86)
      path(g,'M0 -23L1 -17L5 -16L1 -15L0 -10L-1 -15L-5 -16L-1 -17Z','#ffffe3');
    g.restore();
  }
  drawHeartShape(g,0,19,11,gold,ink);
  g.restore();
}

// A horned postmaster in an oilskin cape guards an envelope with a broken seal.
function drawDevilStatue(g, x, y, anim) {
  const {pose, shadow, path, dot} = Sketch;
  const {paper, ink, gold, red, blue, rust} = POST_INK;
  pose(g,x,y);
  shadow(g,0,34,53);
  path(g,'M-36 28L-27 20H28L37 33L30 40L-34 39Z',rust,3);
  path(g,'M-31 33L31 34M-29 36L-15 36',null,1.6,gold);
  for (const s of [-1,1]) {
    pose(g,0,0); g.scale(s,1);
    path(g,'M7 -26Q28 -33 25 -58Q20 -42 1 -40Z',paper,2.7);
    path(g,'M15 -32L12 -41M19 -37L17 -44M21 -43L20 -46',null,1.3,rust);
    path(g,'M9 -5L42 -19L38 -7L32 -3L39 -4L32 6L21 14Z',rust,2.4);
    path(g,'M39 -14L23 -4M33 0L24 5',null,1.5,gold);
    pose(g,52,25,s*0.06);
    path(g,'M-8 6L-5 2L-4 -17L5 -17L5 2L9 6Z',paper,2.2);
    path(g,'M-5 -16Q0 -22 6 -16L5 -8L2 -13L-1 -6L-3 -12L-5 -13Z',red,1.3);
    g.translate(0,-19);
    g.scale(1,1 + Math.sin(anim*8+s)*0.18);
    dot(g,0,-5,11,14,'#ee6a272e');
    path(g,'M0 1Q-8 -1 1 -14Q1 -9 4 -7Q8 0 0 1Z',gold,1.2,rust);
    dot(g,0,-3,2.3,4,paper);
    g.restore(); g.restore();
  }
  path(g,'M-31 29L-23 -7L-14 -28L14 -27L23 -9L32 29L13 33L0 29L-16 33Z',blue,3);
  path(g,'M-23 -11L-9 22L-2 8L0 22L19 -15L9 0L-11 -1Z',ink);
  path(g,'M-19 -11L-13 5L0 18L14 4L20 -12Z',red,2);
  path(g,'M-22 -16L-16 -31Q2 -46 19 -29L21 -16L13 -6L-1 1L-14 -6Z',ink,2.1);
  path(g,'M-23 -23L-26 -33L-4 -42L21 -38L24 -30L19 -24Z',blue,2.5);
  path(g,'M-23 -24L23 -29Q10 -18 -23 -20Z',red,2);
  path(g,'M-7 -35L5 -36L6 -29L-6 -28ZM-6 -35L0 -31L5 -36',gold,1.3);
  path(g,'M-13 -16L-3 -13Q-11 -6 -13 -16ZM13 -16L3 -13Q11 -6 13 -16Z',Math.sin(anim*5)>0.52 ? gold : '#ff5737');
  path(g,'M-4 -11L4 -11L0 -4Z',gold,1);
  path(g,'M-20 9L18 6L19 25L-19 27Z',paper,2.4);
  path(g,'M-18 25L-7 16M17 23L5 15M-19 10L0 19L17 7',null,1.8,rust);
  dot(g,0,18,6,5.5);
  dot(g,0,18,5,4.6,red);
  path(g,'M1 13L-2 18H2L-1 23',null,1.4,ink);
  path(g,'M-23 8L-15 12L-21 17L-25 16ZM25 5L15 11L21 15L25 13Z',paper,2);
  g.restore();
}

// Keep the perforated edge and the two-colour print inside the pause grid's
// 38-unit spacing. The miniature postmark sits behind the vignette.
const STAMP_EDGE = 'M-17 -17h4q2 4 4 0h4q2 4 4 0h4q2 4 4 0h4q2 4 4 0h2' +
  'v4q-4 2 0 4v4q-4 2 0 4v4q-4 2 0 4v4q-4 2 0 4v2' +
  'h-4q-2 -4 -4 0h-4q-2 -4 -4 0h-4q-2 -4 -4 0h-4q-2 -4 -4 0h-2' +
  'v-4q4 -2 0 -4v-4q4 -2 0 -4v-4q4 -2 0 -4v-4q4 -2 0 -4Z';

function drawItemIcon(g, x, y, def) {
  const {pose, path, dot} = Sketch;
  const {ink, paper, gold, red, sea, blue, sky, rust} = POST_INK;
  const {tint, id} = def;
  const frame = def.active ? rust : sea;
  pose(g,x,y,def.active ? 0.045 : -0.04);
  path(g,STAMP_EDGE,paper,1.65);
  path(g,'M-13 -13L13 -13L13 13L-13 13Z',def.active ? '#f4bc89' : '#b7d9c3',1.35,frame);
  path(g,'M-12 -3L-3 -12M-12 -7L-7 -12M-12 -11L-11 -12M5 12L12 5M9 12L12 9',null,1,frame);
  dot(g,0,0,11.7,12.2,'#fff5d4');
  path(g,'M-13 8Q-10 6 -6 8T2 8M-13 11Q-10 9 -6 11T2 11',null,1.1,frame);
  path(g,'M7 -13L13 -13L13 -6Z',def.active ? blue : red);
  g.scale(0.88,0.88);
  switch (def.icon) {
    case 'onion':
      path(g,'M-1 -12Q-4 -4 -10 -2Q-14 9 -3 11H5Q16 7 10 -4L3 -9L3 -14Z','#e6b5d8',2.5);
      path(g,'M-2 -8Q-11 2 -4 8M1 -7Q8 4 3 9M0 -9L-4 -13',null,1.8,'#825370');
      dot(g,-6,0,1.8,2.5,paper);
      break;
    case 'pepper':
      path(g,'M-10 11Q-2 5 -4 -4Q0 -14 10 -6Q13 7 -10 11Z',red,2.6);
      path(g,'M-3 -6L1 -11L6 -11L8 -14L10 -13L8 -9L11 -5L5 -7L2 -4Z',sea,1.8);
      path(g,'M0 -3Q1 2 -1 4',null,2,paper);
      break;
    case 'coffee':
      path(g,'M7 -5Q19 -5 10 5L6 6',null,3);
      path(g,'M-11 -6L8 -6L7 9L-7 11Z',paper,2.7);
      dot(g,-1.5,-6,9.3,3);
      dot(g,-1.5,-5,7.1,1.4,rust);
      path(g,'M-5 -10L-7 -13M0 -10L2 -13M-9 4L7 2',null,2.5,red);
      break;
    case 'lens':
      path(g,'M3 3L11 11',null,6);
      path(g,'M5 5L11 11',null,2.6,rust);
      dot(g,-3,-3,10,10); dot(g,-3,-3,7.6,7.6,tint || sky);
      path(g,'M-9 -3L-4 -9M-6 0L-3 -4',null,2,paper);
      break;
    case 'heart':
      drawHeartShape(g,0,0,23,tint || red,ink);
      break;
    case 'feather': {
      const count = id === 'quad_feather' ? 4 : id === 'twin_feather' ? 2 : 3;
      for (let i = 0; i < count; i++) {
        pose(g,0,8,(i - (count-1)/2)*0.57);
        path(g,'M0 3V-3Q-8 -11 0 -21Q6 -20 4 -13L2 -10L4 -11L1 -3Z',tint || paper,2);
        path(g,'M0 -3L1 -13',null,1.1,blue);
        g.restore();
      }
      break;
    }
    case 'magnet':
      path(g,'M-11 9V0Q-11 -12 0 -12Q11 -12 11 0V9H4V-1Q0 -8 -4 -1V9Z',tint || red,2.4);
      path(g,'M-11 4H-4V10H-11ZM4 4H11V10H4Z',paper,2);
      break;
    case 'needle':
      path(g,'M-13 13L5 -10Q14 -17 11 -6L7 -4Z',paper,2);
      path(g,'M7 -8Q15 -6 9 2Q3 10 9 12',null,2,red);
      break;
    case 'bigtear':
    case 'blooddrop':
      path(g,'M0 -14Q5 -8 9 0Q13 12 0 13Q-12 12 -10 2Q-9 -4 0 -14Z',tint || (def.icon === 'bigtear' ? sky : red),2.5);
      path(g,'M-6 3L-3 -3',null,2.8,paper);
      if (def.icon === 'bigtear') path(g,'M-5 8Q0 10 4 6',null,1.7,blue);
      break;
    case 'crown':
      path(g,'M-10 10L-13 -7L-5 -1L0 -12L6 -1L13 -8L10 10Z',tint || gold,2.3);
      path(g,'M-10 6L9 5',null,1.75);
      dot(g,0,1,2.3,2.6,red);
      break;
    case 'halo':
      g.rotate(-0.25);
      path(g,'M-11 0C-11 -8 11 -8 11 0C11 8 -11 8 -11 0Z',null,7);
      path(g,'M-11 0C-11 -8 11 -8 11 0C11 8 -11 8 -11 0Z',null,3.5,tint || gold);
      path(g,'M-5 -10L-7 -13M0 -11V-14M5 -10L7 -13',null,1.8,rust);
      break;
    case 'brim':
      path(g,'M-12 -9Q0 -15 11 -10Q16 7 -4 4Q-14 5 -12 -9Z',rust,2.6);
      path(g,'M-9 -9L-6 -3L-3 -9L1 -4L4 -9L7 -4L10 -10Z',paper);
      path(g,'M-4 0L4 -1L5 13L-4 13Z',red,1.5);
      path(g,'M0 1V12',null,2,paper);
      break;
    case 'bomb':
      g.scale(0.84,0.84);
      drawInkBomb(g,null,0,false,tint);
      break;
    case 'ball':
      dot(g,0,0,12,12); dot(g,0,0,9.7,9.7,tint || '#70c8ac');
      path(g,'M-3 -10Q9 -1 -3 10M-10 1Q0 -6 10 2',null,2,blue);
      dot(g,-4,-5,2,2,paper);
      break;
    case 'flask':
      path(g,'M-5 -12H5V-5L11 7L8 11H-9L-11 7L-4 -5Z',paper,2.5);
      path(g,'M-6 0Q-1 3 6 -1L9 8H-9Z',tint || sea,1.4);
      path(g,'M-6 -10H6',null,2.3,rust);
      dot(g,-3,4,1.8,1.8,paper); dot(g,3,2,1.3,1.3,paper);
      break;
    case 'ice':
      for (let i = 0; i < 6; i++) {
        g.rotate(TAU/6);
        path(g,'M0 0V-13M-4 -11L0 -7L4 -11',null,4,blue);
        path(g,'M0 0V-13M-4 -11L0 -7L4 -11',null,1.9,sky);
      }
      dot(g,0,0,3.3,3.3,paper);
      break;
    case 'clover':
      path(g,'M-8 11L0 1',null,3);
      for (let i = 0; i < 4; i++) {
        g.rotate(TAU/4);
        path(g,'M0 0Q-12 -12 0 -11Q11 -14 0 0Z','#83a742',2);
      }
      break;
    case 'tooth':
      path(g,'M-11 -6Q-11 -14 0 -10Q14 -15 10 0L5 12L0 5L-5 12Z',tint || paper,2.6);
      path(g,'M-5 -9Q-2 -5 2 -6M4 6L7 -2',null,1.7,'#835f4d');
      break;
    case 'orbit':
      g.rotate(-0.4);
      path(g,'M-13 0C-13 -9 13 -9 13 0C13 9 -13 9 -13 0Z',null,2.4);
      dot(g,0,0,7,7); dot(g,0,0,5,5,tint || sky);
      dot(g,12,1,3.4,3.4,rust); dot(g,-12,-1,3,3,blue);
      break;
    case 'baby':
      path(g,'M-11 -4Q-11 -10 1 -9Q12 -10 11 2Q11 11 0 11Q-12 10 -11 -4Z',tint || paper,2.4);
      path(g,'M-2 -9Q-3 -14 4 -12M-4 4Q-1 8 4 4',null,2.3);
      dot(g,-5,-2,1.8,3); dot(g,5,-2,1.8,3);
      break;
    case 'spike':
    case 'gear':
      for (let i = 0; i < 8; i++) {
        g.rotate(TAU/8);
        path(g,def.icon === 'gear' ? 'M-3 -7V-13H3V-7' : 'M-3 -8L0 -14L3 -8',paper,2);
      }
      dot(g,0,0,10,10); dot(g,0,0,7.8,7.8,def.icon === 'gear' ? '#c67b42' : '#b9c5bc');
      dot(g,0,0,3.4,3.4);
      break;
    case 'bloodbag':
      path(g,'M-9 -10L9 -10L8 7L1 12L-8 8Z',paper,2.4);
      path(g,'M-7 -3L7 -4L6 6L0 9L-6 6Z',red);
      path(g,'M-5 -13H5M0 -13V-9',null,2);
      path(g,'M-3 2H3M0 -1V5',null,2,paper);
      break;
    case 'mushroom':
      path(g,'M-4 -4L-6 10Q0 14 6 10L4 -4Z',paper,2.6);
      path(g,'M-13 0Q-10 -14 1 -12Q10 -12 13 0Q0 4 -13 0Z',tint || red,2.4);
      dot(g,-5,-4,2,2,paper); dot(g,3,-7,2.7,2.7,paper);
      break;
    case 'star':
      path(g,'M1 -14L4 -4L14 -3L6 3L8 12L0 7L-10 12L-6 2L-13 -5L-4 -5Z',gold,2.4);
      path(g,'M1 -8L0 1L-7 7',null,1.8,paper);
      break;
    case 'iron':
      path(g,'M-13 6L-8 -7L11 -9L13 2L8 9L-10 10Z',tint || '#9aa6a3',2.4);
      path(g,'M-12 6L8 4L11 -8M8 4L8 8',null,1.9);
      path(g,'M-7 -3L3 -5',null,2,paper);
      break;
    case 'pill':
      g.rotate(-0.62);
      path(g,'M-7 7V-7C-7 -16 7 -16 7 -7V7C7 16 -7 16 -7 7Z',paper,2.7);
      path(g,'M-7 0V-7C-7 -16 7 -16 7 -7V0Z',tint,2.4);
      path(g,'M-3 -8L-3 -5',null,2,paper);
      break;
    case 'eye':
      path(g,'M-14 0Q-2 -18 14 -1Q2 17 -14 0Z',paper,2.6);
      dot(g,0,0,6,7,tint);
      dot(g,0,0,id === 'wide_pupil' ? 4 : 2,4.3);
      dot(g,-3,-3,1.6,1.6,paper);
      break;
    case 'bolt':
      path(g,'M4 -14L-10 3L-1 2L-4 14L10 -3L1 -2Z',gold,2.5);
      break;
    case 'book':
      path(g,'M-11 -9L8 -12L11 8L-8 12Z',tint,2.7);
      path(g,'M-6 -10L-3 11M-7 9L8 6',null,1.7,gold);
      path(g,'M2 -7L4 -3L8 -2L4 0L3 4L1 0L-3 -1L1 -3Z',paper,1.4);
      break;
    case 'horn':
      path(g,'M-10 11Q-13 -4 9 -13Q1 -2 6 10Z',tint || rust,2.7);
      path(g,'M-8 4L3 5M-6 -2L2 0M-1 -6L3 -5',null,1.6,gold);
      break;
    case 'wing':
      for (const s of [-1,1]) {
        pose(g,0,0); g.scale(s,1);
        path(g,'M0 9Q-1 -5 13 -11L11 -3L13 -4L9 3L12 2L4 10Z',tint || paper,2.1);
        path(g,'M3 5L8 -3',null,1.6,blue);
        g.restore();
      }
      break;
    case 'skull': {
      const cat = id === 'dead_cat';
      const eyes = cat ? gold : ink;
      if (cat) path(g,'M-10 0L-11 -13L1 -6L10 -13L10 1Z',ink,2);
      path(g,'M-6 10L-7 6Q-14 1 -10 -6Q-5 -15 6 -10Q17 -3 7 5L6 10Z',tint || paper,2.4);
      dot(g,-4,-2,2.8,3.5,eyes); dot(g,4,-2,2.8,3.5,eyes);
      path(g,'M-2 7V10M2 7V10',null,1.6,eyes);
      break;
    }
    case 'candle':
      path(g,'M-6 10L-5 -3L5 -4L6 10Z',paper,2.4);
      path(g,'M-10 11L10 10',null,3);
      path(g,'M0 -3Q-7 -5 2 -14Q9 -7 0 -3Z',tint || gold,2);
      break;
    case 'spider':
      for (const s of [-1,1]) {
        pose(g,0,0); g.scale(s,1);
        path(g,'M4 -3L9 -9L13 -5M4 0L10 -2L14 3M4 3L10 4L12 9M3 5L8 8L7 12',null,2.3);
        g.restore();
      }
      dot(g,0,1,8,9);dot(g,0,2,6,6.5,tint || blue);
      dot(g,0,-6,5,5);dot(g,-2,-7,1.4,2,gold);dot(g,2,-7,1.4,2,gold);
      break;
    case 'meat':
      path(g,'M-10 4Q-9 -12 3 -11Q16 -9 11 3Q8 14 -7 9Z','#bd5442',2.4);
      dot(g,4,-2,4.4,5,paper);dot(g,4,-2,1.4,1.4,rust);
      path(g,'M-6 3L-12 7L-9 12L-4 7Z',paper,2);
      break;
    case 'key':
      if (id === 'lucky_penny') drawPostCoin(g,0,0,1.16);
      else {
        g.rotate(0.56);
        path(g,'M0 -1V12L6 12M0 7H5',null,6);
        path(g,'M0 -1V12L6 12M0 7H5',null,3,gold);
        dot(g,0,-6,7.5,7.5);dot(g,0,-6,5.4,5.4,gold);dot(g,0,-6,2.7,2.7);
      }
      break;
    case 'battery':
      drawPostCell(g,sea);
      break;
    case 'cloak':
      path(g,'M-12 12Q-9 -11 0 -13Q10 -9 12 12Q0 6 -12 12Z',tint || blue,2.4);
      dot(g,0,-4,6,5);
      dot(g,-2,-4,1.3,2,paper);dot(g,2,-4,1.3,2,paper);
      path(g,'M-7 1L0 5L7 1',null,2,red);
      break;
    case 'poop':
      path(g,'M-11 9Q-15 3 -8 1Q-11 -3 -5 -5Q0 -7 -3 -13Q7 -13 7 -5Q12 -2 9 2Q16 5 10 10Z','#996445',2.4);
      path(g,'M-8 1L2 2M-5 -5L2 -4M-6 6L-3 6',null,1.8);
      break;
    case 'dice':
      g.rotate(0.16);
      path(g,'M-10 -10L8 -11L11 -7L10 10L-9 11L-11 8Z',tint || paper,2.5);
      for (const s of [-5,5]) {
        dot(g,s,-5,2,2); dot(g,s,5,2,2);
      }
      if (def.active) {
        dot(g,-5,0,2,2);dot(g,5,0,2,2);
      } else dot(g,0,0,2.4,2.4,red);
      break;
    case 'moon':
      path(g,'M5 -12Q-2 -5 2 2Q6 7 12 5Q6 15 -6 10Q-15 5 -10 -6Q-4 -14 5 -12Z',tint || sky,2.4);
      path(g,'M9 -11L10 -7L14 -6L10 -5L9 -1L8 -5L4 -6L8 -7Z',rust);
      break;
    case 'sun':
      for (let i = 0; i < 8; i++) {
        g.rotate(TAU/8);path(g,'M0 -10V-14',null,2.8,rust);
      }
      dot(g,0,0,9,9);dot(g,0,0,7,7,gold);dot(g,-3,-3,2,2,paper);
      break;
    case 'cross':
      path(g,'M-4 -13L4 -13L4 -7L11 -7L11 0L4 0L3 13L-4 13V1L-11 1V-6L-4 -6Z',gold,2.3);
      dot(g,0,-3,2.5,2.5,red);
      break;
    case 'bandage':
      if (id === 'the_wafer') {
        dot(g,0,0,12,12);dot(g,0,0,10,10,paper);
        path(g,'M-5 0H5M0 -6V6',null,3.2,rust);
      } else {
        g.rotate(-0.55);
        path(g,'M-9 -6H9C17 -6 17 6 9 6H-9C-17 6 -17 -6 -9 -6Z','#eabc81',2.4);
        path(g,'M-5 -6H5V6H-5Z',paper,1.6);
        path(g,'M-3 0H3M0 -3V3',null,2.3,red);
      }
      break;
    case 'bone':
      g.rotate(0.7);
      path(g,'M-3 -6Q-12 -9 -6 -13Q-3 -15 0 -11Q6 -16 8 -10Q8 -7 3 -6L3 6Q12 10 6 13Q3 15 0 11Q-6 16 -8 10Q-8 7 -3 6Z',paper,2.4);
      break;
    case 'ring':
      dot(g,0,3,11,11);dot(g,0,3,9,9,gold);dot(g,0,3,6,6);dot(g,0,3,4,4,paper);
      path(g,'M-7 -9L-3 -13H4L7 -9L0 -3Z',sky,2.3);
      break;
    case 'compass':
      dot(g,0,0,13,13);dot(g,0,0,11,11,gold);dot(g,0,0,9,9,paper);
      path(g,'M-5 7L-2 -2L3 2Z',ink);
      path(g,'M5 -8L3 2L-2 -2Z',red);
      break;
    case 'map':
      path(g,'M-12 -10L-4 -7L4 -11L12 -9L12 11L4 8L-3 12L-12 9Z',tint || paper,2.3);
      path(g,'M-4 -7L-3 12M4 -11L4 8',null,1.5,blue);
      path(g,'M-9 5L-7 4M-4 3L-2 2M2 -5L8 0M2 0L8 -5',null,2,rust);
      break;
    default:
      path(g,'M-12 -8H12V8H-12ZM-12 -8L0 2L12 -8',paper,2.5);
      dot(g,0,2,3,3,red);
  }
  g.restore();
}

