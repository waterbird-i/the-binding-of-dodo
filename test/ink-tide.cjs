'use strict';
// node test/ink-tide.cjs — render repeatable first-floor references locally.
// For system Chrome use PW_CHANNEL=chrome. Nothing is written to player saves.
const { loadPlaywright, findChromium, ROOT, INDEX_URL } = require('./helpers.cjs');
const fs = require('fs');
const path = require('path');
const assert = require('node:assert/strict');

async function run() {
  const { chromium } = loadPlaywright();
  const browser = await chromium.launch(process.env.PW_CHANNEL
    ? { channel: process.env.PW_CHANNEL } : { executablePath: findChromium() || undefined });
  const errors = [];
  const dir = path.join(ROOT, '.playtest', 'ink-tide');
  fs.mkdirSync(dir, { recursive: true });
  try {
    const page = await browser.newPage({ viewport: { width: 960, height: 576 } });
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(INDEX_URL);
    const checks = await page.evaluate(() => {
      const snap = () => { render(); return canvas.toDataURL(); };
      const pictures = { cover: snap() };
      G.pendingSeedStr = 'INKBIRD';
      startRun();
      G.toast = G.floorIntro = null;
      const room = G.floor.rooms.find(r => r.kind === 'normal');
      const first = buildRoomBase(room).toDataURL();
      const repeated = buildRoomBase(room).toDataURL();
      const distinct = first !== G.room._base.toDataURL();
      pictures.start = snap();
      // Walk right while shooting up. The pose follows travel, even when
      // the aim is independent or a wall blocks the requested movement.
      const p = G.player;
      keys.KeyD = true;
      fireStack.push('ArrowUp');
      for (let i = 0; i < 20; i++) updatePlay(1 / 60);
      const strafe = p.gait.x > 0.99 && p.gait.y === 0 && p.aimY === -1 && G.tears.length > 0;
      p.x = FLOOR_X + FLOOR_W - p.r;
      p.y = FLOOR_Y + 90; // clear of the east door
      const phase = p.walk;
      updatePlay(1 / 60);
      const settling = p.walk === phase && p.gait.weight > 0 && p.gait.weight < 1;
      for (let i = 0; i < 20; i++) updatePlay(1 / 60);
      const blocked = p.walk === phase && p.gait.weight === 0 && !p.moving;
      releaseInput();
      enterRoom(room, 'W');
      G.fadeT = 0;
      for (let i = 0; i < 18; i++) updateDodoWalk(p, 150/60, 0, 1/60);
      Object.assign(p, { x: 285, y: 310, vx: 150, walk: 1, aimX: 1, aimY: 0 });
      room.rocks = [{cx:3, cy:1}, {cx:8, cy:5}, {cx:9, cy:1}];
      G.enemies = [['gaper',530,299], ['gaper',691,389], ['hopper',478,182],
        ['fly',616,225], ['fly',391,385]].map(([type,x,y],i) =>
          Object.assign(makeEnemy(type,x,y), { awake: !i, hopCd: 0.65, anim: i/2, spawnT: 0 }));
      G.tears = [350,415,480].map(x => ({x, y:300, vx:6, vy:0, r:6}));
      pictures.battle = snap();
      const box = minimapBox(), far = Tidebook.mapOpacity(box);
      G.player.x = 865;
      G.player.y = 102;
      const fades = Tidebook.mapOpacity(box) < far;
      enterRoom(G.floor.rooms.find(r => r.kind === 'boss'), 'S');
      G.fadeT = 0;
      for (let i = 0; i < 18; i++) updateDodoWalk(p, 0, -120/60, 1/60);
      Object.assign(p, {x:319, y:348, vx:0, vy:-120, walk:1.72});
      const boss = G.enemies[0];
      Object.assign(boss, {spawnT:0, anim:1.35, x:557});
      G.eshots = [-0.35,0,0.2,0.51,0.79].map((a,i) => ({
        x:boss.x-129*Math.cos(a), y:boss.y+129*Math.sin(a), r:i%2 ? 6 : 9
      }));
      pictures.boss = snap();
      G.eshots = [];
      Object.assign(boss, {atk:'slam', state:'attack', phase:4, mark:{x:557,y:248,r:SLAM_RADIUS,locked:true}, z:400});
      pictures.slam = snap();
      G.floorNum = 2;
      loadFloor();
      const next = snap();
      return {pictures, same: first === repeated, distinct, fades, strafe, settling, blocked,
        next: THEME_DEPTH === 2 && next !== pictures.start};
    });
    for (const key of ['same', 'distinct', 'fades', 'next', 'strafe', 'settling', 'blocked']) {
      assert.equal(checks[key], true, key);
    }
    const combat = await page.evaluate(() => {
      G.pendingSeedStr = 'POSE';
      startRun();
      const p = G.player;
      const cycle = () => {
        window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyV' }));
        window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyV' }));
        return G.motionIndex;
      };
      const styles = [G.motionIndex, cycle(), cycle(), cycle()];
      Object.assign(p, { fireDelay: 0.08, multishot: 3 });
      spawnPlayerTears(G, 1, 0);
      const volley = G.tears.length === 3 && p.shotPose.t === 0 && p.blink > 0;
      p.aimX = 0; p.aimY = -1;
      updatePlay(0.04);
      const recovery = !p.blink && p.shotPose.x === 1 && p.shotPose.t > 0;
      updatePlay(0.05);
      p.laser = true;
      fireStack.push('ArrowUp');
      updatePlay(0.1);
      releaseInput();
      updatePlay(0.05);
      const cancel = p.laserCharge === 0 && !p.shotPose;
      fireBrimstone(G, 0, -1);
      const beam = p.shotPose.laser && p.shotPose.y === -1;
      const hurt = () => hurtPlayer(G, 1, p.x + 50, p.y);
      G.hurtT = 0;
      Object.assign(p, { invuln: 0, shieldUp: true });
      hurt();
      const shield = !p.shieldUp && !p.hurtFlash && !G.hurtT;
      p.invuln = 0; p.dmgReduce = 1;
      hurt();
      const blocked = !p.hurtFlash && !G.hurtT;
      p.invuln = 0; p.dmgReduce = 0; p.soulHp = 1;
      const hp = p.hp;
      hurt();
      const soul = p.hp === hp && !p.soulHp && p.hurtFlash > 0 && p.hitX < -0.99;
      hurtPlayer(G, 1, p.x - 50, p.y);
      const immune = p.hp === hp && p.hitX < -0.99;
      const frames = [];
      for (const motion of styles) {
        G.motionIndex = motion;
        ctx.clearRect(0, 0, W, H);
        drawDodo(ctx, 90, 90, { motion, hurt: 0.9, hitX: -1, hitY: 0, shot: p.shotPose });
        frames.push(canvas.toDataURL());
      }
      return { styles, distinct: new Set(frames).size === 3, volley, recovery, cancel,
        beam, shield, blocked, soul, immune };
    });
    assert.deepEqual(combat.styles, [0, 1, 2, 0]);
    for (const [key, result] of Object.entries(combat)) {
      if (key !== 'styles') assert.equal(result, true, key);
    }
    assert.deepEqual(errors, []);
    for (const [name, url] of Object.entries(checks.pictures)) {
      fs.writeFileSync(path.join(dir, name + '.png'), Buffer.from(url.split(',')[1], 'base64'));
    }
    console.log('Ink Tide checks passed. Preview frames in ' + dir);
  } finally {
    await browser.close();
  }
}
run().catch(e => { console.error(e); process.exitCode = 1; });
