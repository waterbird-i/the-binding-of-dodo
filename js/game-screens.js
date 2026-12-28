'use strict';
// ---------------- screens ----------------
const START_BOX = { x: W / 2 - 170, y: 418, w: 340, h: 55 };
const RESTART_BOX = { x: W / 2 - 295, y: 453, w: 277, h: 58 };
const TITLE_BOX = { x: W / 2 + 18, y: 453, w: 277, h: 58 };
const ENDING_BOX = { x: W / 2 - 130, y: 163, w: 260, h: 44 };
const MENU_CODEX_BOX = { x: IS_TOUCH ? 208 : 166, y: 511, w: IS_TOUCH ? 280 : 238, h: 55 };
const MENU_SEED_BOX = { x: IS_TOUCH ? 506 : 416, y: 511, w: IS_TOUCH ? 246 : 182, h: 55 };

// 在既有按钮绘制上加键帽、信封和第二行信息，点击区域仍取同一个矩形。
function drawDeliveryButton(b, kind, key, label, detail, gold) {
  drawMailButton(b, '', kind, gold);
  ctx.save();
  const y = b.y + b.h / 2;
  const light = gold || G.hover.kind === kind;
  ctx.fillStyle = ctx.strokeStyle = light ? '#302533' : '#ffedcd';
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'center';
  const keyW = !IS_TOUCH && key ? (key === 'Enter' ? 64 : 31) : 0;
  const sealW = gold ? 43 : 0;
  const maxW = b.w - 32 - keyW - sealW;
  ctx.font = 'bold 20px ' + UI_SERIF;
  const titleW = ctx.measureText(label).width;
  ctx.font = 'bold 15px ' + UI_SANS;
  // 较长种子独占下行，避免压到左侧键帽或超出右边界。
  const detailW = detail ? ctx.measureText(detail).width : 0;
  const wide = detailW > maxW;
  const iconY = wide ? y - 12 : y;
  const textW = Math.min(maxW, wide ? titleW : Math.max(titleW, detailW));
  const cx = b.x + (b.w + keyW - sealW) / 2;
  if (keyW) {
    const x = cx - textW / 2 - keyW;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(x - 3, iconY - 13, keyW - 8, 26);
    ctx.font = 'bold 15px ' + UI_SERIF;
    ctx.fillText(key, x + keyW / 2 - 7, iconY + 1, keyW - 13);
  }
  if (gold) {
    Sketch.pose(ctx, cx + textW / 2 + 26, iconY, -0.11);
    Sketch.path(ctx, 'M-14 -9L14 -10L15 10L-14 10ZM-14 -9L0 2L14 -10M-14 10L-4 -1M15 10L5 -1', null, 2, '#913e2a');
    ctx.restore();
  }
  ctx.font = 'bold 20px ' + UI_SERIF;
  ctx.fillText(label, cx, detail ? y - 11 : y + 1, maxW);
  if (detail) {
    ctx.font = 'bold 15px ' + UI_SANS;
    ctx.fillText(detail, wide ? b.x + b.w / 2 : cx, y + 15, wide ? b.w - 26 : maxW);
  }
  ctx.restore();
}

function deliveryBox(b) {
  return { x: b.x, y: 405, w: b.w, h: 70 };
}

function renderMenu() {
  Tidebook.frontispiece(ctx);

  drawMailButton(POST_BOX, IS_TOUCH ? '旧邮局' : 'O · 旧邮局', 'post');

  const dr = MENU_DIFF_RECT;
  Tidebook.panel(ctx, dr.x, dr.y, dr.w, dr.h);
  ctx.save();
  ctx.textAlign = 'center';
  if (G.hover.kind === 'diff') {
    ctx.strokeStyle = '#f4d03f';
    ctx.lineWidth = 2;
    ctx.strokeRect(dr.x, dr.y, dr.w, dr.h);
  }
  ctx.fillStyle = DIFF_KEY === 'hard' ? '#ff9378' : (DIFF_KEY === 'easy' ? '#91e5bd' : '#ffdc8e');
  ctx.font = 'bold 17px ' + UI_SERIF;
  ctx.fillText('新局难度 · ' + diffDef().label, dr.x + dr.w / 2, dr.y + 24);
  ctx.font = '13px ' + UI_SANS;
  ctx.fillStyle = '#f1dfbe';
  ctx.fillText((IS_TOUCH ? '点击切换' : '↑↓ 切换') + '　' + diffDef().desc, dr.x + dr.w / 2, dr.y + 45, dr.w - 20);
  ctx.restore();

  // character ring, Isaac style: the picked dodo stands front and center,
  // the other four wait behind on the ellipse
  G.menuDeny = Math.max(0, G.menuDeny - 1 / 60);
  G.menuRot += (G.menuRotT - G.menuRot) * 0.14;
  if (Math.abs(G.menuRotT - G.menuRot) < 0.002) G.menuRot = G.menuRotT;
  const slots = CHAR_DEFS.map((c, i) => ({ c, i, pos: menuCharPos(i) }))
    .sort((a, b) => a.pos.depth - b.pos.depth);   // paint back to front
  for (const { c, i, pos } of slots) {
    const locked = charLocked(c);
    const selected = i === G.charIdx;
    ctx.save();
    ctx.translate(pos.x, pos.y);
    ctx.scale(pos.scale, pos.scale);
    ctx.globalAlpha = 0.68 + 0.32 * pos.depth;
    if (selected) {
      ctx.strokeStyle = locked
        ? 'rgba(163,39,27,' + (0.5 + 0.3 * Math.sin(G.menuAnim * 6)) + ')'
        : 'rgba(244,208,63,' + (0.55 + 0.35 * Math.sin(G.menuAnim * 4)) + ')';
      ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.ellipse(0, 30, 55, 17, 0, 0, TAU); ctx.stroke();
    }
    // the ring slots are click targets too — a quiet ring under the pointer says
    // so without competing with the gold pulse on the selected one
    if (G.hover.kind === 'char' && G.hover.idx === i && !selected) {
      ctx.strokeStyle = 'rgba(240,230,210,0.4)';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(0, 30, 55, 17, 0, 0, TAU); ctx.stroke();
    }
    const prev = makePlayer(c.id).appearance;
    drawDodo(ctx, 0, 0, {
      charId: locked ? null : c.id, locked, time: G.menuAnim,
      walk: G.menuAnim * 9, moving: selected, aimX: 0, aimY: 0.3,
      headColor: locked ? '#938678' : prev.headColor,
      eyeColor: locked ? '#1c1915' : prev.eyeColor,
      aura: locked ? null : prev.aura,
      brow: locked ? null : prev.brow,
    });
    ctx.restore();
    if (locked) {
      Sketch.pose(ctx, pos.x + 41 * pos.scale, pos.y + 20 * pos.scale, -0.11);
      const r = 9 + 5 * pos.scale;
      Sketch.dot(ctx, 0, 1.5, r + 1, r + 1, '#422931');
      Sketch.dot(ctx, 0, 0, r, r, '#ffe8b9');
      Sketch.dot(ctx, 0, 0, r - 1.5, r - 1.5, '#993e2b');
      Sketch.path(ctx, 'M-3.5 0V-3a3.5 3.5 0 0 1 7 0V0', null, 2.3, '#ffebbf');
      Sketch.path(ctx, 'M-5 -1H5V6H-5Z', '#ffebbf');
      Sketch.path(ctx, 'M0 1V4', null, 1.8, '#993e2b');
      ctx.restore();
    }
  }

  const sel = CHAR_DEFS[G.charIdx];
  const locked = charLocked(sel);
  const pen = HANDWRITING[G.charIdx];
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 20px ' + UI_SERIF;
  ctx.fillStyle = locked ? '#f0c9a8' : '#ffe09c';
  const role = sel.name + '　·　' + sel.desc;
  ctx.fillText(role, W / 2, 355, 710);
  const edge = Math.min(ctx.measureText(role).width / 2, 355) + 14;
  for (const side of [-1, 1]) {
    Sketch.pose(ctx, W / 2 + side * edge, 355);
    ctx.scale(side, 1);
    Sketch.path(ctx, 'M0 0L5 -4L10 0L5 4ZM10 0Q55 1 88 0', null, 1.4, '#d4b586');
    ctx.restore();
  }
  ctx.font = pen[2] + '17px ' + UI_SERIF;
  ctx.fillStyle = pen[1];
  ctx.fillText(locked && G.pendingSeedStr ? '新局种子 ' + G.pendingSeedStr : '“' + pen[0] + '”', W / 2, 385, 690);

  const b = deliveryBox(startButton());
  const s = G.continueInfo;
  if (s) {
    drawDeliveryButton(deliveryBox(CONTINUE_BOX), 'continue', 'C', '继续投递',
      CHAR_BY_ID[s.charId].name + ' · 第 ' + s.floor + ' 层', true);
  }
  if (locked) {
    drawMailButton(b, ['未解锁', UNLOCK_DEFS.find(u => u.id === sel.unlock).how], 'start');
    if (G.menuDeny > 0) {
      ctx.strokeStyle = '#e8452f'; ctx.lineWidth = 3;
      ctx.strokeRect(b.x, b.y, b.w, b.h);
    }
  } else {
    drawDeliveryButton(b, 'start', 'Enter', s ? '新开一局' : '开始投递',
      G.pendingSeedStr ? '种子 ' + G.pendingSeedStr : '', !s);
  }

  ctx.font = '15px ' + UI_SANS;
  ctx.fillStyle = '#e4daca';
  if (G.saveWarning) {
    ctx.fillStyle = '#ffb499';
    ctx.fillText(G.saveWarning, W / 2, 496, 850);
  } else if (s || G.pendingSeedStr || G.dev) {
    if (s) ctx.fillText(continueLabel(), CONTINUE_BOX.x + CONTINUE_BOX.w / 2, 496, CONTINUE_BOX.w - 12);
    ctx.fillStyle = '#f6d290';
    const note = G.dev ? '开发者局不解锁、不上榜' : G.pendingSeedStr ? '种子局不解锁、不上榜' : locked ? '' : '新开需确认覆盖';
    ctx.fillText(note, b.x + b.w / 2, 496, b.w - 8);
  } else if (IS_TOUCH) {
    ctx.fillText('点角色切换　左摇杆移动　右侧四向射击　点小地图看全图', W / 2, 496, 820);
  } else {
    const hints = [['← →', '选人'], ['WASD', '移动'], ['↑ ↓ ← →', '射击'], ['E', '炸弹'], ['空格', '道具'], ['Tab', '全图']];
    hints.forEach(([key, hint], i) => {
      const x = [208, 323, 459, 543, 638, 744][i];
      ctx.textAlign = 'right'; ctx.fillStyle = '#f9d893';
      ctx.font = 'bold 15px ' + UI_SERIF;
      ctx.fillText(key, x + 9, 496, 78);
      ctx.textAlign = 'left'; ctx.fillStyle = '#e4daca';
      ctx.font = '15px ' + UI_SANS;
      ctx.fillText(hint, x + 17, 496);
    });
  }
  ctx.textAlign = 'center';
  ctx.fillStyle = '#d6c29560';
  ctx.fillRect(151, 514, 658, 1);
  const done = UNLOCK_DEFS.filter(u => metaHas(u.id)).length;
  const links = [[MENU_CODEX_BOX, 'codex', 'I', '解锁图鉴  ' + done + ' / ' + UNLOCK_DEFS.length],
    [MENU_SEED_BOX, 'seed', 'S', G.pendingSeedStr ? '更改种子' : '设置种子']];
  for (const [rect, kind, key, label] of links) {
    const hot = G.hover.kind === kind;
    if (hot) {
      ctx.fillStyle = '#ffdc8724';
      ctx.fillRect(rect.x, rect.y, rect.w, rect.h);
    }
    ctx.font = 'bold 17px ' + UI_SANS;
    ctx.fillStyle = hot ? '#ffe293' : '#f0e5c9';
    const cx = rect.x + rect.w / 2;
    if (!IS_TOUCH) {
      const x = cx - ctx.measureText(label).width / 2 - 6;
      ctx.strokeStyle = '#e6ca8c'; ctx.lineWidth = 1.4;
      ctx.strokeRect(x - 12, 527, 24, 24);
      ctx.fillText(key, x, 540);
      ctx.fillStyle = '#d6c29560'; ctx.fillRect(rect.x + rect.w + 6, 523, 1, 31);
      ctx.fillStyle = hot ? '#ffe293' : '#f0e5c9';
    }
    ctx.fillText(label, cx + (IS_TOUCH ? 0 : 18), 540, rect.w - (IS_TOUCH ? 14 : 42));
  }
  if (!IS_TOUCH) {
    ctx.font = '15px ' + UI_SANS;
    ctx.fillStyle = '#bfcecb';
    ctx.fillText('局内按 V 换步态', 729, 540);
  }
  ctx.restore();
}

function fmtTime(sec) {
  const m = Math.floor(sec / 60), s = Math.floor(sec % 60);
  return m + ':' + String(s).padStart(2, '0');
}

// Entrance timing for the end-of-run sheet, counted in 1/60 steps like the unlock
// card. It is ticked from the main loop (not only from the drawing call), because
// the reset has to happen while the game is *out* of the end state: with the call
// sitting inside renderStatsPaper alone, the "left the screen" branch was
// unreachable and the second death of a session skipped its animation entirely.
let _endRef = null, _endAge = 0;
function endAnimK() {
  if (G.state !== 'dead' && G.state !== 'win') { _endRef = null; _endAge = 0; return 1; }
  if (_endRef !== G.state) { _endRef = G.state; _endAge = 0; }
  _endAge += 1 / 60;
  return clamp(_endAge / 0.4, 0, 1);
}
// End-of-run screens: a page torn from a kid's sketchbook — wobbly crayon
// borders, every glyph hand-jittered (seeds are fixed so nothing shimmers).
function renderStatsPaper(dead) {
  // 最后一击保留在演出里，结算纸明确区分隐藏胜利和普通死亡。
  const executed = !dead && G.dumateWin;
  // The sheet used to be there the instant the run ended. Now it falls in: the
  // scrim fades, the paper drops 26px and unwinds its tilt. Same crayon page,
  // but the moment reads as an event instead of a screen swap.
  const inK = endAnimK();
  const ease = 1 - Math.pow(1 - inK, 3);
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,' + (0.74 * ease).toFixed(3) + ')';
  ctx.fillRect(0, 0, W, H);
  ctx.translate(W / 2, H / 2 + (1 - ease) * 26);
  const pw = 748, ph = 530;
  // paper with a slightly torn edge
  const rng = mulberry32(dead ? 4210 : 9182);
  ctx.fillStyle = '#efe7d2';
  ctx.strokeStyle = '#1a130b';
  ctx.lineWidth = 3;
  ctx.beginPath();
  const edge = [];
  const steps = 14;
  for (let i = 0; i <= steps; i++) edge.push([-pw / 2 + (pw * i) / steps, -ph / 2 + (rng() - 0.5) * 5]);
  for (let i = 0; i <= steps; i++) edge.push([pw / 2 + (rng() - 0.5) * 5, -ph / 2 + (ph * i) / steps]);
  for (let i = steps; i >= 0; i--) edge.push([-pw / 2 + (pw * i) / steps, ph / 2 + (rng() - 0.5) * 5]);
  for (let i = steps; i >= 0; i--) edge.push([-pw / 2 + (rng() - 0.5) * 5, -ph / 2 + (ph * i) / steps]);
  ctx.moveTo(edge[0][0], edge[0][1]);
  for (const [ex, ey] of edge) ctx.lineTo(ex, ey);
  ctx.closePath();
  ctx.fill(); ctx.stroke();

  // crayon double border, like a kid framing their drawing
  const borderCol = dead ? '#b8432e' : (executed ? '#5f6ee9' : '#d8a02a');
  const brng = mulberry32(dead ? 77 : 88);
  const bx = pw / 2 - 22, by = ph / 2 - 22;
  drawCrayonLine(ctx, -bx, -by, bx, -by, brng, borderCol, 3);
  drawCrayonLine(ctx, bx, -by, bx, by, brng, borderCol, 3);
  drawCrayonLine(ctx, bx, by, -bx, by, brng, borderCol, 3);
  drawCrayonLine(ctx, -bx, by, -bx, -by, brng, borderCol, 3);

  const title = dead ? '退回重寄' : executed ? '此处仍有人收信' : '已送达';
  drawCrayonText(ctx, title, 0, -194, 37,
    dead ? '#a53823' : (executed ? '#4755a9' : '#9d621c'), dead ? 314 : 217, { spacing: 6 });

  // dodo face doodle (dead: X eyes / win: happy)
  ctx.save();
  ctx.translate(-274, -186);
  ctx.rotate(0.04);
  ctx.lineCap = 'round';
  ctx.fillStyle = '#f8f4e8';
  ctx.strokeStyle = '#3a332b';
  ctx.lineWidth = 3.5;
  ctx.beginPath(); ctx.ellipse(0, 0, 30, 27, 0, 0, TAU); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(2, -26); ctx.lineTo(4, -34); ctx.stroke();
  ctx.fillStyle = '#3a332b';
  ctx.beginPath(); ctx.ellipse(6, -36, 5.5, 3, -0.5, 0, TAU); ctx.fill();
  if (dead || executed) {
    ctx.beginPath();
    ctx.moveTo(-15, -10); ctx.lineTo(-5, 0); ctx.moveTo(-5, -10); ctx.lineTo(-15, 0);
    ctx.moveTo(15, -10); ctx.lineTo(5, 0); ctx.moveTo(5, -10); ctx.lineTo(15, 0);
    ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 12, 6, 0, TAU); ctx.stroke();
    // crayon tear drops falling off the face
    ctx.fillStyle = '#7d9ab5';
    for (const [tx, ty, ts] of [[-24, 16, 1], [26, 22, 0.8], [-32, 34, 0.6]]) {
      ctx.save();
      ctx.translate(tx, ty); ctx.scale(ts, ts);
      ctx.beginPath();
      ctx.moveTo(0, -7); ctx.quadraticCurveTo(6, 2, 0, 6); ctx.quadraticCurveTo(-6, 2, 0, -7);
      ctx.closePath(); ctx.fill();
      ctx.restore();
    }
  } else {
    ctx.fillStyle = '#3a332b';
    ctx.beginPath();
    ctx.ellipse(-10, -6, 3.5, 5, 0, 0, TAU);
    ctx.ellipse(10, -6, 3.5, 5, 0, 0, TAU);
    ctx.fill();
    ctx.beginPath(); ctx.arc(0, 6, 10, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
    // crayon sun in the paper corner
    ctx.save();
    ctx.translate(548, -20);
    ctx.strokeStyle = '#d8a02a';
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(0, 0, 12, 0, TAU); ctx.stroke();
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU + 0.3;
      ctx.moveTo(Math.cos(a) * 16, Math.sin(a) * 16);
      ctx.lineTo(Math.cos(a) * 23, Math.sin(a) * 23);
    }
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();

  ctx.textAlign = 'center';
  ctx.font = 'bold 17px ' + UI_SERIF;
  ctx.fillStyle = '#563c2c';
  const line = dead ? '“这封信淋湿了。晾一晾，还能寄。”'
    : executed ? '隐藏胜利 · 纸片顺着水流，飘进了蓝鲸城的每一只信箱。'
    : '普通胜利 · dodo 写下“我到了”，把自己折进信封。';
  ctx.fillText(line, 0, -146, 640);
  if (dead) {
    ctx.fillStyle = '#9a3a29';
    ctx.fillText('致命来源　' + (G.deathSource || '生命耗尽'), 0, -98, 630);
  }
  ctx.fillStyle = '#44372c'; ctx.font = 'bold 17px ' + UI_SANS;
  const p = G.player;
  ctx.fillText(CHAR_BY_ID[p.charId].name + '　·　第 ' + G.floorNum
    + ' 层　·　' + fmtTime(G.stats.time), -87, -49, 386);
  drawCrayonText(ctx, '难度 · ' + diffDef().label, 178, -56, 16, '#6b5140', 512, { spacing: 1 });
  ctx.font = '16px ' + UI_SANS;
  ctx.fillText('击杀 ' + G.stats.kills + '　　拾取 ' + G.stats.items + ' 件　　主动道具 '
    + (p.active ? p.active.def.name : '无'), 0, -15, 640);
  const ids = p.itemsTaken.concat(p.active ? [p.active.def.id] : []);
  const cols = Math.max(18, Math.ceil(ids.length / 2));
  const gap = Math.min(34, 638 / cols);
  ids.forEach((id, i) => {
    const row = Math.floor(i / cols);
    const count = Math.min(cols, ids.length - row * cols);
    ctx.save();
    ctx.translate((i % cols - (count - 1) / 2) * gap, (ids.length > cols ? 18 : 32) + row * 30);
    ctx.scale(gap / 50, gap / 50);
    drawItemIcon(ctx, 0, 0, ITEM_BY_ID[id] || ACTIVE_BY_ID[id]);
    ctx.restore();
  });
  if (!ids.length) ctx.fillText('邮包里还没有道具', 0, 35);
  ctx.font = 'bold 16px ' + UI_SERIF; ctx.fillStyle = '#81581f';
  const names = G.newUnlocks.map(u => u.label);
  ctx.fillText('新解锁　' + (names.slice(0, 5).join('、') || '无'), 0, 91, 640);
  if (names.length > 5) ctx.fillText(names.slice(5).join('、'), 0, 115, 640);
  const result = { saving: '成绩上传中…', best: '新纪录，已登上排行榜', kept: '未打破最佳成绩', failed: '成绩上传失败' };
  ctx.font = '15px ' + UI_SANS; ctx.fillStyle = '#635343';
  const status = G.devTainted ? '种子或开发者局 · 不解锁、不上榜' : G.resumed ? '续局 · 不上榜' : result[LB.submitState];
  ctx.fillText(status || ('种子　' + G.seedStr), 0, 141, 640);
  ctx.restore();
  if (!dead) drawMailButton(ENDING_BOX, IS_TOUCH ? '读完这封信' : 'L · 读完这封信', 'ending');
  drawMailButton(RESTART_BOX, IS_TOUCH ? '同角色重开' : 'Enter · 同角色重开', 'restart', true);
  drawMailButton(TITLE_BOX, IS_TOUCH ? '回到标题' : 'Esc · 回到标题', 'title');
}

function renderDeath() { renderStatsPaper(true); }
function renderWin() { renderStatsPaper(false); }

// ---------------- pause overlay ----------------
// Clickable region for the changelog / manual link at the bottom of the overlay.
const PAUSE_DOC_RECT = { x: W / 2 - 200, y: H - 36, w: 400, h: 32 };
// Canvas-space test, shared by the click handler and the hover pass. It also
// fixes a quiet bug: the old version mapped the pointer with a plain rect scale,
// which is wrong in fake-landscape mode where the canvas is rotated 90°.
function pauseDocLinkHitXY(cx, cy) {
  const r = G.pauseItem >= 0 ? BAG_DOC : PAUSE_DOC_RECT;
  return cx >= r.x && cx <= r.x + r.w && cy >= r.y && cy <= r.y + r.h;
}
const BAG_PREV = { x: 28, y: 442, w: 70, h: 66 };
const BAG_NEXT = { x: W - 98, y: 442, w: 70, h: 66 };
const BAG_ITEM_NEXT = { x: 544, y: 442, w: 62, h: 66 };
const BAG_RESUME = { x: 614, y: 445, w: 300, h: 76 };
const BAG_DOC = { x: 558, y: 526, w: 372, h: 44 };

function pauseItems() {
  const p = G.player;
  if (!p) return [];
  return p.active ? p.itemsTaken.concat(p.active.def.id) : p.itemsTaken;
}

// 用原始槽位索引标识重复道具。翻页、绘制和命中共用同一份几何数据。
function pauseItemGrid() {
  const taken = pauseItems();
  const large = IS_TOUCH || UIK > 1.1;
  const cols = large ? 10 : 18, gap = large ? 72 : 40;
  const capacity = large ? cols : cols * 2;
  const pages = Math.max(1, Math.ceil(taken.length / capacity));
  const page = G.pauseItem >= 0 ? Math.floor(G.pauseItem / capacity) : Math.min(G.pausePage, pages - 1);
  const start = page * capacity, end = Math.min(taken.length, start + capacity);
  const rowsN = end - start > cols ? 2 : 1;
  return { taken, rowsN, cols, gap, scale: large ? 1.32 : 0.84,
    gridY: rowsN === 2 ? 455 : 473, start, end, pages, page, capacity };
}

function pauseSlot(g, i) {
  const row = Math.floor((i - g.start) / g.cols);
  const count = Math.min(g.cols, g.end - g.start - row * g.cols);
  const x = W / 2 + ((i - g.start) % g.cols - (count - 1) / 2) * g.gap;
  const id = g.taken[i];
  return { i, x, y: g.gridY + row * 34, id, def: ITEM_BY_ID[id] || ACTIVE_BY_ID[id] };
}

function pauseItemHit(cx, cy) {
  if (!G.paused || G.mapOverlay || G.unlockPanel || G.mail || G.pauseItem >= 0 || !G.player) return null;
  const g = pauseItemGrid();
  for (let i = g.start; i < g.end; i++) {
    const slot = pauseSlot(g, i);
    if (Math.abs(cx - slot.x) <= g.gap / 2 && Math.abs(cy - slot.y) <= (g.rowsN === 2 ? 17 : 33)) return slot;
  }
  return null;
}

function pauseBagHit(x, y) {
  const pinned = G.pauseItem >= 0;
  if (pauseDocLinkHitXY(x, y)) return { kind: 'doc', idx: -1 };
  if (pinned && insideBox(x, y, BAG_RESUME)) return { kind: 'resume', idx: -1 };
  const prev = insideBox(x, y, BAG_PREV);
  if (prev || insideBox(x, y, pinned ? BAG_ITEM_NEXT : BAG_NEXT)) {
    const g = pauseItemGrid();
    if (pinned ? g.taken.length > 1 : g.pages > 1) return { kind: prev ? 'bagPrev' : 'bagNext', idx: -1 };
  }
  const item = y >= 437 && y < 510 ? pauseItemHit(x, y) : null;
  return item ? { kind: 'item', idx: item.i } : { kind: null, idx: -1 };
}

function stepPauseItem(step) {
  const g = pauseItemGrid(), n = g.taken.length;
  if (!n) return;
  G.pauseItem = G.pauseItem < 0 ? (step > 0 ? g.start : g.end - 1) : (G.pauseItem + n + step) % n;
  G.pausePage = Math.floor(G.pauseItem / g.capacity);
}

function renderPauseBag() {
  const g = pauseItemGrid();
  const pinned = G.pauseItem >= 0;
  const hit = pinned ? pauseSlot(g, G.pauseItem) : G.hover.kind === 'item' ? pauseSlot(g, G.hover.idx) : null;
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  if (pinned) {
    ctx.fillStyle = '#142f3df7'; ctx.fillRect(14, 437, W - 28, 132);
    ctx.fillStyle = '#c6ae77'; ctx.fillRect(14, 437, W - 28, 2);
    const multi = g.taken.length > 1;
    const x = multi ? 106 : 39, end = multi ? 540 : 594;
    ctx.fillStyle = '#f8e6bd'; ctx.fillRect(x, 445, end - x, 76);
    ctx.strokeStyle = '#9e7947'; ctx.setLineDash([5, 4]);
    ctx.strokeRect(x + 4, 449, end - x - 8, 68);
    ctx.setLineDash([]);
    Sketch.pose(ctx, x + 44, 483);
    ctx.scale(1.55, 1.55);
    drawItemIcon(ctx, 0, 0, hit.def);
    ctx.restore();
    ctx.textAlign = 'left';
    ctx.fillStyle = '#183845'; ctx.font = 'bold 20px ' + UI_SERIF;
    ctx.fillText(hit.def.name, x + 86, 469, end - x - 212);
    ctx.fillStyle = '#8b392a'; ctx.font = 'bold 14px ' + UI_SANS;
    ctx.textAlign = 'right';
    const type = hit.def.active ? '主动' : '被动';
    ctx.fillText(type + ' · ' + (multi ? (hit.i + 1) + '/' + g.taken.length : '已持有'), end - 17, 469, 115);
    ctx.textAlign = 'left'; ctx.fillStyle = '#183845'; ctx.font = '16px ' + UI_SANS;
    ctx.fillText(hit.def.desc, x + 86, 499, end - x - 102);
    drawDeliveryButton(BAG_RESUME, 'resume', 'P', '继续投递', '', true);
  } else {
    for (let i = g.start; i < g.end; i++) {
      const slot = pauseSlot(g, i);
      if (hit && hit.i === i) {
        ctx.strokeStyle = '#f8cf77'; ctx.lineWidth = 2;
        const side = 36 * g.scale + 3;
        ctx.strokeRect(slot.x - side / 2, slot.y - side / 2, side, side);
      }
      Sketch.pose(ctx, slot.x, slot.y);
      ctx.scale(g.scale, g.scale);
      drawItemIcon(ctx, 0, 0, slot.def);
      ctx.restore();
    }
  }
  if (pinned ? g.taken.length > 1 : g.pages > 1) {
    drawMailButton(BAG_PREV, '←', 'bagPrev');
    drawMailButton(pinned ? BAG_ITEM_NEXT : BAG_NEXT, '→', 'bagNext');
  }
  ctx.textAlign = 'center';
  ctx.font = 'bold 16px ' + UI_SANS; ctx.fillStyle = '#ffefce';
  if (pinned) {
    const hint = !IS_TOUCH && g.taken.length > 1 ? '← → 切换　·　点空白收起详情' : '点空白收起详情　·　保持暂停';
    ctx.fillText(hint, 276, 545, 480);
  } else {
    const pages = g.pages > 1 ? '　' + (g.page + 1) + '/' + g.pages : '';
    const hint = IS_TOUCH ? '点空白继续' : 'P 继续　·　I 解锁图鉴';
    const inspect = g.taken.length ? (IS_TOUCH ? '点邮票查看道具' : '点邮票或按 ← → 查看道具') : '切换窗口会自动暂停';
    const tip = hit ? hit.def.name + '　·　' + hit.def.desc + '　·　点击固定' : inspect + pages + '　·　' + hint;
    ctx.fillText(tip, W / 2, 523, W - 90);
  }
  const doc = pinned ? BAG_DOC : PAUSE_DOC_RECT;
  ctx.font = '15px ' + UI_SANS;
  ctx.fillStyle = G.hover.kind === 'doc' ? '#d8efff' : '#adcfed';
  ctx.fillText('更新日志与玩法说明 ↗', doc.x + doc.w / 2, doc.y + doc.h / 2, doc.w - 20);
  ctx.restore();
}

function lbTimeStr(ms) {
  const sec = ms / 1000;
  const m = Math.floor(sec / 60), s = sec - m * 60;
  return m + ':' + (s < 10 ? '0' : '') + s.toFixed(1);
}

// Right-hand pause panel: fastest-clear leaderboard from platform dynamic data.
function renderLeaderboardPanel(rx, py, rw) {
  ctx.font = '14px ' + UI_SANS;
  ctx.textAlign = 'center';
  const hint = msg => {
    ctx.fillStyle = 'rgba(200,186,158,0.6)';
    ctx.fillText(msg, rx + rw / 2, py + 96);
  };
  if (!LB.sdkPresent) { hint('排行榜仅在线上版可用'); return; }
  if (!LB.available) { hint('排行榜连接中…'); return; }
  if (!LB.rows) { hint(LB.error ? '排行榜加载失败' : '加载中…'); return; }
  if (!LB.rows.length) { hint('还没有人通关，冲第一个!'); return; }

  const meName = LB.me && LB.me.userName;
  const rowH = 27;
  ctx.font = '15px ' + UI_SANS;
  const drawRow = (rank, row, y) => {
    const self = row.player === meName;
    ctx.fillStyle = self ? '#f4c95d' : (rank === 1 ? '#e8b64a' : 'rgba(216,204,176,0.85)');
    ctx.textAlign = 'left';
    ctx.fillText(rank + '.', rx + 26, y);
    ctx.fillText(row.player + (self ? ' (我)' : ''), rx + 62, y);
    ctx.textAlign = 'right';
    // 讨伐过 dumate 的记录带荣誉后缀：主用时+(讨伐用时)
    ctx.fillText(lbTimeStr(row.timeMs)
      + (row.dumateMs ? '+(' + lbTimeStr(row.dumateMs) + ')' : ''), rx + rw - 26, y);
  };
  const top = LB.rows.slice(0, 8);
  top.forEach((row, i) => drawRow(i + 1, row, py + 18 + i * rowH));
  // own rank still shows when outside the top 8
  const myIdx = meName ? LB.rows.findIndex(r => r.player === meName) : -1;
  if (myIdx >= 8) drawRow(myIdx + 1, LB.rows[myIdx], py + 18 + 8 * rowH);
}

function renderPause() {
  const p = G.player;
  // The overlay used to appear in a single frame. It eases in over 0.15s and the
  // sheet drifts up 12px, so pausing reads as the run stopping rather than the
  // screen being swapped out from under the player. pauseAnim is reset in
  // setPaused, so every pause animates.
  const inK = clamp(G.pauseAnim / 0.15, 0, 1);
  ctx.save();
  // Only the world behind the sheet is still brightening down: the sheet itself
  // slides up at full opacity, so the readout is legible on the very first frame
  // (a whole-overlay fade made the panel a ghost for its first ~9 frames).
  ctx.fillStyle = 'rgba(14,25,38,' + (0.74 * inK).toFixed(3) + ')';
  ctx.fillRect(0, 0, W, H);
  ctx.translate(0, (1 - inK) * 12);
  ctx.textAlign = 'center';
  ctx.font = 'bold 58px ' + UI_SERIF;
  ctx.lineWidth = 9;
  ctx.strokeStyle = '#0f0a07';
  ctx.strokeText('暂 停', W / 2, 132);
  ctx.fillStyle = '#e8dcc0';
  ctx.fillText('暂 停', W / 2, 132);

  drawMailButton(REREAD_BOX, IS_TOUCH ? '重读来信' : 'L · 重读来信', 'reread');
  if (G.slotRaw && !G.saveWarning) {
    drawMailButton(PAUSE_TITLE_BOX, (IS_TOUCH ? '' : 'M · ') + '回到标题', 'title');
  }
  ctx.font = '15px ' + UI_SANS; ctx.fillStyle = '#dbc9aa';
  ctx.fillText(G.saveWarning || (G.room.cleared && !G.checkpointPending
    ? '已保存至当前房间 · 续局不上榜' : '续局从上个安全点重打本房 · 不上榜'), W / 2, 49, 760);

  // attribute sheet (left); leaderboard (right) only when the platform SDK is present.
  // Each attribute carries a bar whose middle tick is *this character's* starting
  // value, because a bare "3.5 攻击力" never answered the only question a player
  // has — is that more or less than I began with? makePlayer is pure, so asking
  // it for the baseline here is safe.
  const base = makePlayer(p.charId);
  const rows = [
    ['生命', G.floorCurse === 'unknown' ? '???'
      : p.hp / 2 + ' / ' + p.maxHp / 2 + ' 心'
      + (p.soulHp > 0 ? '　+ ' + (p.soulHp / 2) + ' 魂心' : ''), null, null],
    ['攻击力', p.damage.toFixed(1), p.damage, base.damage],
    ['射速', (1 / p.fireDelay).toFixed(2) + ' 发/秒', 1 / p.fireDelay, 1 / base.fireDelay],
    ['弹速', String(Math.round(p.shotSpeed)), p.shotSpeed, base.shotSpeed],
    ['射程', String(Math.round(p.range)), p.range, base.range],
    ['移速', String(Math.round(p.moveSpeed)), p.moveSpeed, base.moveSpeed],
  ];
  // Character meters (怒气 / 魂火 / 复活) only ever existed in the HUD during play,
  // so pausing to take stock was the one moment they were invisible. They share a
  // single extra row so the panel never grows into the item grid below it.
  const meters = [];
  if (p.charId === 'rage') meters.push('怒气 ' + (rageBerserk(p) ? '暴走中' : Math.round((p.rageMeter || 0) * 100) + '%'));
  if (p.charId === 'dark') meters.push('魂火 ' + ((p.soulSparks || 0) % 3) + '/3');
  if (p.extraLives > 0) meters.push('复活 ' + p.extraLives + ' 次');
  if (meters.length) rows.push(['状态', meters.join('　'), null, null]);
  const rowH = rows.length > 6 ? 27 : 30;
  const boxY = 152, boxH = rows.length * rowH + 96;
  const showBoard = LB.sdkPresent;
  const lw = 432, lx = showBoard ? 44 : (W - lw) / 2;
  const px = lx + 26, py = boxY + 34;
  const rx = 500, rw = 416;
  Tidebook.panel(ctx, lx, boxY, lw, boxH);
  if (showBoard) Tidebook.panel(ctx, rx, boxY, rw, boxH);

  ctx.font = 'bold 15px ' + UI_SANS;
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffdb91';
  const curseTag = G.floorCurse ? '　·　' + FLOOR_CURSES[G.floorCurse].name : '';
  ctx.fillText(FLOOR_NAMES[G.floorNum - 1] + '　第 ' + G.floorNum + ' / ' + FLOOR_COUNT + ' 层' + curseTag, px, py - 8, 380);
  // 难度与楼层分行，给窄屏的放大字体留出行距。
  ctx.font = '13px ' + UI_SANS;
  ctx.fillStyle = '#c8ded4';
  ctx.fillText('难度 ' + diffDef().label, px, py + 14);
  // 恢复字体：下面的属性行沿用当前 canvas 字体，不还原会把整张表缩成 13px
  ctx.font = 'bold 15px ' + UI_SANS;
  if (showBoard) ctx.fillText('最速通关榜', rx + 26, py - 12);
  rows.forEach(([k, v, cur, baseV], i) => {
    const y = py + 40 + i * rowH;
    ctx.fillStyle = 'rgba(216,204,176,0.8)';
    ctx.fillText(k, px, y);
    // relative bar: half length = exactly the character's baseline
    if (cur != null && baseV) {
      const bx = px + 84, bw = 128, by = y - 3;
      const rel = cur / baseV;
      ctx.fillStyle = 'rgba(10,8,6,0.6)';
      ctx.fillRect(bx, by, bw, 6);
      ctx.fillStyle = rel > 1.02 ? '#7fd8a8' : (rel < 0.98 ? '#e8452f' : '#c9a437');
      ctx.fillRect(bx, by, bw * clamp(rel / 2, 0, 1), 6);
      ctx.fillStyle = 'rgba(240,230,210,0.75)';
      ctx.fillRect(bx + bw / 2 - 1, by - 3, 2, 12);   // the baseline tick
      if (Math.abs(rel - 1) > 0.02) {
        ctx.font = 'bold 11px ' + UI_SANS;
        ctx.textAlign = 'right';
        ctx.fillStyle = rel > 1 ? 'rgba(127,216,168,0.9)' : 'rgba(232,69,47,0.9)';
        ctx.fillText((rel > 1 ? '+' : '') + Math.round((rel - 1) * 100) + '%', px + 296, y);
        ctx.font = 'bold 15px ' + UI_SANS;
        ctx.textAlign = 'left';
      }
    }
    ctx.textAlign = 'right';
    ctx.fillStyle = '#efe6d2';
    ctx.fillText(v, px + 380, y);
    ctx.textAlign = 'left';
    ctx.strokeStyle = 'rgba(120,100,72,0.25)';
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(px, y + 8); ctx.lineTo(px + 380, y + 8); ctx.stroke();
  });
  // run summary sits at the bottom of the left panel
  ctx.textAlign = 'center';
  ctx.font = '14px ' + UI_SANS;
  ctx.fillStyle = 'rgba(200,186,158,0.75)';
  ctx.fillText('道具 ' + G.stats.items + ' 件　击杀 ' + G.stats.kills + '　金币 ' + p.coins +
    '　时间 ' + fmtTime(G.stats.time) + '　种子 ' + G.seedStr, lx + lw / 2, py + 47 + rows.length * rowH, lw - 26);

  if (showBoard) renderLeaderboardPanel(rx, py, rw);
  else drawFoldGuide(ctx);

  renderPauseBag();
  ctx.restore();
}

// ---------------- dumate：终极抉择界面 ----------------
// 击杀 MEGA dodo 且全部角色都通关过之后弹出（js/game-flow.js openDumateOffer）。
// 键盘 ←→/AD 换选项、Enter/空格确认；鼠标与触屏直接点选项框。
const DUMATE_OFFER_BTNS = [
  { x: W / 2 - 330, y: 392, w: 310, h: 104, label: '留下旧地址', sub: '挑战 dumate · 战败按死亡结算' },
  { x: W / 2 + 20, y: 392, w: 310, h: 104, label: '把信寄出', sub: '立即结算普通胜利' },
];
function dumateOfferHit(cx, cy) {
  for (let i = 0; i < DUMATE_OFFER_BTNS.length; i++) {
    const b = DUMATE_OFFER_BTNS[i];
    if (cx >= b.x && cx <= b.x + b.w && cy >= b.y && cy <= b.y + b.h) return i;
  }
  return -1;
}

function renderDumateOffer() {
  const off = G.dumateOffer;
  if (!off) return;
  const t = performance.now() / 1000;
  ctx.save();
  ctx.fillStyle = 'rgba(4,4,10,0.82)';
  ctx.fillRect(0, 0, W, H);
  const rad = ctx.createRadialGradient(W / 2, 190, 30, W / 2, 190, 320);
  rad.addColorStop(0, 'rgba(110,126,240,0.3)');
  rad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = rad;
  ctx.fillRect(0, 0, W, H);
  // dumate 在门口悬浮着等答复
  ctx.save();
  ctx.translate(W / 2, 176 + Math.sin(t * 1.6) * 6);
  drawDumateBody(ctx, 70, t, {});
  ctx.restore();
  ctx.textAlign = 'center';
  ctx.font = 'bold 40px ' + UI_SERIF;
  ctx.lineWidth = 8;
  ctx.strokeStyle = '#05050c';
  ctx.strokeText('dumate', W / 2, 306);
  ctx.fillStyle = '#aab6ff';
  ctx.fillText('dumate', W / 2, 306);
  ctx.font = '16px ' + UI_SANS;
  ctx.fillStyle = 'rgba(216,214,236,0.9)';
  ctx.fillText('蓝鲸城第一次开口了。它叫 dumate。它正按约定划去旧镇的名字。', W / 2, 66, 840);
  ctx.fillText('“你的眼泪，不过是一次又一次否认现实。”', W / 2, 338);
  ctx.fillText('dodo　“我知道家搬走了。我想把回信的地址留下。”', W / 2, 368, 760);
  const ready = performance.now() - off.openedAt > 900;
  DUMATE_OFFER_BTNS.forEach((b, i) => {
    // the choice responds to the pointer the same way the keyboard selection does
    const sel = off.sel === i || (G.hover.kind === 'offer' && G.hover.idx === i);
    ctx.fillStyle = sel ? 'rgba(38,40,74,0.92)' : 'rgba(14,14,24,0.85)';
    ctx.strokeStyle = sel ? (i === 0 ? '#8f9df5' : '#f4d03f') : '#33334a';
    ctx.lineWidth = sel ? 3.5 : 2;
    ctx.beginPath(); ctx.rect(b.x, b.y, b.w, b.h); ctx.fill(); ctx.stroke();
    ctx.font = 'bold 24px ' + UI_SERIF;
    ctx.fillStyle = sel ? '#f3ecd8' : 'rgba(200,196,214,0.75)';
    ctx.fillText(b.label, b.x + b.w / 2, b.y + 44);
    ctx.font = '13px ' + UI_SANS;
    ctx.fillStyle = sel ? 'rgba(216,214,236,0.9)' : 'rgba(160,156,178,0.7)';
    ctx.fillText(b.sub, b.x + b.w / 2, b.y + 72, b.w - 16);
  });
  ctx.font = 'bold 16px ' + UI_SERIF;
  ctx.fillStyle = ready && Math.sin(t * 5) > -0.3 ? '#efe6d2' : 'rgba(239,230,210,0.35)';
  ctx.fillText(IS_TOUCH ? '点击选项做出抉择' : '← → 选择　·　Enter 确认　·　也可直接点击', W / 2, H - 40);
  ctx.restore();
}

// ---------------- dumate：斩杀特写 ----------------
// 血条清零后 dumate 并没有死：画面压暗，它瞬移到 dodo 面前，
// 一记斩击带走玩家。时间轴见 game-flow.js 的 updateDumateExec。
function renderDumateExec() {
  const ex = G.dumateExec;
  if (!ex) return;
  const t = ex.t;
  ctx.save();
  // 战场沉入黑暗
  ctx.fillStyle = 'rgba(3,3,8,' + (clamp(t / 0.9, 0, 1) * 0.8) + ')';
  ctx.fillRect(0, 0, W, H);
  // 特写从 0.9s 起浮现
  const k = clamp((t - 0.9) / 0.5, 0, 1);
  if (k > 0) {
    ctx.save();
    ctx.globalAlpha = k;
    const rad = ctx.createRadialGradient(W / 2, H / 2 - 20, 60, W / 2, H / 2 - 20, 380);
    rad.addColorStop(0, 'rgba(110,126,240,0.28)');
    rad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = rad;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();

    // dodo 特写：挨了那一击就倒下
    const slashed = ex.slashed;
    ctx.save();
    ctx.globalAlpha = k;
    ctx.translate(W / 2 - 120, H / 2 + 46);
    ctx.scale(2.6, 2.6);
    if (slashed) { ctx.rotate(1.25); ctx.translate(0, -6); }
    const ap = G.player.appearance || {};
    drawDodo(ctx, 0, 0, { walk: 0, moving: false, aimX: slashed ? 0 : 1, aimY: 0,
      headColor: ap.headColor, eyeColor: ap.eyeColor, brow: ap.brow, hurtFlash: slashed });
    if (slashed) {   // 蜡笔叉眼，盖在原本的瞳孔上
      ctx.strokeStyle = '#17110c';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(-12.2, -21.5); ctx.lineTo(-5.8, -15.5);
      ctx.moveTo(-5.8, -21.5); ctx.lineTo(-12.2, -15.5);
      ctx.moveTo(-0.5, -20); ctx.lineTo(5.5, -14);
      ctx.moveTo(5.5, -20); ctx.lineTo(-0.5, -14);
      ctx.stroke();
    }
    ctx.restore();

    // dumate 特写：材质化闪烁着靠近，斩击后凑得更近
    ctx.save();
    ctx.globalAlpha = slashed ? 1 : k * (0.7 + 0.3 * Math.abs(Math.sin(t * 26)));
    ctx.translate(W / 2 + 150 - (slashed ? 26 : k * 18), H / 2 - 40 + Math.sin(t * 2.2) * 5);
    drawDumateBody(ctx, 120, t, { mouthOpen: slashed ? 0.6 : 0 });
    ctx.restore();

    if (slashed) {
      const st = t - 1.6;
      // 斩击闪白
      if (st < 0.14) {
        ctx.save();
        ctx.globalAlpha = 1 - st / 0.14;
        ctx.fillStyle = '#dfe6ff';
        ctx.fillRect(0, 0, W, H);
        ctx.restore();
      }
      // 斩痕划过 dodo
      ctx.save();
      ctx.globalAlpha = clamp(1 - st / 1.1, 0, 1);
      ctx.lineCap = 'round';
      ctx.strokeStyle = '#aab6ff';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(W / 2 - 260, H / 2 - 150);
      ctx.lineTo(W / 2 + 40, H / 2 + 130);
      ctx.stroke();
      ctx.strokeStyle = '#eef1ff';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(W / 2 - 248, H / 2 - 152);
      ctx.lineTo(W / 2 + 52, H / 2 + 128);
      ctx.stroke();
      ctx.restore();
      if (t > 2.1) {
        ctx.save();
        ctx.globalAlpha = clamp((t - 2.1) / 0.4, 0, 1);
        ctx.textAlign = 'center';
        ctx.font = 'bold 22px ' + UI_SERIF;
        ctx.fillStyle = '#aab6ff';
        ctx.fillText('蓝光劈开了 dodo 出生的那张退信单。', W / 2, H - 92);
        ctx.restore();
      }
    }
  }
  // 收尾淡出到黑，等结算纸接场
  const fade = clamp((t - 2.5) / 0.9, 0, 1);
  if (fade > 0) {
    ctx.fillStyle = 'rgba(0,0,0,' + fade + ')';
    ctx.fillRect(0, 0, W, H);
  }
  ctx.restore();
}

// ---------------- main loop ----------------
let lastT = performance.now();
function loop(t) {
  const dt = Math.min(1 / 30, (t - lastT) / 1000);
  lastT = t;
  if (G.paused) G.pauseAnim += dt;
  else if (G.state === 'play') updatePlay(dt);
  else {
    if (G.state === 'menu') G.menuAnim += dt;
    if (G.state === 'dumateExec') updateDumateExec(dt);
    updateParticles(G, dt);
    G.shake = Math.max(0, G.shake - dt * 40);
  }
  // screen damage bloom decays on wall-clock time so it also fades on the death
  // screen, where updatePlay no longer runs
  G.hurtT = Math.max(0, (G.hurtT || 0) - dt);
  // hover is re-derived every frame: hit regions appear and disappear with the
  // game state (pause panel, dumate choice) while the pointer sits still
  refreshHover();
  // ticked here so leaving the end screen (which happens outside renderStatsPaper)
  // resets the sheet's entrance timer — see endAnimK
  endAnimK();
  syncTouchButtons();
  syncAnnounce();
  syncMusic();
  render();
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
