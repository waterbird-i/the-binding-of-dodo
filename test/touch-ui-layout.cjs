'use strict';
// ============================================================================
// touch-ui-layout.cjs — 移动端触屏 UI 布局自测
//
//   node test/touch-ui-layout.cjs
//
// 背景：style.css 曾被工具输出（<file> / "N→" 行号前缀）污染，整张样式表
// 解析失败，触屏按钮全部失去样式（SVG 按默认 300x150 撑成大黑板、
// 道具/炸弹按钮落回左上角）。本测试做两件事：
//   1. 源文件卫生检查：index.html / style.css / js/*.js 不含污染标记
//   2. 手机横屏视口下逐个断言触屏控件的尺寸与落位
// ============================================================================
const fs = require('fs');
const path = require('path');
const { ROOT, INDEX_URL, loadPlaywright, findChromium, results, section, ok, eq } =
  require('./helpers.cjs');

// ---------------- 1. 源文件卫生检查 ----------------
function hygiene() {
  section('文件卫生');
  const files = ['index.html', 'style.css',
    ...fs.readdirSync(path.join(ROOT, 'js')).map(f => 'js/' + f)];
  for (const f of files) {
    const text = fs.readFileSync(path.join(ROOT, f), 'utf8');
    const dirty = text.includes('<file>') || /^\s*\d+→/m.test(text);
    ok(f + ' 无行号污染', !dirty);
  }
}

// ---------------- 2. 手机横屏布局断言 ----------------
async function layout() {
  const pw = loadPlaywright();
  const browser = await pw.chromium.launch({ executablePath: findChromium() || undefined });
  // iPhone 尺寸横屏 + 触屏：game-core.js 靠 maxTouchPoints 判定后亮出触屏 UI
  const context = await browser.newContext({
    viewport: { width: 812, height: 375 },
    hasTouch: true, isMobile: true, deviceScaleFactor: 2,
  });
  const page = await context.newPage();
  await page.goto(INDEX_URL);
  await page.waitForTimeout(400);

  const vw = 812, vh = 375;
  const box = sel => page.$eval(sel, el => {
    const r = el.getBoundingClientRect();
    return { x: r.x, y: r.y, w: r.width, h: r.height };
  });

  section('触屏 UI 可见性');
  eq('#touch-ui 已亮出（hidden 类被移除）',
    await page.$eval('#touch-ui', el => el.classList.contains('hidden')), false);
  eq('横屏下不启用 rot90 假横屏',
    await page.$eval('body', el => el.classList.contains('rot90')), false);

  const tapGame = async (x, y) => {
    const b = await box('#game');
    const rotated = await page.evaluate(() => rot90);
    if (rotated) await page.touchscreen.tap(b.x + b.w * (1 - y / 576), b.y + b.h * x / 960);
    else await page.touchscreen.tap(b.x + b.w * x / 960, b.y + b.h * y / 576);
    await page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
  };
  const folded = () => page.evaluate(() => !document.getElementById('touch-ui').checkVisibility({ visibilityProperty: true }));
  ok('标题收起战斗按钮', await folded());
  page.once('dialog', dialog => dialog.accept('  sea25  '));
  await tapGame(630, 538);
  ok('标题点种子只设置新局', await page.evaluate(() => G.state === 'menu' && G.pendingSeedStr === 'SEA25'));
  page.once('dialog', dialog => dialog.dismiss());
  await tapGame(630, 538);
  eq('取消输入保留旧种子', await page.evaluate(() => G.pendingSeedStr), 'SEA25');
  page.once('dialog', dialog => dialog.accept(''));
  await tapGame(630, 538);
  eq('留空确认取消种子局', await page.evaluate(() => G.pendingSeedStr), null);
  await tapGame(110, 46);
  ok('触摸旧邮局打开镇志', await page.evaluate(() => G.mail && G.mail.kind === 'story'));
  await tapGame(715, 470);
  eq('手指点下一页', await page.evaluate(() => G.mail && G.mail.index), 1);
  await tapGame(480, 472);
  await tapGame(480, 445);
  ok('首次开场收起战斗按钮', await folded() && await page.evaluate(() => G.mail && G.mail.kind === 'intro'));
  await tapGame(480, 472);
  eq('跳过开场进入游戏', await page.evaluate(() => G.state), 'play');
  ok('进入战斗亮出控件', !(await folded()));
  await page.evaluate(() => document.fullscreenElement ? document.exitFullscreen().catch(() => {}) : null);
  await page.waitForTimeout(200);
  section('左上角 暂停/图鉴');
  // --corner:clamp(30px, 9vh, 42px)；375 高时 9vh=33.75
  for (const [sel, name] of [['#btn-pause', '暂停'], ['#btn-codex', '图鉴']]) {
    const b = await box(sel);
    ok(name + '键为小方钮（30~42px 见方）',
      b.w >= 30 && b.w <= 42 && Math.abs(b.w - b.h) < 1,
      JSON.stringify(b));
    ok(name + '键贴左上角', b.x < 110 && b.y < 60, JSON.stringify(b));
    // 污染事故的直接症状：SVG 无固有尺寸时按默认 300x150 渲染
    const svg = await page.$eval(sel + ' svg', el => {
      const r = el.getBoundingClientRect();
      return { w: r.width, h: r.height };
    });
    ok(name + '键图标未按 SVG 默认 300x150 渲染', svg.w < 40 && svg.h < 40,
      JSON.stringify(svg));
  }

  section('底部操作区落位');
  const stick = await box('#stick-base');
  // --stick = 2 * clamp(30px, 12vh, 56px)；375 高时 12vh=45 → 90px
  ok('摇杆有实际尺寸（60~112px）', stick.w >= 60 && stick.w <= 112, JSON.stringify(stick));
  ok('摇杆在左下象限', stick.x < vw / 2 && stick.y > vh / 2, JSON.stringify(stick));

  const fire = await box('#fire-pad');
  ok('射击键盘在右下象限', fire.x > vw / 2 && fire.y > vh / 2, JSON.stringify(fire));

  const action = await box('#action-pad');
  ok('道具/炸弹在右下象限（不在左上角）',
    action.x > vw / 2 && action.y > vh / 2, JSON.stringify(action));
  const item = await box('#btn-item');
  ok('道具键为圆钮（30~56px）', item.w >= 30 && item.w <= 56 && Math.abs(item.w - item.h) < 1,
    JSON.stringify(item));

  section('控件互不侵占');
  const pad = await box('#top-pad');
  ok('顶部按钮组不超过屏幕四分之一宽', pad.w < vw / 4, JSON.stringify(pad));
  const canvas = await box('#game');
  ok('画布仍占满视口高', Math.abs(canvas.h - vh) < 2, JSON.stringify(canvas));

  section('竖屏假横屏（rot90）');
  // 竖屏视口不再弹转屏提示（App 内置浏览器锁死竖屏时那是条死路），而是把
  // 整个游戏旋转 90° 直接玩。往返三次断言开关状态与画布铺法。
  const rotOn = () => page.$eval('body', el => el.classList.contains('rot90'));
  for (let i = 1; i <= 3; i++) {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.waitForTimeout(650);
    ok('第' + i + '次竖屏：启用 rot90', await rotOn());
    const cb = await box('#game');
    ok('第' + i + '次竖屏：画布随旋转竖向铺开', cb.h > cb.w, JSON.stringify(cb));
    await page.setViewportSize({ width: 812, height: 375 });
    await page.waitForTimeout(650);
    ok('第' + i + '次转回横屏：rot90 关闭', !(await rotOn()));
  }

  section('rot90 触摸坐标映射');
  await page.setViewportSize({ width: 375, height: 812 });
  await page.waitForTimeout(650);
  await tapGame(875, 72);
  ok('竖屏点击小地图打开全图、停表并隐藏控件', await folded() &&
    await page.evaluate(() => G.mapSource === 'tap' && G.paused));
  await tapGame(480, 288);
  ok('竖屏点击全图关闭并恢复', await page.evaluate(() => !G.paused && !G.mapOverlay));
  // 摇杆区旋转后落在视口左上；向"视口下方"划应映射为游戏里向右移动
  const cdp = await context.newCDPSession(page);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart',
    touchPoints: [{ x: 90, y: 150, id: 1 }] });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove',
    touchPoints: [{ x: 90, y: 210, id: 1 }] });
  await page.waitForTimeout(100);
  const mv = await page.evaluate(() => ({ x: touch.moveX, y: touch.moveY }));
  ok('旋转态摇杆：视口向下划 = 游戏向右', mv.x > 0.5 && Math.abs(mv.y) < 0.3,
    JSON.stringify(mv));
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  // tap 会触发游戏那个一次性的 requestFullscreen，先退出再恢复视口
  await page.evaluate(() =>
    document.fullscreenElement ? document.exitFullscreen().catch(() => {}) : null);
  await page.waitForTimeout(300);
  await page.setViewportSize({ width: 812, height: 375 });
  await page.waitForTimeout(650);

  // ---------------------------------------------------------- 手感细节
  // 尺寸对了不代表按得住 / 按得准：这一节断的是命中区、死区与按钮状态，
  // 都是「看截图看不出来、只有真的摸一下才知道」的东西
  section('触控手感细节');
  const cornerGeo = await page.evaluate(() => {
    const b = document.getElementById('btn-pause').getBoundingClientRect();
    const c = document.getElementById('btn-codex').getBoundingClientRect();
    // 命中区由 .corner-btn::after 的 inset 撑出：从视觉框外 3px 处反查命中的元素
    const probe = (x, y) => {
      const el = document.elementFromPoint(x, y);
      return el ? (el.id || el.className || el.tagName) : null;
    };
    return {
      w: b.width, h: b.height,
      gap: c.left - b.right,
      leftOutside: probe(b.left - 3, b.top + b.height / 2),
    };
  });
  ok('角落按钮视觉尺寸仍在 30-42px 区间（与既有断言一致）',
    cornerGeo.w >= 30 && cornerGeo.w <= 42, cornerGeo.w.toFixed(1) + 'px');
  ok('视觉框外 3px 仍命中暂停按钮（命中区被 ::after 撑大）',
    cornerGeo.leftOutside === 'btn-pause', String(cornerGeo.leftOutside));
  ok('两个角落按钮的命中区不重叠（gap 12px > 两侧各外扩 4px）',
    cornerGeo.gap >= 12, 'gap=' + cornerGeo.gap.toFixed(1) + 'px');
  const stickFeel = await page.evaluate(() => {
    const zone = document.getElementById('stick-zone');
    const base = document.getElementById('stick-base');
    const zr = zone.getBoundingClientRect();
    const cx = zr.left + 60, cy = zr.top + 60;
    const mk = (x, y) => new Touch({ identifier: 11, target: zone, clientX: x, clientY: y });
    const send = (type, t) => zone.dispatchEvent(new TouchEvent(type, {
      touches: type === 'touchend' ? [] : [t], changedTouches: [t], bubbles: true, cancelable: true,
    }));
    send('touchstart', mk(cx, cy));
    const max = base.offsetWidth * 0.42;
    send('touchmove', mk(cx + max * 0.08, cy));   // 死区内
    const inDead = touch.moveX;
    send('touchmove', mk(cx + max * 3, cy));      // 拉满（超出也会被夹到 1）
    const full = touch.moveX;
    send('touchend', mk(cx, cy));
    return { inDead, full, released: touch.moveX, max };
  });
  ok('摇杆死区：8% 行程读作 0（拇指静止不会漂移）', stickFeel.inDead === 0, 'moveX=' + stickFeel.inDead);
  ok('摇杆死区：拉满仍是 1（最高速没被削弱）', Math.abs(stickFeel.full - 1) < 0.02,
    'moveX=' + stickFeel.full.toFixed(3));
  ok('摇杆松手后输入归零', stickFeel.released === 0);

  const btnState = await page.evaluate(() => {
    G.state = 'play'; G.paused = false;
    const bomb = document.getElementById('btn-bomb');
    const item = document.getElementById('btn-item');
    G.player.bombs = 0;
    G.player.active = null;
    syncTouchButtons();
    const off = bomb.classList.contains('off') && item.classList.contains('off');
    G.player.bombs = 3;
    syncTouchButtons();
    const on = !bomb.classList.contains('off');
    return { off, on };
  });
  ok('没炸弹 / 没主动道具时按钮灰化，有了就恢复', btnState.off && btnState.on, JSON.stringify(btnState));

  const repeat = await page.evaluate(() => {
    const bomb = document.getElementById('btn-bomb');
    const before = G.player.bombs;
    for (const repeat of [false, true, true]) {
      bomb.dispatchEvent(new KeyboardEvent('keydown', { code: 'Enter', repeat, bubbles: true, cancelable: true }));
    }
    const spent = before - G.player.bombs;
    startRun();
    return spent;
  });
  eq('外接键盘持续按下触屏炸弹按钮只消耗一颗', repeat, 1);
  const fireCancel = await page.evaluate(() => {
    // 射击键的 touchcancel 兜底：来电/通知打断后方向不该粘住
    const btn = document.querySelector('.fire-btn[data-dir="up"]');
    const t = new Touch({ identifier: 12, target: btn, clientX: 0, clientY: 0 });
    btn.dispatchEvent(new TouchEvent('touchstart', { touches: [t], changedTouches: [t], bubbles: true, cancelable: true }));
    const firing = !!touch.fire;
    const cancel = new TouchEvent('touchcancel', { touches: [], changedTouches: [t], bubbles: true, cancelable: false });
    let prevented = false;
    cancel.preventDefault = () => { prevented = true; };
    btn.dispatchEvent(cancel);
    return { firing, afterCancel: touch.fire, prevented };
  });
  ok('射击键按下即开火，系统中断后松开方向且不阻止 touchcancel',
    fireCancel.firing && fireCancel.afterCancel === null && !fireCancel.prevented, JSON.stringify(fireCancel));
  section('触屏翻信、交易与结局');
  for (const [width, height] of [[812, 375], [390, 844], [568, 320], [320, 568]]) {
    const label = width + '×' + height;
    await page.setViewportSize({ width, height });
    await page.waitForTimeout(250);
    await page.locator('#btn-codex').tap();
    await page.waitForFunction(() => G.unlockPanel);
    const firstPage = await page.evaluate(() => {
      const draw = ctx.fillText, lines = [];
      ctx.fillText = t => lines.push({ t, font: ctx.font });
      try { renderUnlockPanel(); } finally { ctx.fillText = draw; }
      return compactCodex() && G.codexPage === 0 && lines.some(l =>
        l.t === UNLOCK_DEFS[0].how && parseFloat(l.font) >= 19) && !lines.some(l => l.t.includes('隐藏Boss'));
    });
    ok(label + ' 图鉴首屏放大道具条件，角色和隐藏条目在下一页', firstPage);
    await tapGame(785, 522);
    ok(label + ' 图鉴点翻页仍暂停，不提前揭晓隐藏首领', await page.evaluate(() => {
      const draw = ctx.fillText, lines = [];
      ctx.fillText = t => lines.push(t);
      try { renderUnlockPanel(); } finally { ctx.fillText = draw; }
      // 每轮结尾都会普通通关一次。此后展示解锁条件，首领名字和描述仍保密。
      const how = UNLOCK_DEFS.find(u => u.kind === 'boss').how;
      return G.paused && G.unlockPanel && G.codexPage === 1 &&
        lines.some(t => t.includes('???')) && !lines.some(t => /dumate|否认现实/.test(t)) &&
        lines.includes(how) === (META.totals.wins > 0);
    }));
    await tapGame(785, 522);
    ok(label + ' 图鉴点上一页保持暂停', await page.evaluate(() => G.codexPage === 0 && G.paused));
    await tapGame(144, 522);
    ok(label + ' 关闭局内图鉴恢复操作', await page.evaluate(() => !G.unlockPanel && !G.paused));
    const button = await box('#btn-pause');
    await page.touchscreen.tap(button.x + button.w / 2, button.y + button.h / 2);
    await page.waitForTimeout(200);
    ok(label + ' 暂停收起全部战斗控件', await folded() && await page.evaluate(() => G.paused));
    await tapGame(230, 106);
    eq(label + ' 点来信重读', await page.evaluate(() => G.mail && G.mail.kind), 'archive');
    await tapGame(480, 472);
    ok(label + ' 关闭来信仍在暂停页', await page.evaluate(() => !G.mail && G.paused));
    await tapGame(480, 528);
    await page.evaluate(() => {
      const tr = G.floor.rooms.find(r => r.kind === 'treasure');
      enterRoom(tr, 'N');
      tr.pedestals = [ITEM_BY_ID.hot_pepper, ITEM_BY_ID.triple_feather].map((def, i) =>
        ({ x: 405 + 150 * i, y: 288, anim: 0, taken: false, def, choiceGroup: 1 }));
      G.player.x = 405; G.player.y = 288; G.player.vx = G.player.vy = 0;
      G.stats.items = 0;
    });
    ok(label + ' 当前印章只标记靠近的道具，隐藏重复确认提示', await page.evaluate(() => {
      const lines = [], draw = ctx.fillText;
      ctx.fillText = t => lines.push(t);
      try { drawRoomPreview(roomPreview()); } finally { ctx.fillText = draw; }
      return lines.filter(t => t === '当前').length === 1 && !lines.includes('靠近后确认') &&
        lines.includes('拿取 魔鬼辣椒') && lines.includes('右 · 三重羽毛');
    }));
    await tapGame(480, 130);
    ok(label + ' 仅点宝藏说明不拿取', await page.evaluate(() => G.stats.items === 0 && !!roomAction()));
    await tapGame(480, 194);
    ok(label + ' 确认键不被摇杆拦截，限选只入包一件', await page.evaluate(() =>
      G.stats.items === 1 && G.player.itemsTaken.includes('hot_pepper') && G.room.pedestals.every(o => o.taken)));
    await page.locator('#btn-pause').tap();
    await page.waitForTimeout(200);
    await tapGame(480, 473);
    ok(label + ' 点已持有邮票不会恢复战斗', await page.evaluate(() =>
      G.paused && G.pauseItem === 0 && srLive.textContent.includes('魔鬼辣椒')));
    await tapGame(480, 300);
    ok(label + ' 点空白仅收起详情', await page.evaluate(() => G.paused && G.pauseItem === -1));
    await tapGame(480, 473);
    await tapGame(766, 485);
    ok(label + ' 继续按钮解除暂停并清理详情', await page.evaluate(() => !G.paused && G.pauseItem === -1));
    await page.evaluate(() => {
      const shop = G.floor.rooms.find(r => r.kind === 'shop');
      enterRoom(shop, 'N'); G.enemies = []; shop.cleared = true;
      const w = shop.shopItems[0];
      w.taken = false; G.player.coins = 9;
      equipActive(G.player, ACTIVE_BY_ID.act_freeze); G.player.active.charge = 0;
      G.player.x = w.x; G.player.y = w.y; updatePlay(1 / 60);
    });
    await tapGame(480, 86);
    ok(label + ' 点确认购买，金币和电池各结算一次', await page.evaluate(() =>
      G.player.coins === 7 && G.player.active.charge === 1 && G.room.shopItems[0].taken));
    await page.evaluate(() => {
      G.player.invuln = 0; G.player.hp = 1;
      hurtPlayer(G, 2, 400, 280, '敌方子弹');
    });
    await page.waitForTimeout(100);
    ok(label + ' 死亡收起控件', await folded() && await page.evaluate(() => G.state === 'dead'));
    await tapGame(630, 479);
    eq(label + ' 结算回标题', await page.evaluate(() => G.state), 'menu');
    await tapGame(480, 445);
    ok(label + ' 重开直入，控件恢复', !(await folded()) && await page.evaluate(() => G.state === 'play'));
    await page.evaluate(() => { openDumateOffer(G, { maxHpRef: 1000 }); });
    await tapGame(654, 440);
    ok(label + ' 隐藏抉择防误触且收起控件', await folded() && await page.evaluate(() => G.state === 'dumateOffer'));
    await page.evaluate(() => { G.dumateOffer.openedAt -= 1000; });
    await tapGame(654, 440);
    eq(label + ' 把信寄出进入普通胜利', await page.evaluate(() => G.state), 'win');
    await tapGame(480, 183);
    eq(label + ' 可点击读完结局', await page.evaluate(() => G.mail && G.mail.kind), 'ending');
    await tapGame(480, 472); await tapGame(322, 482);
    eq(label + ' 同角色重新投递', await page.evaluate(() => G.state), 'play');
  }
  section('小屏安全区与北门预览');
  for (const [width, height, insets] of [
    [568, 320, { left: 44, right: 44, top: 0, bottom: 21 }],
    [320, 568, { left: 0, right: 0, top: 47, bottom: 34 }],
  ]) {
    const label = width + '×' + height;
    await page.setViewportSize({ width, height });
    await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets });
    await page.waitForTimeout(550);
    const b = await box('#game');
    ok(label + ' 整张画布在安全区内且保持比例', b.x >= insets.left - 1 && b.y >= insets.top - 1 &&
      b.x + b.w <= width - insets.right + 1 && b.y + b.h <= height - insets.bottom + 1 &&
      Math.abs(Math.max(b.w, b.h) / Math.min(b.w, b.h) - 5 / 3) < 0.01, JSON.stringify(b));
    const bounds = await page.evaluate(() => {
      startRun();
      enterRoom(G.floor.rooms.find(r => r.kind === 'treasure'), 'N');
      G.room.pedestals = [ITEM_BY_ID.hot_pepper, ITEM_BY_ID.triple_feather].map((def, i) =>
        ({ x: 405 + 150 * i, y: 288, anim: 0, taken: false, def, choiceGroup: 1 }));
      const stick = document.getElementById('stick-base').getBoundingClientRect();
      const actions = document.getElementById('action-pad').getBoundingClientRect();
      const left = canvasXY({ clientX: stick.right, clientY: stick.bottom }).x;
      const right = canvasXY({ clientX: actions.left, clientY: actions.top }).x;
      const rects = [], stroke = ctx.strokeRect;
      ctx.strokeRect = (x, y, w, h) => rects.push({ x, y, w, h });
      try { drawRoomPreview(roomPreview()); } finally { ctx.strokeRect = stroke; }
      return { left, right, panel: rects[0] };
    });
    const { left, right, panel } = bounds;
    ok(label + ' 双选预览避开摇杆和道具键', panel && panel.x >= left && panel.x + panel.w <= right &&
      panel.y + panel.h <= 576, JSON.stringify(bounds));
    await page.evaluate(() => { G.player.x = 405; G.player.y = 288; });
    await tapGame(480, 194);
    eq(label + ' 带安全区时可点中确认键', await page.evaluate(() => G.stats.items), 1);
  }
  section('小屏邮包分页和主动道具');
  await page.evaluate(() => {
    G.player.itemsTaken = Array(11).fill('hot_pepper');
    equipActive(G.player, ACTIVE_BY_ID.act_freeze);
    G.player.active.charge = 4;
    setPaused(true);
  });
  await page.waitForTimeout(200);
  await tapGame(898, 475);
  ok('第二页保留全局槽位，点到主动道具', await page.evaluate(() =>
    G.paused && G.pausePage === 1 && pauseItemHit(516, 473).i === 11));
  await tapGame(516, 473);
  ok('查看主动道具不消耗充能', await page.evaluate(() =>
    G.pauseItem === 11 && srLive.textContent.includes('寒冬之息') && G.player.active.charge === 4));
  await tapGame(574, 473);
  ok('详情可跨页回到首件', await page.evaluate(() => G.pauseItem === 0 && G.pausePage === 0 && G.paused));
  await tapGame(65, 473);
  ok('首件向前切换回末件', await page.evaluate(() => G.pauseItem === 11 && G.pausePage === 1 && G.paused));
  await tapGame(766, 485);
  await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: {} });
  await page.setViewportSize({ width: 812, height: 375 });
  await page.waitForTimeout(300);
  await page.screenshot({ path: '/tmp/touch-ui-layout.png' });
  console.log('screenshot: /tmp/touch-ui-layout.png');
  await browser.close();
}

(async () => {
  hygiene();
  await layout();
  const fail = results.filter(r => !r.pass);
  console.log('\n' + (results.length - fail.length) + '/' + results.length + ' passed');
  if (fail.length) {
    for (const f of fail) console.log(' FAIL [' + f.group + '] ' + f.name + ' ' + f.extra);
    process.exit(1);
  }
})().catch(e => { console.error(e); process.exit(1); });
