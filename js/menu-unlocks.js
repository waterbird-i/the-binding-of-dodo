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

function menuCodexHit(cx, cy) {
  return !G.unlockPanel && insideBox(cx, cy, MENU_CODEX_BOX);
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

const CODEX_CLOSE = { x: 40, y: 490, w: 204, h: 64 };
const CODEX_TURN = { x: 674, y: 490, w: 246, h: 64 };
const CODEX_PER_PAGE = 6;

function compactCodex() {
  return UIK > 1.1;
}

function codexHit(x, y) {
  if (!compactCodex() || insideBox(x, y, CODEX_CLOSE)) return 'close';
  if (insideBox(x, y, CODEX_TURN)) return G.codexPage ? 'prev' : 'next';
  return null;
}

function renderUnlockPanel() {
  const compact = compactCodex();
  const first = compact ? G.codexPage * CODEX_PER_PAGE : 0;
  const entries = compact ? UNLOCK_DEFS.slice(first, first + CODEX_PER_PAGE) : UNLOCK_DEFS;
  const done = UNLOCK_DEFS.filter(u => metaHas(u.id)).length;
  ctx.save();
  ctx.fillStyle = 'rgba(16,32,43,0.97)';
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = compact ? 'left' : 'center';
  ctx.font = 'bold 30px ' + UI_SERIF;
  ctx.fillStyle = '#ffebc4';
  ctx.fillText('解锁图鉴', compact ? 42 : W / 2, 54);
  const progress = '已收录 ' + done + ' / ' + UNLOCK_DEFS.length;
  if (compact) {
    ctx.font = '17px ' + UI_SANS;
    ctx.fillStyle = '#c5dcd8';
    ctx.fillText(first ? '角色与其他' : '道具', 232, 52);
    ctx.textAlign = 'right'; ctx.fillStyle = '#ffda8e';
    ctx.fillText(progress, W - 44, 52);
    ctx.fillStyle = '#dbcfaa55'; ctx.fillRect(42, 80, W - 84, 1);
  } else {
    ctx.font = '14px ' + UI_SANS;
    ctx.fillStyle = '#d0cdc0';
    ctx.fillText(progress + '　·　达成条件的瞬间立即获得道具，之后的投递中可再次寻获', W / 2, 82);
  }

  const colW = 440, rowH = compact ? 116 : 73;
  const fs = compact ? 59 : 51;
  entries.forEach((u, i) => {
    const x = 30 + (i % 2) * (colW + 20), y = (compact ? 91 : 100) + Math.floor(i / 2) * rowH;
    const has = metaHas(u.id);
    const secret = u.kind === 'boss' && !has;
    // 小屏第二页的末项独占一行，通关后也能完整显示较长的条件。
    const width = compact && u.kind === 'boss' ? W - 60 : colW;
    if (compact) {
      ctx.fillStyle = i % 2 ? '#193644' : '#172f3a';
      ctx.fillRect(x, y, width, rowH - 2);
      ctx.fillStyle = '#e7d5ab50';
      ctx.fillRect(x, y + rowH - 2, width, 1);
    } else Tidebook.panel(ctx, x, y, width, rowH - 10);
    const cy = y + (rowH - (compact ? 0 : 10)) / 2;
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = has ? '#f3c160' : '#758c8e';
    ctx.strokeRect(x + 12, cy - fs / 2, fs, fs);
    drawUnlockArt(unlockArtFn(u), x + 12 + fs / 2, cy, has);
    const tx = x + 24 + fs, textW = x + width - 13 - tx;
    const titleY = y + (compact ? 34 : 20);
    ctx.textAlign = 'left';
    ctx.font = (compact ? 'bold 20px ' : 'bold 16px ') + UI_SERIF;
    ctx.fillStyle = has ? '#ffcf68' : '#f2e5cb';
    const kind = u.kind === 'char' ? '（角色）' : u.kind === 'boss' ? '（隐藏Boss）' : '';
    ctx.fillText((secret ? '???' : u.label) + kind, tx, titleY, textW - 78);
    ctx.font = (compact ? '16px ' : '12px ') + UI_SANS;
    ctx.fillStyle = '#c4d9da';
    const info = u.kind === 'item' ? (ITEM_BY_ID[u.id] || {}).desc
      : u.kind === 'char' ? (CHAR_DEFS.find(ch => ch.unlock === u.id) || {}).desc
        : u.desc;
    ctx.fillText(secret ? '一封尚未拆开的信' : (info || ''), tx, y + (compact ? 65 : 37), textW);
    ctx.fillStyle = has ? '#afdca1' : '#ffd28c';
    const how = secret && META.totals.wins < 1 ? '???' : u.how;
    ctx.fillText((compact ? '' : has ? '已解锁　·　' : '解锁条件　') + how, tx, y + (compact ? 96 : 53), textW);
    ctx.textAlign = 'right';
    ctx.font = (compact ? 'bold 14px ' : 'bold 12px ') + UI_SANS;
    ctx.fillStyle = has ? '#efc872' : '#b6cccd';
    ctx.fillText(has ? '已解锁' : '未解锁', x + width - 12, titleY);
  });
  ctx.textAlign = 'center';
  ctx.fillStyle = '#efe6d2';
  if (compact) {
    ctx.font = '15px ' + UI_SANS;
    ctx.fillText('达成条件时立即获得道具，后续投递中也能再次寻获。', W / 2, 469, 840);
    drawMailButton(CODEX_CLOSE, '关闭图鉴', 'close');
    drawMailButton(CODEX_TURN, first ? '← 上一页' : '下一页 →', first ? 'prev' : 'next', true);
    ctx.font = 'bold 18px ' + UI_SERIF;
    ctx.fillText((G.codexPage + 1) + '　/　2', W / 2, 530);
  } else {
    ctx.font = 'bold 17px ' + UI_SERIF;
    ctx.fillText(IS_TOUCH ? '点击屏幕关闭' : '按 I 或 Esc 关闭　·　点击屏幕也可关闭', W / 2, H - 24);
  }
  ctx.restore();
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
