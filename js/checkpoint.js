'use strict';

// 单槽只保存局内状态。局外累计、角色通关和解锁始终以 dodo_meta_v1 为准。
const RUN_KEY = 'dodo_run_v1';
const RUN_VERSION = 1;
const CONTINUE_BOX = { x: 178, y: 418, w: 355, h: 55 };
const REPLACE_YES = { x: 494, y: 331, w: 244, h: 64 };
const REPLACE_NO = { x: 222, y: 331, w: 244, h: 64 };
const PAUSE_TITLE_BOX = { x: 620, y: 78, w: 232, h: 56 };
const ROOM_KINDS = ['normal', 'boss', 'shop', 'miniboss', ...PEACEFUL_KINDS];

function startButton() {
  return G.continueInfo ? { x: 548, y: 418, w: 234, h: 55 } : START_BOX;
}

function packCheckpoint(safe, revision) {
  const p = G.player;
  const ids = new Map(G.floor.rooms.map((r, i) => [r, i]));
  const packItem = o => ({ ...o, def: o.def ? o.def.id : null });
  const rooms = G.floor.rooms.map(r => {
    const { _base, bossDef, doors, pedestals, shopItems, ...data } = r;
    const links = {};
    for (const side in doors) links[side] = ids.get(doors[side]);
    return { ...data, doors: links, bossDef: bossDef && bossDef.id,
      enemiesSpawned: !!(r.cleared && r.enemiesSpawned),
      pedestals: pedestals.map(packItem), shopItems: shopItems && shopItems.map(packItem) };
  });
  return JSON.stringify({
    version: RUN_VERSION, id: G.runId, revision, seed: G.seedStr, tainted: G.devTainted,
    difficulty: DIFF_KEY, floorNum: G.floorNum, hard: G.hardFloor, curse: G.floorCurse,
    floorDamage: G.floorDamage, start: ids.get(G.floor.start), current: ids.get(safe.room), rooms,
    player: { ...p, x: safe.x, y: safe.y, vx: 0, vy: 0, active: p.active && packItem(p.active) },
    stats: { kills: G.stats.kills, items: G.stats.items,
      time: Math.max(0, ((G.paused ? G.pauseStart : performance.now()) - G.stats.startTime) / 1000) },
    unlocks: G.newUnlocks.map(u => u.id),
  });
}

// 完整校验、恢复定义和双向房门以后才替换运行中的对象。载入不触发进房、发奖或重摇。
function unpackCheckpoint(raw) {
  const s = JSON.parse(raw);
  const check = valid => { if (!valid) throw new Error('损坏'); };
  const count = n => Number.isSafeInteger(n) && n >= 0;
  const record = o => o && typeof o === 'object' && !Array.isArray(o);
  const point = o => record(o) && Number.isFinite(o.x) && Number.isFinite(o.y);
  const onFloor = o => point(o) && o.x >= FLOOR_X && o.x <= FLOOR_X + FLOOR_W &&
    o.y >= FLOOR_Y && o.y <= FLOOR_Y + FLOOR_H;
  const lookup = (defs, id) => typeof id === 'string' && Object.prototype.hasOwnProperty.call(defs, id) && defs[id];
  check(s && s.version === RUN_VERSION && typeof s.id === 'string' && s.id && count(s.revision));
  check(typeof s.seed === 'string' && s.seed.length > 0 && s.seed.length <= 16 &&
    DIFF_ORDER.includes(s.difficulty) && typeof s.tainted === 'boolean' && typeof s.hard === 'boolean');
  check(count(s.floorNum) && s.floorNum >= 1 && s.floorNum <= FLOOR_COUNT &&
    (s.curse === null || lookup(FLOOR_CURSES, s.curse)) && count(s.floorDamage));
  check(s.stats && count(s.stats.kills) && count(s.stats.items) && Number.isFinite(s.stats.time) && s.stats.time >= 0);
  const p = s.player;
  check(onFloor(p) && lookup(CHAR_BY_ID, p.charId) && record(p.appearance) && record(p.transforms));
  const base = makePlayer(p.charId);
  // Version 1 saves predate the walk and recoil poses. Resume at rest.
  Object.assign(p, { gait: base.gait, shotPose: null, hitX: 0, hitY: 0 });
  for (const k in base) {
    if (typeof base[k] === 'number') check(Number.isFinite(p[k]));
    if (typeof base[k] === 'boolean') check(typeof p[k] === 'boolean');
  }
  check(p.r === base.r && p.hp > 0 && p.hp <= p.maxHp && p.maxHp <= 24 && count(p.coins) && count(p.bombs)
    && p.damage > 0 && p.fireDelay > 0 && p.moveSpeed > 0 && p.shotSpeed > 0 && p.range > 0 && p.tearSize > 0
    && count(p.hp) && count(p.maxHp) && count(p.soulHp) && p.soulHp <= 12 && p.multishot >= 1 && p.multishot <= 9 && count(p.multishot)
    && count(p.orbitals) && p.orbitals <= 6 && count(p.familiars) && p.familiars <= 4);
  check(Array.isArray(p.itemsTaken) && p.itemsTaken.every(id => lookup(ITEM_BY_ID, id)));
  if (p.active) {
    const def = lookup(ACTIVE_BY_ID, p.active.def);
    check(def && count(p.active.charge) && p.active.charge <= def.cost);
    p.active.def = def;
  }
  if (p.charId === 'gambler') check(p.gambleMod && ['damage', 'moveSpeed', 'range', 'shotSpeed', 'luck', 'fireMul']
    .every(k => Number.isFinite(p.gambleMod[k])) && p.gambleMod.fireMul > 0);
  check(Array.isArray(s.unlocks));
  s.unlocks = s.unlocks.map(id => UNLOCK_DEFS.find(u => u.id === id));
  check(s.unlocks.every(Boolean));
  const rooms = s.rooms;
  check(Array.isArray(rooms) && rooms.length > 1 && rooms.length <= 64 && count(s.current) && count(s.start));
  const restoreItem = o => {
    check(onFloor(o) && Number.isFinite(o.anim));
    if (o.def != null) {
      const def = lookup(ITEM_BY_ID, o.def) || lookup(ACTIVE_BY_ID, o.def);
      check(def);
      o.def = def;
    }
    return o;
  };
  for (const r of rooms) {
    check(r && ROOM_KINDS.includes(r.kind) && count(r.seed) && typeof r.cleared === 'boolean' &&
      Number.isInteger(r.gx) && Number.isInteger(r.gy) && record(r.doors) && (!r.hiddenSides || record(r.hiddenSides)));
    check((r.rerolls == null || count(r.rerolls)) && (r.paidGuards == null || count(r.paidGuards)));
    check(Array.isArray(r.rocks) && r.rocks.every(o => o && count(o.cx) && count(o.cy) && o.cx < COLS && o.cy < ROWS));
    check(Array.isArray(r.stains) && r.stains.every(o => point(o) && Number.isFinite(o.r)));
    check(Array.isArray(r.pickups) && r.pickups.every(o => onFloor(o) && Number.isFinite(o.anim) &&
      ['heart', 'halfheart', 'soulheart', 'coin', 'bomb', 'battery', 'soulflame', 'chest'].includes(o.kind)));
    check(Array.isArray(r.pedestals) && (!r.trapdoor || onFloor(r.trapdoor)) &&
      (!r.trapdoorHard || (r.trapdoor && onFloor(r.trapdoorHard))));
    if (r.kind === 'boss' && r.cleared) {
      check(s.floorNum < FLOOR_COUNT && r.trapdoor && !!r.trapdoorHard === !!BRANCH_FLOORS[s.floorNum]);
    }
    for (const o of r.pedestals) {
      restoreItem(o);
      // 续局不会再次执行进房逻辑，当前房间不能留下尚未生成的道具。
      check(o.def || o.taken || (r !== rooms[s.current] && (o.pendingActive || o.pendingRandom)));
      if (o.savedCharge != null) check(o.def.active && count(o.savedCharge) && o.savedCharge <= o.def.cost);
    }
    if (r.shopStocked || r.shopItems != null) check(r.kind === 'shop' && Array.isArray(r.shopItems));
    for (const o of r.shopItems || []) {
      restoreItem(o);
      check(count(o.price) && o.price > 0 && typeof o.taken === 'boolean');
      if (o.kind === 'item' || o.kind === 'active') check(o.def && !!o.def.active === (o.kind === 'active'));
      else check(!o.def && ['heart', 'bomb', 'battery'].includes(o.kind) &&
        typeof o.name === 'string' && typeof o.desc === 'string');
      o.near = false;
    }
    if (r.bossDef) {
      r.bossDef = [...BOSS_DEFS, DUMATE_DEF].find(d => d.id === r.bossDef);
      check(r.bossDef);
    }
    r._base = null;
    for (const [side, idx] of Object.entries(r.doors)) {
      const dir = DIRS.find(d => d.side === side), next = rooms[idx];
      check(dir && count(idx) && next && r.gx + dir.dx === next.gx && r.gy + dir.dy === next.gy);
      r.doors[side] = next;
    }
    for (const side in r.hiddenSides) check(r.doors[side] && r.hiddenSides[side] === true);
  }
  check(rooms[s.start] && rooms[s.start].kind === 'start' && rooms[s.current] && rooms[s.current].cleared);
  const visited = new Set([rooms[s.start]]);
  for (const room of visited) for (const [side, next] of Object.entries(room.doors)) {
    check(next.doors[OPP[side]] === room &&
      !!(room.hiddenSides && room.hiddenSides[side]) === !!(next.hiddenSides && next.hiddenSides[OPP[side]]));
    visited.add(next);
  }
  check(visited.size === rooms.length && rooms.some(r => r.kind === 'boss'));
  return s;
}

function refreshCheckpoint() {
  G.continueInfo = null;
  G.slotStale = false;
  G.slotRunId = null;
  G.saveWarning = '';
  try { G.slotRaw = localStorage.getItem(RUN_KEY); }
  catch (err) { G.slotRaw = null; G.saveWarning = '浏览器已禁用存储，仍可新开，本局无法续存'; return; }
  if (G.slotRaw === null) return;
  try {
    const data = JSON.parse(G.slotRaw);
    if (data && data.version != null && data.version !== RUN_VERSION) {
      G.saveWarning = '存档版本不支持，可另开新局';
      return;
    }
    const s = unpackCheckpoint(G.slotRaw);
    G.continueInfo = { charId: s.player.charId, floor: s.floorNum, tainted: s.tainted };
  } catch (err) { G.saveWarning = '续局存档损坏，可另开新局，旧解锁不受影响'; }
}

// 多标签页在保存、读档和结算前都核对刚才看到的版本，旧页面不能复活已经结束的局。
function ownsCheckpoint() {
  if (G.slotStale) return false;
  try {
    if (localStorage.getItem(RUN_KEY) === G.slotRaw) return true;
    G.slotStale = true;
    G.saveWarning = '另一页面已更新存档，本页停止保存和记分';
  } catch (err) { G.saveWarning = '存储不可用，本局无法续存'; }
  return false;
}

function writeCheckpoint(raw) {
  if (!ownsCheckpoint()) return false;
  try {
    localStorage.setItem(RUN_KEY, raw);
    G.slotRaw = raw;
    G.slotRunId = G.runId;
    G.saveWarning = '';
    return true;
  } catch (err) { G.saveWarning = '存储空间不足或不可用，未能更新续局'; return false; }
}

function saveCheckpoint(transaction = false) {
  if (G.state !== 'play' || !G.room || !G.floor.rooms.includes(G.room) || G.player.hp <= 0) return false;
  const guardedSale = transaction && G.room.kind === 'shop' && !G.room.cleared;
  if (!G.room.cleared && !guardedSale) return false;
  if (G.liveBombs.length && !guardedSale) { G.checkpointPending = true; return false; }
  // 守卫还在时成交也保存货架和付款，续局回上一个安全房，进店要重新迎战。
  const safe = guardedSale ? G.safePoint : { room: G.room, x: G.player.x, y: G.player.y };
  if (!safe || !G.floor.rooms.includes(safe.room) || !safe.room.cleared) return false;
  G.checkpointPending = false;
  if (!guardedSale && !Object.values(DOOR_POS).some(d => dist(d.x, d.y, safe.x, safe.y) < 30)) G.safePoint = safe;
  if (!ownsCheckpoint()) return false;
  if (!G.devTainted && !G.slotStale) metaSave();
  return writeCheckpoint(packCheckpoint(safe, ++G.slotRevision));
}

function expireCheckpoint() {
  // 新局首次写入失败时，槽里仍是旧局。结算不能把它一并清掉。
  if (!ownsCheckpoint() || G.slotRunId !== G.runId) return;
  try {
    localStorage.removeItem(RUN_KEY);
    G.slotRunId = G.slotRaw = G.continueInfo = null;
  } catch (err) { G.saveWarning = '浏览器阻止了清除续局'; }
}

function resumeCheckpoint() {
  if (G.state !== 'menu') return;
  if (!G.continueInfo || !ownsCheckpoint()) { refreshCheckpoint(); return; }
  let s;
  try { s = unpackCheckpoint(G.slotRaw); } catch (err) { refreshCheckpoint(); return; }
  const current = s.rooms[s.current];
  releaseInput();
  Object.assign(G, {
    state: 'play', paused: false, unlockPanel: false, mail: null, confirmReplace: false,
    player: s.player, charIdx: CHAR_DEFS.findIndex(c => c.id === s.player.charId),
    runId: s.id, slotRunId: s.id, slotRevision: s.revision, resumed: true, devTainted: s.tainted || G.dev,
    seedStr: s.seed, runSeed: seedFromString(s.seed), pendingSeedStr: null,
    stats: { ...s.stats, startTime: performance.now() - s.stats.time * 1000 },
    newUnlocks: s.unlocks, unlockPopups: [], hardFloor: s.hard, floorNum: s.floorNum,
    floor: { rooms: s.rooms, start: s.rooms[s.start], hard: s.hard, depth: s.floorNum, name: FLOOR_NAMES[s.floorNum - 1] },
    room: current, floorCurse: s.curse, floorDamage: s.floorDamage,
    safePoint: { room: current, x: s.player.x, y: s.player.y }, checkpointPending: false,
    floorIntro: null, letter: null, fold: null, bossFightHurt: false, deathSource: null,
    dumateOffer: null, dumateExec: null, dumateWin: false, dumatePreTime: 0,
    shake: 0, freeze: 0, fadeT: 0, hurtT: 0, enemies: [], tears: [], eshots: [], beams: [],
    lasers: [], particles: [], orbits: [], familiars: [], liveBombs: [],
    toast: { title: '继续投递', desc: s.tainted || G.dev ? '本局不解锁、不上榜' : '保留解锁资格 · 续局不上榜', t: 2.5 },
  });
  G.menuRot = G.menuRotT = G.charIdx;
  G.continueInfo = null;
  LB.submitState = null;
  setDifficulty(s.difficulty);
  applyFloorTheme(s.floorNum);
  buildRoomBase(current);
  touchUI.classList.remove('overlay');
  saveCheckpoint();
  SFX.start();
}

function beginNewDelivery() {
  G.confirmReplace = false;
  if (!META.introSeen) openMail('intro');
  else startRun();
}

function renderReplacePrompt() {
  ctx.save();
  ctx.fillStyle = 'rgba(8,6,4,0.86)'; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#efe1c0'; ctx.fillRect(151, 145, 658, 286);
  ctx.textAlign = 'center'; ctx.fillStyle = '#523723';
  ctx.font = 'bold 28px ' + UI_SERIF; ctx.fillText('要覆盖原来的投递吗？', W / 2, 219);
  ctx.font = '18px ' + UI_SANS;
  ctx.fillText('新局开始后，原来的进度将无法恢复。局外解锁保留。', W / 2, 269, 600);
  drawMailButton(REPLACE_NO, IS_TOUCH ? '取消' : 'Esc · 取消', 'keep');
  drawMailButton(REPLACE_YES, IS_TOUCH ? '确认新开' : 'Enter · 确认新开', 'replace', true);
  ctx.restore();
}

refreshCheckpoint();
window.addEventListener('storage', e => {
  if (e.key === META_KEY && e.newValue) metaLoad();
  if (e.key !== RUN_KEY && e.key !== null) return;
  if (G.state === 'menu') {
    const previous = G.slotRaw;
    G.confirmReplace = false;
    refreshCheckpoint();
    // 另一页在开场期间存了新局，跳过旧开场不能代替覆盖确认。
    if (G.slotRaw !== null && G.slotRaw !== previous && G.mail && G.mail.kind === 'intro') {
      G.mail = null;
      releaseInput();
    }
  }
  else if (['play', 'dumateOffer', 'dumateExec'].includes(G.state)) ownsCheckpoint();
});
