'use strict';
// ============ menu character ring / unlock codex / unlock popups ============
// Isaac-style character select: the picked dodo stands front and center on an
// elliptical ring, the others wait behind. The unlock goals moved off the
// menu into a codex overlay (I, works mid-run too). Unlocks earned mid-run pop a card and the
// item lands in the bag immediately — that run only; later runs must find it
// in the dungeon like anything else.

// ---------------- character ring ----------------
const MENU_RING = { cy: 247, rx: 210, ry: 42 };

// ring slot of character i: angle 0 faces the camera; menuRot eases toward
// menuRotT so a new pick walks around the ring instead of teleporting
function menuCharPos(i) {
  const a = ((i - G.menuRot) / CHAR_DEFS.length) * TAU;
  const depth = (Math.cos(a) + 1) / 2;    // 1 = front, 0 = back
  return {
    x: W / 2 + Math.sin(a) * MENU_RING.rx,
    y: MENU_RING.cy + Math.cos(a) * MENU_RING.ry,
    depth,
    scale: 0.6 + 0.5 * depth,
  };
}

// tap target of the menu's codex line ("按 I 或点这里打开解锁图鉴")
function menuCodexHit(cx, cy) {
  return !G.unlockPanel && Math.abs(cx - W / 2) < 220 && cy > 524 && cy < 552;
}

// ---------------- difficulty chip ----------------
// Sits top-right on the title screen: ↑↓ on desktop, a tap on touch. The
// choice persists in the meta save (js/meta.js) and every preset only scales
// multipliers, so a seed still builds the same dungeon at any difficulty.
const MENU_DIFF_RECT = { x: W - 250, y: 20, w: 226, h: 54 };
function menuDiffHit(cx, cy) {
  const r = MENU_DIFF_RECT;
  return !G.unlockPanel && cx > r.x && cx < r.x + r.w && cy > r.y && cy < r.y + r.h;
}
function cycleDifficulty(step) {
  // menu-only: switching mid-run would leave one floor's numbers inconsistent
  // with the next (bigger boss window, different spawn counts, ...)
  if (G.state !== 'menu') return;
  const i = DIFF_ORDER.indexOf(DIFF_KEY);
  const nx = DIFF_ORDER[(i + step + DIFF_ORDER.length) % DIFF_ORDER.length];
  setDifficulty(nx);
  META.diff = nx;
  metaSave();
  SFX.coin();
}

// front-most character under the pointer (front slots win overlaps)
function menuCharHit(cx, cy) {
  let best = -1, bestDepth = -1;
  for (let i = 0; i < CHAR_DEFS.length; i++) {
    const pos = menuCharPos(i);
    if (Math.abs(cx - pos.x) < 80 * pos.scale &&
        cy > pos.y - 110 * pos.scale && cy < pos.y + 80 * pos.scale &&
        pos.depth > bestDepth) { best = i; bestDepth = pos.depth; }
  }
  return best;
}

// rotate the ring so idx lands in front, taking the short way around
function menuRotateTo(idx) {
  const n = CHAR_DEFS.length;
  let d = idx - G.charIdx;
  if (d > n / 2) d -= n;
  if (d < -n / 2) d += n;
  G.menuRotT += d;
  G.charIdx = idx;
  META.selChar = CHAR_DEFS[idx].id;
  metaSave();
  SFX.coin();
}

// ---------------- unlock codex (I, on the menu or mid-run) ----------------
// A sealed envelope conceals the stamp instead of revealing its silhouette.
function drawUnlockArt(fn, x, y, unlocked) {
  Sketch.pose(ctx,x,y);
  if (unlocked) fn(ctx);
  else {
    ctx.rotate(-0.11);
    Sketch.path(ctx,'M-18 -11L17 -13L19 12L-17 13Z','#92aab0',2);
    Sketch.path(ctx,'M-16 11L-2 -3L16 11M-18 -11L0 3L17 -13Z','#c1cfc7',1.6);
    Sketch.dot(ctx,0,3,5.4,5.4);
    Sketch.dot(ctx,0,2.4,4.2,4.1,'#ba5644');
    Sketch.path(ctx,'M-1 1L1 1L1 4',null,1.3,'#fce0aa');
  }
  ctx.restore();
}

// icon painter for one unlock def: the item's pedestal icon, or a mini dodo
// tinted like the character it unlocks
function unlockArtFn(u) {
  if (u.kind === 'item') {
    const def = ITEM_BY_ID[u.id];
    return g => { g.scale(1.1, 1.1); drawItemIcon(g, 0, 0, def); };
  }
  if (u.kind === 'boss') return g => drawDumateBody(g, 24, 0, {});
  const c = CHAR_DEFS.find(ch => ch.unlock === u.id);
  const prev = makePlayer(c.id).appearance;
  return g => {
    g.scale(0.52, 0.52);
    g.translate(0, 14);
    drawDodo(g, 0, 0, { charId: c.id, walk: 0, moving: false, aimX: 0, aimY: 0.3,
      headColor: prev.headColor, eyeColor: prev.eyeColor,
      aura: prev.aura, brow: prev.brow });
  };
}

function renderUnlockPanel() {
  // 11 entries over 6 rows already fills a 576px sheet, so this one screen draws
  // at 1:1: at UIK > 1 the row text would push into its neighbours. Legibility on
  // a phone is traded for keeping the whole list on one page.
  const keepK = UIK;
  UIK = 1;
  ctx.save();
  ctx.fillStyle = 'rgba(16,32,43,0.95)';
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.font = 'bold 32px ' + UI_SERIF;
  ctx.fillStyle = '#e8dcc0';
  ctx.fillText('解锁图鉴', W / 2, 54);
  const done = UNLOCK_DEFS.filter(u => metaHas(u.id)).length;
  ctx.font = '14px ' + UI_SANS;
  ctx.fillStyle = 'rgba(200,186,158,0.7)';
  ctx.fillText('已收录 ' + done + ' / ' + UNLOCK_DEFS.length
    + '　·　达成条件的瞬间立即获得道具，之后的投递中可再次寻获', W / 2, 82);

  // 行高随条目数收缩：加入 dumate 后共 11 条（6 行）也要塞进一屏
  const colW = 440, x0 = (W - colW * 2 - 20) / 2, y0 = 100;
  const rowH = Math.min(88, Math.floor((H - y0 - 36) / Math.ceil(UNLOCK_DEFS.length / 2)));
  const fs = Math.min(56, rowH - 22);   // 图标框边长
  UNLOCK_DEFS.forEach((u, i) => {
    const x = x0 + (i % 2) * (colW + 20), y = y0 + Math.floor(i / 2) * rowH;
    const has = metaHas(u.id);
    Tidebook.panel(ctx,x,y,colW,rowH-10);
    ctx.lineWidth=1.5;
    ctx.strokeStyle = has ? '#f3c160' : '#758c8e';
    ctx.strokeRect(x + 12, y + Math.round((rowH - 10 - fs) / 2), fs, fs);
    drawUnlockArt(unlockArtFn(u), x + 12 + fs / 2, y + Math.round((rowH - 10) / 2), has);
    const tx = x + 24 + fs;
    const y1 = y + Math.round(rowH * 0.27), y2 = y + Math.round(rowH * 0.51), y3 = y + Math.round(rowH * 0.73);
    ctx.textAlign = 'left';
    ctx.font = 'bold 16px ' + UI_SERIF;
    ctx.fillStyle = has ? '#f4d03f' : '#c2d0cc';
    const secret = u.kind === 'boss' && !has;
    ctx.fillText((secret ? '???' : u.label) + (u.kind === 'char' ? '（角色）' : u.kind === 'boss' ? '（隐藏Boss）' : ''), tx, y1);
    ctx.font = '12px ' + UI_SANS;
    ctx.fillStyle = has ? 'rgba(216,204,176,0.9)' : '#a5b9bf';
    const info = u.kind === 'item' ? (ITEM_BY_ID[u.id] || {}).desc
      : u.kind === 'char' ? (CHAR_DEFS.find(ch => ch.unlock === u.id) || {}).desc
        : u.desc;
    ctx.fillText(secret ? '一封尚未拆开的信' : (info || ''), tx, y2);
    ctx.fillStyle = has ? 'rgba(160,200,130,0.9)' : '#d1bd97';
    // 隐藏 Boss 的解锁条件在首次通关前保密——「每位 dodo / MEGA dodo」直接剧透终局
    const how = u.kind === 'boss' && !has && META.totals.wins < 1 ? '???' : u.how;
    ctx.fillText((has ? '已解锁　·　' : '解锁条件　') + how, tx, y3);
    ctx.textAlign = 'right';
    ctx.font = 'bold 12px ' + UI_SANS;
    ctx.fillStyle = has ? '#c9a437' : '#a1b2b2';
    ctx.fillText(has ? '已解锁' : '未解锁', x + colW - 12, y1);
    ctx.textAlign = 'left';
  });

  ctx.textAlign = 'center';
  ctx.font = 'bold 17px ' + UI_SERIF;
  ctx.fillStyle = '#efe6d2';
  ctx.fillText(IS_TOUCH ? '点击屏幕关闭'
    : '按 I 或 Esc 关闭　·　点击屏幕也可关闭', W / 2, H - 24);
  ctx.restore();
  UIK = keepK;
}

// ---------------- mid-run unlock popup ----------------
// one card at a time; the queue drains front to back
function renderUnlockPopups() {
  const pop = G.unlockPopups[0];
  if (!pop) return;
  if (!G.paused) pop.t -= 1 / 60;
  if (pop.t <= 0) { G.unlockPopups.shift(); return; }
  const u = pop.u;
  const inK = Math.min(1, (pop.max - pop.t) / 0.3);
  const outK = Math.min(1, pop.t / 0.35);
  const cw = 480, ch = 92;
  const cx0 = W / 2 - cw / 2;
  const cy0 = -ch + (58 + ch) * (1 - Math.pow(1 - inK, 3));
  ctx.save();
  ctx.globalAlpha = outK;
  ctx.fillStyle = 'rgba(14,10,7,0.92)';
  ctx.strokeStyle = '#c9a437';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.rect(cx0, cy0, cw, ch); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = '#8a6b2f';
  ctx.lineWidth = 2;
  ctx.strokeRect(cx0 + 12, cy0 + 12, 68, 68);
  ctx.save();
  ctx.translate(cx0 + 46, cy0 + 46);
  unlockArtFn(u)(ctx);
  ctx.restore();
  const tx = cx0 + 96;
  ctx.textAlign = 'left';
  ctx.font = 'bold 15px ' + UI_SANS;
  ctx.fillStyle = '#c9a437';
  ctx.fillText(u.kind === 'char' ? '新角色解锁！' : u.kind === 'boss' ? '终极猎手！' : '新道具解锁！', tx, cy0 + 26);
  ctx.font = 'bold 19px ' + UI_SERIF;
  ctx.fillStyle = '#f3ecd8';
  ctx.fillText(u.label, tx, cy0 + 50);
  ctx.font = '13px ' + UI_SANS;
  ctx.fillStyle = 'rgba(216,204,176,0.85)';
  const tail = u.kind === 'char' ? '选人界面已可选用'
    : u.kind === 'boss' ? '你已走到最后一页'
      : pop.granted ? '已立即获得！之后的投递中可再次寻获'
        : '已加入道具池，之后的冒险中可能出现';
  ctx.fillText(u.how + '　达成　·　' + tail, tx, cy0 + 74);
  ctx.restore();
}

// a freshly unlocked item lands in the bag right away — this run only; later
// runs roll it out of the pools like anything else
function grantUnlockedItem(u) {
  const def = ITEM_BY_ID[u.id];
  const p = G.player;
  if (!def || !p || G.state !== 'play') return false;
  applyItemToPlayer(p, def);
  clampPlayerStats(p);
  p.itemsTaken.push(def.id);
  spawnSplash(G, p.x, p.y - 20, '#f4d03f');
  checkTransformations(G, p);
  noteItemTaken();
  return true;
}
