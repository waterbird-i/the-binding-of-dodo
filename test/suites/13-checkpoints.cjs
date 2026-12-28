'use strict';
const { section, ok, eq, INDEX_URL, frames } = require('../helpers.cjs');

module.exports = async ({ context }) => {
  section('独立单槽与旧档兼容');
  const shared = await context.browser().newContext();
  try {
    const first = await shared.newPage(), second = await shared.newPage();
    for (const tab of [first, second]) {
      await tab.goto(INDEX_URL);
      await tab.keyboard.press('Enter');
    }
    await second.keyboard.press('Enter');
    const saved = await second.evaluate(() => G.slotRaw);
    await first.waitForFunction(() => !!G.continueInfo);
    await first.keyboard.press('Enter');
    ok('两个页面同时看开场，旧页再按一次不能静默覆盖新存档', await first.evaluate(raw =>
      G.state === 'menu' && G.confirmReplace && localStorage.getItem(RUN_KEY) === raw, saved));
    await first.keyboard.press('Escape');
    ok('取消后另一页仍持有原进度', await second.evaluate(raw =>
      !G.slotStale && ownsCheckpoint() && localStorage.getItem(RUN_KEY) === raw, saved));
  } finally { await shared.close(); }
  const sandbox = await context.browser().newContext();
  const page = await sandbox.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  try {
    await page.goto(INDEX_URL);
    await page.evaluate(() => {
      localStorage.setItem(META_KEY, JSON.stringify({
        totals: { kills: 18, deaths: 2, wins: 1 }, unlocked: { char_dark: true, glass_cannon: true },
        charWins: { dark: true }, selChar: 'dodo', diff: 'normal',
      }));
    });
    await page.reload();
    ok('旧进度可读，保留历史通关和道具解锁', await page.evaluate(() =>
      META.totals.kills === 18 && META.charWins.dark && metaHas('char_dark') && metaHas('glass_cannon')));
    await page.keyboard.press('Enter');
    await page.keyboard.press('Escape');
    const initial = await page.evaluate(() => {
      const p = G.player;
      equipActive(p, ACTIVE_BY_ID.act_freeze); p.active.charge = 2;
      applyItemToPlayer(p, ITEM_BY_ID.hot_pepper); p.itemsTaken.push('hot_pepper'); noteItemTaken();
      p.coins = 12; p.bombs = 8;
      p.shieldMax = 1; p.shieldUp = false;
      G.stats.startTime -= 12000;
      setPaused(true);
      const raw = localStorage.getItem(RUN_KEY);
      return { slot: raw, id: G.runId, seed: G.seedStr, old: JSON.parse(localStorage.getItem(META_KEY)) };
    });
    ok('安全暂停保留局内状态，单槽没有局外数据、画布和函数',
      !/"_base"|"totals"|"charWins"|"apply"|"use"/.test(initial.slot) && initial.old.charWins.dark);
    await page.keyboard.press('m');
    ok('暂停返回标题，显示可继续角色和楼层', await page.evaluate(() =>
      G.state === 'menu' && G.continueInfo.charId === 'dodo' && G.continueInfo.floor === 1));
    const seedBox = await page.evaluate(() => {
      const b = canvas.getBoundingClientRect();
      return [b.left + b.width * 505 / W, b.top + b.height * 540 / H];
    });
    page.once('dialog', dialog => dialog.accept('  dodo00002  '));
    await page.mouse.click(...seedBox);
    await frames(page);
    ok('有续局时点种子，只设置新局并同时显示两边资格', await page.evaluate(slot => {
      const labels = [], draw = ctx.fillText;
      ctx.fillText = t => labels.push(t);
      try { renderMenu(); } finally { ctx.fillText = draw; }
      return G.pendingSeedStr === 'DODO00002' && labels.includes('种子 DODO00002') &&
        labels.includes('可解锁 · 续局不上榜') && labels.includes('种子局不解锁、不上榜') &&
        srLive.textContent.includes('DODO00002') && localStorage.getItem(RUN_KEY) === slot;
    }, initial.slot));
    page.once('dialog', dialog => dialog.accept('mmmmmmmmmmmmmmmmextra'));
    await page.keyboard.press('s');
    ok('S 输入长种子截到 16 位，文字在新开按钮内', await page.evaluate(() => {
      const b = deliveryBox(startButton()), draw = ctx.fillText;
      let fits = false;
      ctx.fillText = (t, x, y, limit) => {
        if (t !== '种子 MMMMMMMMMMMMMMMM') return;
        const half = Math.min(ctx.measureText(t).width, limit) / 2;
        fits = x - half >= b.x && x + half <= b.x + b.w && y > b.y && y < b.y + b.h;
      };
      try { renderMenu(); } finally { ctx.fillText = draw; }
      return fits;
    }));
    await page.keyboard.press('Enter');
    ok('新开先确认', await page.evaluate(() => G.confirmReplace && G.state === 'menu'));
    await page.keyboard.press('Escape');
    eq('取消覆盖原槽逐字不变', await page.evaluate(() => localStorage.getItem(RUN_KEY)), initial.slot);
    ok('旧续局存档能恢复行走与攻击动画', await page.evaluate(() => {
      const old = JSON.parse(localStorage.getItem(RUN_KEY));
      for (const name of ['gait', 'shotPose', 'hitX', 'hitY']) delete old.player[name];
      const { player } = unpackCheckpoint(JSON.stringify(old));
      updateDodoWalk(player, 3, 0, 1 / 60);
      return player.gait.x > 0 && player.gait.weight > 0 && !player.shotPose &&
        player.hitX === 0 && player.hitY === 0;
    }));
    await page.reload();
    await page.keyboard.press('c');
    await frames(page);
    const restored = await page.evaluate(() => {
      const p = G.player;
      return { id: G.runId, seed: G.seedStr, play: G.resumed && !G.devTainted && G.state === 'play',
        links: G.floor.rooms.every(r => Object.entries(r.doors).every(([s, next]) => next.doors[OPP[s]] === r)),
        inventory: p.active.def === ACTIVE_BY_ID.act_freeze && typeof p.active.def.use === 'function' &&
          p.active.charge === 2 && p.itemsTaken.length === 1 && p.damage === 5.1 && !p.shieldUp &&
          p.coins === 12 && p.bombs === 8,
        time: G.stats.time };
    });
    ok('刷新后恢复种子、双向门、充能、消耗状态和计时，不重放装备效果',
      restored.id === initial.id && restored.seed === initial.seed && restored.play && restored.links &&
      restored.inventory && restored.time >= 12 && restored.time < 16, JSON.stringify(restored));

    const checkpoint = await page.evaluate(() => {
      const room = G.floor.rooms.find(r => r.kind === 'boss');
      enterRoom(room, 'N'); G.bossFightHurt = true;
      // 远离北门与生成物，避免读档前后一帧的自然拾取混入比较。
      G.player.x = 310; G.player.y = 260;
      room.pickups.push(makePickup('coin', 710, 410));
      damageEnemy(G, G.enemies[0], 10000, 0, 0); updatePlay(1 / 60);
      const unlocked = metaHas('char_rage') && META.totals.kills < 300;
      const p = G.player;
      const gate = room.trapdoor;
      const def = room.pedestals[0].def.id;
      const left = room.pickups.map(o => o.kind).join();
      const charges = p.active.charge;
      const kills = META.totals.kills;
      return { unlocked, boss: room.cleared && !!gate, def, left, charges, kills };
    });
    ok('普通续局未达 300 杀也可过首层解锁生气 dodo', checkpoint.unlocked && checkpoint.boss);
    for (let i = 0; i < 2; i++) {
      await page.reload();
      await page.keyboard.press('c');
      const again = await page.evaluate(() => ({
        ready: G.room.kind === 'boss' && G.room.cleared && !G.enemies.length && !!G.room.trapdoor,
        def: G.room.pedestals[0].def.id, left: G.room.pickups.map(o => o.kind).join(),
        charges: G.player.active.charge, kills: META.totals.kills,
      }));
      ok('重复加载已清房不刷奖励、充能或击杀 ' + (i + 1), again.ready && again.def === checkpoint.def &&
        again.left === checkpoint.left && again.charges === checkpoint.charges && again.kills === checkpoint.kills, JSON.stringify({ again, checkpoint }));
    }
    const transaction = await page.evaluate(() => {
      const p = G.player;
      nextFloor(false); p.coins = 70; p.active.charge = 0;
      const shop = G.floor.rooms.find(r => r.kind === 'shop'); enterRoom(shop, 'N');
      const guard = G.enemies[0]; damageEnemy(G, guard, 1e5, 0, 0);
      const buy = w => { p.x = w.x; p.y = w.y; confirmRoomAction(); confirmRoomAction(); };
      buy(shop.shopItems[0]); buy(shop.shopItems[2]);
      return { coins: p.coins, items: p.itemsTaken.slice(), kills: META.totals.kills,
        stock: shop.shopItems.map(w => w.taken).join(), saved: unpackCheckpoint(G.slotRaw).floorNum };
    });
    await page.reload(); await page.keyboard.press('c');
    const afterSale = await page.evaluate(() => {
      const { coins, itemsTaken, active } = G.player;
      const safe = G.room.kind === 'start' && G.floorNum === 2;
      const shop = G.floor.rooms.find(r => r.kind === 'shop'); enterRoom(shop, 'N');
      const guards = G.enemies.length;
      const sold = shop.shopItems[2];
      G.player.x = sold.x; G.player.y = sold.y; confirmRoomAction();
      damageEnemy(G, G.enemies[0], 1e5, 0, 0);
      return { safe, guards, coins: G.player.coins, items: itemsTaken.slice(), charge: active.charge,
        kills: META.totals.kills, stock: shop.shopItems.map(w => w.taken).join() };
    });
    ok('未清商店连续交易后从上个安全点重进，保留付款与售罄，不重复记击杀',
      afterSale.safe && afterSale.guards > 0 && afterSale.charge === 1 && transaction.saved === 2 &&
      afterSale.coins === transaction.coins && afterSale.items.join() === transaction.items.join() &&
      afterSale.stock === transaction.stock && afterSale.kills === transaction.kills, JSON.stringify({ afterSale, transaction }));
    await page.evaluate(() => {
      startRun();
      delete META.unlocked.char_rage; META.totals.kills = 299; metaSave();
      const room = G.floor.rooms.find(r => r.kind === 'normal'); enterRoom(room, 'N');
      damageEnemy(G, G.enemies[0], 1e5, 0, 0);
      setPaused(true);
    });
    await page.reload(); await page.keyboard.press('c');
    const repeatKill = await page.evaluate(() => {
      const safe = G.room.kind === 'start' && G.stats.kills === 0 && META.totals.kills === 300;
      const room = G.floor.rooms.find(r => r.kind === 'normal'); enterRoom(room, 'N');
      const n = G.enemies.length;
      for (const e of G.enemies) damageEnemy(G, e, 1e5, 0, 0);
      updatePlay(1 / 60);
      return { safe, n, cleared: room.cleared, total: META.totals.kills, unlocked: metaHas('char_rage') };
    });
    ok('中断战斗回安全点，300 杀解锁不回滚，重打不会重复累计', repeatKill.safe && repeatKill.cleared &&
      repeatKill.unlocked && repeatKill.total === 299 + repeatKill.n, JSON.stringify(repeatKill));
    const lethal = await page.evaluate(() => {
      const p = G.player;
      p.hp = 1; p.extraLives = 1; p.invuln = 0; p.shieldUp = false;
      hurtPlayer(G, 5, 100, 100, '爆炸');
      const revived = G.state === 'play' && p.hp > 0 && !G.deathSource && !!localStorage.getItem(RUN_KEY);
      p.invuln = 0; hurtPlayer(G, 30, 100, 100, '持续激光');
      return { revived, state: G.state, source: G.deathSource, slot: localStorage.getItem(RUN_KEY) };
    });
    ok('复活不结算，真正致命伤记录来源并使续局失效', lethal.revived && lethal.state === 'dead' &&
      lethal.source === '持续激光' && lethal.slot === null);
    await page.keyboard.press('Escape');
    eq('结算 Esc 回到标题', await page.evaluate(() => G.state), 'menu');
    await page.keyboard.press('Enter');
    eq('重开跳过开场', await page.evaluate(() => G.state), 'play');

    const variants = await page.evaluate(() => CHAR_DEFS.map((ch, index) => {
      G.charIdx = index; startRun(); G.floorNum = 5; G.hardFloor = true;
      setDifficulty('hard'); loadFloor();
      const secret = G.floor.rooms.find(r => r.kind === 'secret');
      const side = Object.keys(secret.doors)[0];
      const other = secret.doors[side];
      delete secret.hiddenSides[side]; delete other.hiddenSides[OPP[side]];
      const devil = attachRoomToFloor(G.floor, G.floor.rooms.find(r => r.kind === 'boss'), 'devil');
      const p = G.player;
      G.floorCurse = 'lost';
      const before = JSON.stringify([p.damage, p.maxHp, p.gambleMod, p.soulHp, p.coins]);
      saveCheckpoint(); returnToTitle(); setDifficulty('easy'); resumeCheckpoint();
      const q = G.player, sec = G.floor.rooms.find(r => r.kind === 'secret');
      return [ch.id, q.charId === ch.id && G.resumed && DIFF_KEY === 'hard' && G.floor.hard && G.floorNum === 5 &&
        G.floorCurse === 'lost' && !sec.hiddenSides[side] && !sec.doors[side].hiddenSides[OPP[side]] &&
        (!devil || G.floor.rooms.some(r => r.kind === 'devil')) &&
        before === JSON.stringify([q.damage, q.maxHp, q.gambleMod, q.soulHp, q.coins])];
    }));
    for (const [id, pass] of variants) ok('恢复 ' + id + ' 的能力、危险层、诅咒、暗门与新增房间', pass);

    const rules = await page.evaluate(() => {
      const out = {};
      const submit = lbSubmitWin, calls = [];
      window.lbSubmitWin = (...args) => calls.push(args);
      try {
        const wins = META.totals.wins;
        finishRunWin(G, false, 21); finishRunWin(G, false, 22);
        out.clean = calls.length === 0 && META.totals.wins === wins + 1 && !localStorage.getItem(RUN_KEY);
        for (const mode of ['seed', 'dev']) {
          if (mode === 'seed') G.pendingSeedStr = 'DODO00993';
          startRun();
          if (mode === 'dev') {
            enterRoom(G.floor.rooms.find(r => r.kind === 'normal'), 'N'); toggleDev(); toggleDev();
          }
          returnToTitle(); resumeCheckpoint();
          const before = JSON.stringify([META.totals, META.charWins, META.unlocked]);
          metaEvent('first_floor'); finishRunWin(G, false, 25);
          out[mode] = G.resumed && G.devTainted && calls.length === 0 &&
            JSON.stringify([META.totals, META.charWins, META.unlocked]) === before;
        }
        startRun(); finishRunWin(G, false, 30); finishRunWin(G, true, 40);
        out.once = calls.length === 1 && calls[0][0] === 30 && !localStorage.getItem(RUN_KEY);
      } finally { window.lbSubmitWin = submit; }
      return out;
    });
    ok('普通续局保留胜利且不上榜，重复结算不重复记账', rules.clean);
    ok('自定义种子与开发者续局都不解锁、不上榜', rules.dev && rules.seed);
    ok('未续局的普通胜利仍只提交一次', rules.once);
    section('损坏存档、存储受限与重入');
    const bad = await page.evaluate(() => {
      G.charIdx = 0; startRun(); returnToTitle();
      const original = G.slotRaw;
      const d = JSON.parse(original);
      const side = Object.keys(d.rooms[0].doors)[0];
      d.rooms[0].doors[side] = 999;
      const copies = ['{', JSON.stringify({ version: 9 }), JSON.stringify(d), original.replace('"damage":3.5', '"damage":null')];
      const damaged = JSON.parse(original);
      const shop = damaged.rooms.find(r => r.kind === 'shop');
      shop.shopStocked = true;
      shop.shopItems = [{ kind: 'active', def: 'hot_pepper', price: 15, anim: 0, x: 180, y: 180, taken: false }];
      copies.push(JSON.stringify(damaged));
      shop.shopItems = [{ kind: 'battery', price: 2, anim: 0, x: 180, y: 180, taken: false }];
      copies.push(JSON.stringify(damaged));
      const noExit = JSON.parse(original);
      noExit.rooms.find(r => r.kind === 'boss').cleared = true;
      copies.push(JSON.stringify(noExit));
      const outside = JSON.parse(original);
      outside.rooms.find(r => r.kind === 'treasure').pedestals[0].x = 1e50;
      copies.push(JSON.stringify(outside));
      const pending = JSON.parse(original);
      pending.rooms[pending.current].pedestals.push({ x: 410, y: 260, anim: 1, pendingRandom: true });
      copies.push(JSON.stringify(pending));
      const before = JSON.stringify(META.unlocked);
      const flags = copies.map(raw => {
        localStorage.setItem(RUN_KEY, raw); refreshCheckpoint(); resumeCheckpoint();
        return [G.state, G.saveWarning, !G.continueInfo, localStorage.getItem(RUN_KEY) === raw];
      });
      localStorage.setItem(RUN_KEY, original); refreshCheckpoint();
      const old = G.runId;
      G.charIdx = 0;
      confirmScreen(); confirmScreen();
      return { flags, ok: G.state === 'play' && G.runId !== old &&
        JSON.parse(localStorage.getItem(RUN_KEY)).id === G.runId && JSON.stringify(META.unlocked) === before };
    });
    ok('拒绝坏 JSON、未知版本、失效门、非法数值、无出口、越界或未生成的商品及道具，保留原文',
      bad.flags.every(([state, warning, blocked, same], i) => state === 'menu' &&
        warning.includes(i === 1 ? '版本' : '损坏') && blocked && same), JSON.stringify(bad.flags));
    ok('明确确认后允许新开，保留旧解锁', bad.ok);
    const stale = await page.evaluate(() => {
      const newer = JSON.stringify({ ...JSON.parse(G.slotRaw), revision: G.slotRevision + 1 });
      localStorage.setItem(RUN_KEY, newer);
      const saved = saveCheckpoint();
      const wins = META.totals.wins;
      finishRunWin(G, false, 52);
      return !saved && G.slotStale && localStorage.getItem(RUN_KEY) === newer && META.totals.wins === wins;
    });
    ok('旧页面的晚到写入和结算不能覆盖新版本', stale);
    const devOffer = await page.evaluate(() => {
      returnToTitle(); startRun(); openDumateOffer(G, { maxHpRef: 200 });
      toggleDev(); toggleDev();
      const tainted = G.devTainted && JSON.parse(G.slotRaw).tainted;
      returnToTitle(); resumeCheckpoint();
      return tainted && G.resumed && G.devTainted;
    });
    ok('在隐藏抉择开启开发者模式后，当前局和续局都不再记分', devOffer);
    const blocked = await sandbox.newPage();
    await blocked.addInitScript(() => {
      Object.defineProperty(window, 'localStorage', {
        get() { throw new DOMException('unavailable', 'SecurityError'); },
      });
    });
    await blocked.goto(INDEX_URL);
    const locked = await blocked.evaluate(() => ({ msg: G.saveWarning, can: !!G.continueInfo }));
    await blocked.keyboard.press('Enter'); await blocked.keyboard.press('Enter');
    ok('存储被禁用时有说明并且可正常新开', !locked.can && locked.msg.includes('禁用') &&
      await blocked.evaluate(() => G.state === 'play' && !G.slotRaw && !!G.saveWarning));
    const quota = await sandbox.newPage();
    await quota.addInitScript(() => {
      Storage.prototype.setItem = () => { throw new DOMException('full', 'QuotaExceededError'); };
    });
    await quota.goto(INDEX_URL);
    ok('存储写入失败时不崩溃，不把失败显示成已保存', await quota.evaluate(() => {
      startRun(); setPaused(true); render();
      return G.state === 'play' && G.paused && !!G.saveWarning;
    }));
    ok('新开写入失败后结束本局，仍能读到上次成功保存的进度', await quota.evaluate(() => {
      const original = G.slotRaw;
      setPaused(false); toggleDev(); toggleDev();
      onPlayerDeath(G); returnToTitle();
      return !!G.continueInfo && !!original && localStorage.getItem(RUN_KEY) === original;
    }));
  } finally { await sandbox.close(); }
  ok('读档、结算和返回全过程没有脚本错误', errors.length === 0, errors.join(' | '));
};
