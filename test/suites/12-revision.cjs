'use strict';
const { section, ok, frames } = require('../helpers.cjs');

module.exports = async ({ page }) => {
  section('预警、冻结与确认');
  const combat = await page.evaluate(() => {
    const out = {};
    G.charIdx = 0; G.dev = false; setDifficulty('normal'); startRun();
    const p = G.player;
    let matched = 0;
    const boss = makeBoss(bossDefForFloor(1), 380, 236);
    boss.spawnT = 0;
    for (let i = 0; i < 8; i++) for (const radius of [79, 80, 81]) {
      Object.assign(p, { x: 470, y: 300, hp: 6, invuln: 0 });
      Object.assign(boss, { phase: 3, t: 0.5, z: 400, mark: { x: 460, y: 280, r: SLAM_RADIUS } });
      BOSS_ATTACKS.slam(G, boss, 0.1);
      const follows = boss.mark.x === p.x && boss.mark.y === p.y && !boss.mark.locked;
      p.x += 8;
      BOSS_ATTACKS.slam(G, boss, 0.1);
      const { x, y, r } = boss.mark;
      p.x = x + Math.cos(i * Math.PI / 4) * radius;
      p.y = y + Math.sin(i * Math.PI / 4) * radius;
      BOSS_ATTACKS.slam(G, boss, 0.1);
      const locked = boss.mark.locked && boss.mark.x === x && boss.mark.y === y;
      const arcs = [];
      const orig = ctx.arc;
      ctx.arc = function(cx, cy, rad, ...args) {
        if (rad === 80) arcs.push([cx, cy, ctx.getLineDash().length]);
        orig.call(this, cx, cy, rad, ...args);
      };
      try { drawBossByDef(ctx, boss); } finally { delete ctx.arc; }
      for (let t = 0; t < 180; t++) if (BOSS_ATTACKS.slam(G, boss, 1 / 60)) break;
      if (follows && locked && r === 80 && arcs.some(a => a[0] === x && a[1] === y && a[2] === 0) &&
        boss.x === x && boss.y === y && p.hp === (radius < 80 ? 4 : 6)) matched++;
    }
    out.slam = matched === 24;
    out.knight = [-1, 1].every(faceX => {
      const k = { type: 'knight', faceX, faceY: 0 };
      return knightBlocksTear(k, -faceX, 0) && !knightBlocksTear(k, faceX, 0) &&
        !knightBlocksTear(k, 0, -1) && !knightBlocksTear(k, 0, 1);
    });
    Object.assign(p, { x: 620, y: 300, hp: 6, invuln: 0 });
    const mob = makeEnemy('gaper', 440, 300, 1);
    const contact = makeEnemy('gaper', p.x, p.y, 1);
    mob.spawnT = contact.spawnT = 0;
    mob.slowT = 1.6;
    Object.assign(boss, { x: 200, y: 180, state: 'attack', atk: 'ring', phase: 1, t: 0.4,
      casts: [{ atk: 'ring', ctx: Object.assign(Object.create(boss), { phase: 1, t: 0.3, data: { waves: 2 } }) }] });
    G.enemies = [mob, boss, contact]; G.eshots = [];
    addEnemyLaser(G, { owner: boss, x: 180, y: 180, warm: 0.5 });
    ACTIVE_BY_ID.act_freeze.use(G);
    const later = makeEnemy('gaper', 730, 350, 1);
    later.spawnT = 0; G.enemies.push(later);
    updateEnemies(G, 0, 0.1);
    for (let i = 0; i < 294; i++) {
      updateEnemies(G, 1 / 60); updateLasers(G, 1 / 60);
      if (i === 0) { out.newEnemy = later.x !== 730; later.dead = true; }
    }
    out.freeze = p.hp === 6 && !mob.freezeT && !mob.slowT && mob.x === 440 && mob.y === 300 &&
      boss.t === 0.4 && boss.casts[0].ctx.t === 0.3 && G.lasers[0].warm === 0.5 && !G.eshots.length;
    addEnemyTear(G, p.x - 1, p.y, 0, 60, 6, 1);
    updateEnemyShots(G, 1 / 60);
    out.shots = p.hp === 5;
    G.enemies = [mob, boss];
    updateEnemies(G, 1 / 60); updateLasers(G, 1 / 60);
    out.thaw = boss.t < 0.4 && boss.casts[0].ctx.t < 0.3 && mob.x > 440 && G.lasers[0].warm < 0.5;
    startRun();
    const room = G.room, player = G.player;
    const pd = { x: player.x, y: player.y, def: ACTIVE_BY_ID.act_freeze, anim: 0 };
    room.pedestals.push(pd);
    equipActive(player, ACTIVE_BY_ID.act_bomb_bag); player.active.charge = 1;
    updatePlay(0.01);
    out.wait = player.active.def.id === 'act_bomb_bag' && roomAction().target === pd;
    player.x += 80; confirmRoomAction();
    out.cancel = G.stats.items === 0 && !roomAction();
    player.x -= 80; confirmRoomAction();
    pd.swapT = 0; confirmRoomAction();
    out.swap = player.active.charge === 1 && player.active.def.id === 'act_bomb_bag' && G.stats.items === 1;
    room.pedestals = [];
    player.x = W / 2; player.y = H / 2;
    enterRoom(G.floor.rooms.find(r => r.kind === 'boss'), 'N');
    player.x = W / 2; player.y = H / 2;
    damageEnemy(G, G.enemies[0], 1e6, 0, 0);
    updatePlay(0.01);
    out.hatch = G.floorNum === 1 && G.room.trapdoor.blocked;
    player.x += 60; updatePlay(0.01); player.x -= 60; updatePlay(0.01);
    out.hatch = out.hatch && G.floorNum === 2;
    startRun();
    return out;
  });
  ok('移动锁点、实线圆与八向 79 / 80 / 81 像素判定一致', combat.slam);
  ok('骑士朝左或朝右时只挡正面，背后与上下两侧均能命中', combat.knight);
  ok('寒冬独立计时 5 秒，停接触、主副招及预热，减速正常结束', combat.freeze);
  ok('施放后生成的敌人仍移动', combat.newEnemy);
  ok('寒冬期间已发射的子弹仍会命中', combat.shots);
  ok('解冻后从冻结前的动作和预热继续', combat.thaw);
  ok('主动替换等待确认，走开取消，换回保留充能且不重复计数', combat.wait && combat.cancel && combat.swap);
  ok('脚下出口须离开再踏入', combat.hatch);

  section('挑战房波次');
  const waves = await page.evaluate(() => {
    G.pendingSeedStr = 'DODO00088'; startRun();
    const room = makeRoom(1, 0, 'challenge');
    room.cleared = false; room.challengeStarted = true;
    let repeat = true, safe = true, distinct = true;
    function spawn(remaining, x, y) {
      room.challengeWaves = remaining;
      Object.assign(G.player, { x, y });
      G.enemies = [];
      spawnChallengeWave(room);
      safe = safe && G.enemies.length >= 3 + Math.floor(G.floorNum / 3) && G.enemies.length <= 8 &&
        G.enemies.every((a, i) => dist(x, y, a.x, a.y) >= 170 && !pointHitsRock(room, a.x, a.y) &&
          G.enemies.slice(i + 1).every(b => dist(a.x, a.y, b.x, b.y) >= a.r + b.r));
      return JSON.stringify(G.enemies);
    }
    for (const depth of [1, 6, 12]) for (let seed = 1; seed <= 32; seed++) {
      G.floorNum = depth; room.seed = seed;
      const first = spawn(1, W / 2, H / 2), second = spawn(0, W / 2, H / 2);
      distinct = distinct && first !== second;
      repeat = repeat && first === spawn(1, W / 2, H / 2) && second === spawn(0, W / 2, H / 2);
      const types = G.enemies.map(e => e.type).join(',');
      spawn(0, FLOOR_X + 40, H / 2);
      repeat = repeat && types === G.enemies.map(e => e.type).join(',');
    }
    const expected = JSON.stringify(G.enemies);
    enterRoom(room, 'W');
    const reentry = expected === JSON.stringify(G.enemies);
    startRun();
    return { repeat, safe, distinct, reentry };
  });
  ok('挑战房两波各自可复现，玩家移动只改变落位', waves.repeat && waves.distinct);
  ok('挑战房保持刷怪数，出生避开玩家和其他敌人', waves.safe);
  ok('传送离开再进入挑战房时重开当前波次', waves.reentry);

  section('落弹、激光与飞行状态');
  const areas = await page.evaluate(() => {
    const out = {};
    G.pendingSeedStr = 'DODO00088'; startRun();
    const p = G.player;
    const bossFor = atk => makeBoss([...BOSS_DEFS, DUMATE_DEF].find(d => d.attacks.includes(atk)), 240, 240);
    // 隔离每一发首圈，避免相邻圈或散射弹参与边界判定。
    for (const [name, r] of Object.entries({ mortar: 47, eggBombs: 43, apocalypse: 69, overwrite: 65, gravityWell: 73 })) {
      out[name] = [-1, 1].every(delta => {
        const e = bossFor(name);
        Object.assign(p, { hp: 6, x: 460, y: 290, invuln: 0 });
        BOSS_ATTACKS[name](G, e, 0);
        const m = e.mark || e.marks[0];
        if (e.marks) e.marks = [m];
        Object.assign(p, { x: m.x + r + delta, y: m.y });
        e.t = 0;
        BOSS_ATTACKS[name](G, e, 0);
        return m.r === r && (p.hp < 6) === (delta < 0);
      });
    }
    const sky = bossFor('skyfall');
    Object.assign(p, { x: FLOOR_X + 14, y: FLOOR_Y + 14, invuln: 0, hp: 6 });
    Object.assign(sky, { phase: 2, vz: 30, z: 420 });
    BOSS_ATTACKS.skyfall(G, sky, 0);
    const strike = sky.mark.r;
    sky.data.strikes = 1;
    BOSS_ATTACKS.skyfall(G, sky, 0.51);
    const last = sky.mark;
    Object.assign(p, { x: last.x + last.r + 1, y: last.y, invuln: 0, hp: 6 });
    BOSS_ATTACKS.skyfall(G, sky, 0.65);
    out.skyfall = strike === 53 && last.locked && last.r === sky.r + 30 &&
      last.x === sky.x && last.y === sky.y && p.hp === 6;
    const worm = bossFor('burrow');
    Object.assign(worm, { phase: 2, t: 0, z: 40 });
    BOSS_ATTACKS.burrow(G, worm, 0.01);
    out.burrow = worm.mark.locked && worm.mark.r === worm.r + 26 &&
      worm.mark.x === worm.x && worm.mark.y === worm.y;
    G.beams = []; G.eshots = []; G.enemies = [];
    const caster = bossFor('laser');
    caster.atk = 'laser'; caster.rage = true;
    Object.assign(p, { x: 500, y: 240, hp: 6, invuln: 0 });
    let done = false;
    for (let i = 0; !done && i < 180; i++) done = BOSS_ATTACKS.laser(G, caster, 1 / 60);
    out.double = done && G.beams.length === 2 && G.beams.every(b => b.w === 20);
    out.width = [11, 13, 15, 20].every(w => {
      const radius = 13 + w * 0.4;
      let width;
      const original = ctx.stroke;
      ctx.stroke = function() { width = this.lineWidth; original.call(this); };
      try { drawLaserLane(ctx, 100, 240, 0, 560, w, false); } finally { delete ctx.stroke; }
      return Math.abs(width - 2 * radius) < 0.001 && [-1, 1].every(delta => {
        Object.assign(p, { x: 340, y: 240 + radius + delta, hp: 6, invuln: 0 });
        spawnBeam(G, 100, 240, 0, 560, w, false, 1);
        const instant = p.hp;
        p.invuln = 0; p.hp = 6; G.lasers = [];
        addEnemyLaser(G, { owner: caster, x: 100, y: 240, angle: 0, len: 560, w, warm: 0 });
        caster.freezeT = 3;
        updateLasers(G, 1 / 60);
        return instant === p.hp && p.hp === (delta < 0 ? 5 : 6);
      });
    });
    const fly = makeEnemy('fly', 580, 210), hop = bossFor('hop3');
    fly.spawnT = hop.spawnT = 0;
    Object.assign(hop, { state: 'atk', atk: 'hop3', phase: 1, z: 70, vz: 120, vx: 180 });
    G.enemies = [hop, fly]; G.lasers = []; G.eshots = [];
    equipActive(p, ACTIVE_BY_ID.act_freeze);
    useActiveItem();
    for (let i = 0; i < 300; i++) updateEnemies(G, 1 / 60);
    out.air = p.active.charge === 0 && fly.x === 580 && fly.y === 210 &&
      hop.x === 240 && hop.z === 70 && hop.vz === 120;
    updateEnemies(G, 1 / 60);
    out.air = out.air && hop.x > 240 && hop.z > 70 && fly.x !== 580;
    startRun();
    return out;
  });
  for (const name of ['mortar', 'eggBombs', 'apocalypse', 'overwrite', 'gravityWell'])
    ok(name + ' 圈内外一像素判定与预警一致', areas[name]);
  ok('MEGA dodo 追击落弹与墙角砸地分开预警，后者按本体实际中心', areas.skyfall);
  ok('Duodeno 破土锁定显示实际伤害半径', areas.burrow);
  ok('狂暴蓄力激光两发后结束，不无限重置计数', areas.double);
  ok('预热线宽匹配瞬发和持续激光，已出手的激光在冻结期间仍有伤害', areas.width);
  ok('DODO00088 实装寒冬，飞行敌人和跳跃中的首领原地冻结后续动', areas.air);

  section('同种子宝藏、重摇与双取');
  const choices = await page.evaluate(() => {
    const unlocked = META.unlocked;
    META.unlocked = {};
    const out = {};
    const treasure = () => G.floor.rooms.find(r => r.kind === 'treasure');
    const ids = () => G.room.pedestals.filter(o => !o.taken).map(o => o.def.id);
    try {
      for (const seed of ['DODO00010', 'DODO00020', 'DODO00040', 'DODO00993']) {
        G.pendingSeedStr = seed; startRun();
        const t = treasure(), p = G.player;
        enterRoom(t, Object.keys(t.doors)[0]);
        const before = ids(), view = roomPreview();
        const first = t.pedestals[0];
        p.x = first.x; p.y = first.y;
        for (let i = 0; i < 60; i++) updatePlay(1 / 60);
        const pair = before.length === 2;
        const waited = !G.stats.items && roomAction() && roomAction().target === first;
        confirmRoomAction(); confirmRoomAction();
        out[seed] = before.length === new Set(before).size && view.cards.length === before.length &&
          view.cards.every(c => c.name && c.desc && c.cost) && G.stats.items === 1 && !ids().length &&
          (pair ? waited && view.title === '只能选一件' : !waited && view.title === '宝藏');
      }
      const reroll = resume => {
        G.pendingSeedStr = 'DODO00040'; startRun(); enterRoom(treasure(), 'N');
        equipActive(G.player, ACTIVE_BY_ID.act_d6);
        useActiveItem();
        const first = ids().join(',');
        addActiveCharge(G.player, 2); saveCheckpoint();
        if (resume) { returnToTitle(); resumeCheckpoint(); }
        useActiveItem();
        return [first, ids().join(','), G.room.rerolls];
      };
      const a = reroll(false), b = reroll(true);
      out.same = a.join('/') === b.join('/') && b[2] === 2 && a[0] !== a[1];
      G.pendingSeedStr = 'DODO00040'; startRun();
      const p = G.player;
      p.itemsTaken = poolDefs('treasure').filter(d => d.id !== 'hot_pepper').map(d => d.id);
      enterRoom(treasure(), 'N');
      out.one = ids().join() === 'hot_pepper' && !needsConfirmation(G.room.pedestals[0]);
      startRun(); G.floorNum = 5; G.hardFloor = true; loadFloor();
      enterRoom(treasure(), 'N');
      out.both = roomPreview().title === '两件都能拿';
      for (const o of G.room.pedestals) {
        G.player.x = o.x; G.player.y = o.y;
        updatePlay(1 / 60);
        out.both = out.both && !o.taken && roomAction().target === o;
        confirmRoomAction();
      }
      out.both = out.both && G.stats.items === 2 && ids().length === 0;
      out.fork = [4, 8].every(depth => {
        G.floorNum = depth; G.hardFloor = false; loadFloor();
        const r = G.floor.rooms.find(room => room.kind === 'boss');
        enterRoom(r, 'N'); damageEnemy(G, G.enemies[0], 1e6, 0, 0); updatePlay(1 / 60);
        const reward = r.pedestals[0];
        r.pickups = [makePickup('coin', 710, 410)];
        const labels = (x, y) => {
          G.player.x = x; G.player.y = y;
          const text = [], orig = ctx.fillText;
          ctx.fillText = (t, ...args) => { text.push(t); orig.call(ctx, t, ...args); };
          try { render(); } finally { delete ctx.fillText; }
          return text;
        };
        return labels(reward.x, reward.y + 90).includes(reward.def.name) &&
          labels(710, 485).includes('金币') && labels(r.trapdoorHard.x, r.trapdoorHard.y).includes('宝藏和首领奖励各两份') &&
          roomAction().hard && !reward.taken && !r.pickups[0].taken;
      });
    } finally { META.unlocked = unlocked; startRun(); }
    return out;
  });
  for (const [seed, pass] of Object.entries(choices)) {
    if (seed.startsWith('DODO')) ok(seed + ' 进门即预览，限选不自动拿，免费单件仍碰撞拾取', pass);
  }
  ok('六面骰下一次结果在续局前后一致', choices.same);
  ok('候选只剩一件时不重复摆放，取消限选标记', choices.one);
  ok('危险路线双取逐件确认且每件只计一次', choices.both);
  ok('第 4、8 层走近免费奖励和掉落有预览，走到出口恢复路线与确认', choices.fork);
  const offer = await page.evaluate(() => {
    const mega = makeBoss(FINAL_BOSS_DEF, 480, 248);
    mega.dead = true; mega.hp = 0;
    G.enemies = [mega];
    openDumateOffer(G, mega);
    const text = [], orig = ctx.fillText;
    ctx.fillText = (t, ...args) => { text.push(t); orig.call(ctx, t, ...args); };
    try { render(); } finally { delete ctx.fillText; startRun(); }
    return text.includes('留下旧地址') && text.includes('把信寄出') && !text.includes(mega.name);
  });
  ok('隐藏抉择保留两个选项，不残留上一战首领血条文字', offer);

  section('全图与切窗');
  await page.keyboard.down('Tab');
  const t = await page.evaluate(() => G.stats.time);
  await frames(page, 6);
  const held = await page.evaluate(t => G.mapOverlay && G.paused && G.stats.time === t, t);
  await page.evaluate(() => window.dispatchEvent(new Event('blur')));
  await page.keyboard.up('Tab');
  ok('全图停表，失焦后松 Tab 仍暂停', held && await page.evaluate(() => G.paused && !G.mapOverlay));
  await page.evaluate(() => { setPaused(false); openFullMap('tap'); });
  await page.keyboard.press('Tab');
  ok('点击打开的地图不被 Tab 松开误关闭', await page.evaluate(() => G.paused && G.mapSource === 'tap'));
  await page.evaluate(() => setPaused(false));

  section('旧邮局与回信');
  const mail = await page.evaluate(() => {
    const out = {};
    startRun();
    const p = G.player, room = G.floor.rooms.find(r => r.kind === 'normal');
    enterRoom(room, 'N');
    const l = G.letter;
    out.one = !!l && room.letterPlaced;
    enterRoom(G.floor.start, 'S'); enterRoom(room, 'N');
    out.once = !G.letter;
    const blocked = makeRoom(0, 0, 'normal');
    for (let cy = 0; cy < ROWS; cy++) for (let cx = 0; cx < COLS; cx++) blocked.rocks.push({ cx, cy });
    placeLetter(blocked);
    out.blocked = !G.letter;
    out.special = ['boss', 'shop', 'challenge', 'sacrifice', 'devil', 'secret', 'miniboss', 'treasure']
      .every(kind => { placeLetter(makeRoom(0, 0, kind)); return !G.letter; });
    room.rocks = []; G.enemies = [];
    p.x = 270; p.y = 240;
    G.letter = { x: 340, y: 230 };
    spawnPlayerTears(G, 1, 0);
    for (let i = 0; i < 12; i++) updateTears(G, 1 / 60);
    out.stamp = G.letter.angle === 0;
    p.y += 63;
    spawnPlayerTears(G, 0, -1);
    out.wait = !!G.letter && G.letter.angle === 0 && !G.tears.some(t => t.reply);
    p.y++;
    Object.assign(p, { multishot: 3, damage: 8, explosive: 72, ipecac: true, split: 2 });
    equipActive(p, ACTIVE_BY_ID.act_freeze);
    spawnPlayerTears(G, 0, -1);
    const reply = G.tears.filter(t => t.reply);
    out.fire = !G.letter && reply.length === 3 && reply.every(t => t.x === 340 && t.y === 230 &&
      t.vx > 0 && t.damage === 4 && !t.selfHarm && !t.explosive && !t.split && !t.mainShot) && reply[1].vy === 0;
    out.original = G.tears.slice(-3).every(t => t.mainShot && t.explosive && t.selfHarm && t.split === 2) &&
      p.active.charge === p.active.def.cost;
    G.tears = [reply[1]];
    const fly = makeEnemy('boomfly', 344, 230, 1);
    fly.hp = 1; fly.spawnT = 0; G.enemies = [fly];
    p.x = 344; p.y = 230;
    G.letter = { x: 344, y: 230 };
    updateTears(G, 0.01);
    out.safe = p.hp === 6 && fly.dead && !G.tears.length && G.letter.angle == null;
    G.enemies = []; G.beams = [];
    Object.assign(p, { x: 300, y: 220, multishot: 1, laser: true, split: 0, explosive: 0 });
    G.letter = { x: 405, y: 212 };
    fireBrimstone(G, 1, 0);
    out.laserStamp = G.letter.angle === 0;
    G.beams = [];
    p.y += 64; p.multishot = 3;
    fireBrimstone(G, 0, -1);
    const echo = G.beams.filter(b => b.x === 405);
    out.laser = !G.letter && echo.length === 3 && echo[1].angle === 0 &&
      Math.abs(echo[0].dmg * 2 - G.beams.at(-1).dmg) < 1e-8;
    G.letter = { x: 300, y: 300 };
    onRoomCleared(room);
    out.clear = !G.letter;
    G.floorNum = 12; setPaused(true); openMail('archive');
    out.archive = G.mail.index === 11 && G.mail.pages.length === 12;
    turnMail('prev'); out.archive = out.archive && G.mail.index === 10;
    turnMail('close'); out.archive = out.archive && G.paused;
    setPaused(false);
    openMail('story');
    out.story = G.mail.pages.length === 6 && !/dumate|否认现实/.test(JSON.stringify(G.mail.pages));
    turnMail('close');
    startRun();
    return out;
  });
  ok('仅普通房尝试一次，无安全位置则跳过', mail.one && mail.once && mail.special && mail.blocked, JSON.stringify(mail));
  ok('主弹盖章，63 像素不回射，64 像素沿旧方向回射一次', mail.stamp && mail.wait && mail.fire);
  ok('按触发时三发半伤，原弹联动和充能保持不变', mail.original && mail.fire);
  ok('回射不连爆、不分裂、不再盖章、不自伤', mail.safe);
  ok('激光可盖章，扇形回射保持束数与半伤', mail.laserStamp && mail.laser);
  ok('清房失效，十二封可重读，关闭仍暂停，镇志不剧透', mail.clear && mail.archive && mail.story);
};
