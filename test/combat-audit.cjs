'use strict';
// 独立配装进入首领房。从进门起只输入 WASD 和四向开火，按 60 Hz 记录模拟秒。
// 躲避器能看见位置、速度和预警，表现不可外推为真人胜率。
const assert = require('node:assert/strict');
const { loadPlaywright, findChromium, INDEX_URL } = require('./helpers.cjs');

(async () => {
  const exe = findChromium();
  const browser = await loadPlaywright().chromium.launch(exe ? { executablePath: exe } : {});
  try {
    const page = await browser.newPage();
    await page.goto(INDEX_URL);
    const report = await page.evaluate(() => {
      const samples = [];
      const seeds = ['DODO00010', 'DODO00020', 'DODO00040', 'DODO00088', 'DODO00993'];
      const builds = {
        base: [], pepper: ['hot_pepper'], rapid: ['sad_onion', 'tiny_pupil'],
        triple: ['triple_feather'], laser: ['brimstone'], rage: [], defense: ['holy_mantle', 'iron_bar'],
      };
      const moves = [];
      for (let x = -1; x <= 1; x++) for (let y = -1; y <= 1; y++) moves.push({ x, y });
      // 只按当前画面预测短距离的移动。保留惯性，贴墙和迎着弹道的走法优先避开。
      function steer(p, e) {
        let best = Infinity, choice;
        for (const move of moves) {
          const speed = (p.moveSpeed + rageSpeedAdd(p)) / (Math.hypot(move.x, move.y) || 1);
          let cost = 0;
          for (const t of [0.10, 0.2, 0.32, 0.46]) {
            const inertia = (1 - Math.exp(-12 * t)) / 12;
            const x = clamp(p.x + p.vx * inertia + move.x * speed * (t - inertia), FLOOR_X + p.r, W - FLOOR_X - p.r);
            const y = clamp(p.y + p.vy * inertia + move.y * speed * (t - inertia), FLOOR_Y + p.r, H - FLOOR_Y - p.r);
            const dx = Math.abs(x - e.x - e.vx * t), dy = Math.abs(y - 10 - e.y - e.vy * t);
            const d = Math.hypot(dx, dy);
            cost += Math.min(dx, dy) * 0.8 + Math.abs(d - 195) * 0.25;
            cost += Math.max(0, 116 - d) * 7;
            cost += Math.max(0, 120 - Math.min(x, W - x, y, H - y)) * 0.8;
            if (e.mark) cost += Math.max(0, e.mark.r + 57 - dist(x, y, e.mark.x, e.mark.y)) * 7;
            if (e.atk === 'dash' && e.phase === 1) {
              const a = e.data.aim;
              const offset = Math.abs((x - e.x) * Math.sin(a) - (y - e.y) * Math.cos(a));
              cost += Math.max(0, e.r + p.r + 32 - offset) * 14;
            }
            for (const shot of G.eshots) {
              const gap = dist(x, y, shot.x + shot.vx * t, shot.y + shot.vy * t) - shot.r - p.r;
              cost += Math.max(0, 23 - gap) * 32 * (1 - t);
            }
          }
          if (cost < best) { best = cost; choice = move; }
        }
        keys.KeyA = choice.x < 0; keys.KeyD = choice.x > 0;
        keys.KeyW = choice.y < 0; keys.KeyS = choice.y > 0;
      }

      function fight(seed, depth, build, equipment, difficulty = 'normal') {
        setDifficulty(difficulty);
        G.charIdx = CHAR_DEFS.findIndex(c => c.id === (build === 'rage' ? 'rage' : 'dodo'));
        G.pendingSeedStr = seed;
        startRun();
        const p = G.player;
        for (const id of equipment) {
          applyItemToPlayer(p, ITEM_BY_ID[id]); clampPlayerStats(p);
          p.itemsTaken.push(id); checkTransformations(G, p);
        }
        if (depth > 1) { G.floorNum = depth; loadFloor(); }
        enterRoom(G.floor.rooms.find(r => r.kind === 'boss'), 'S');
        const e = G.enemies[0];
        let frames = 0, targetable = 0, berserk = 0;
        const opening = e.opening;
        const secs = f => +(f / 60).toFixed(2);
        withRng(floorSeed(G.runSeed, depth, 0xf17e), () => {
          while (!e.dead && G.state === 'play' && frames < 180 * 60) {
            if (G.dev) throw new Error('Developer immunity is on');
            if (e.spawnT <= 0 && e.z <= (p.laser ? 120 : 30)) targetable++;
            if (rageBerserk(p)) berserk++;
            if (!(frames % 5)) steer(p, e);
            const dx = e.x - p.x, dy = e.y - p.y + 10;
            fireStack[0] = Math.abs(dx) > Math.abs(dy)
              ? (dx > 0 ? 'ArrowRight' : 'ArrowLeft') : (dy > 0 ? 'ArrowDown' : 'ArrowUp');
            updatePlay(1 / 60);
            frames++;
          }
        });
        const result = e.dead ? 'clear' : G.deathSource || 'timeout';
        samples.push({ seed, depth, difficulty, build, opening, hp: e.maxHpRef,
          elapsed: secs(frames), targetable: secs(targetable), berserk: secs(berserk),
          dealt: +(e.maxHpRef - Math.max(0, e.hp)).toFixed(2), taken: G.floorDamage, result });
      }

      for (const seed of seeds) {
        for (const depth of [1, 2]) for (const [build, equipment] of Object.entries(builds)) {
          fight(seed, depth, build, equipment);
        }
      }
      // 原测评的五个种子第二层恰好都以三连射开场，另补冲刺与潜地。
      for (const seed of ['DODO00001', 'DODO00005']) {
        for (const [build, equipment] of Object.entries(builds)) fight(seed, 2, build, equipment);
      }
      for (const d of ['easy', 'hard']) fight(seeds[4], 1, 'triple', builds.triple, d);
      return samples;
    });
    console.log(JSON.stringify(report));
    for (const r of report) {
      assert.ok(r.elapsed > 0 && r.targetable > 0 && r.targetable < r.elapsed && r.dealt > 0);
      assert.notEqual(r.result, 'timeout');
      assert.equal(r.hp, r.depth === 2 ? 420 : { easy: 150, normal: 200, hard: 300 }[r.difficulty]);
      if (r.result === 'clear') assert.equal(r.dealt, r.hp);
    }
    assert.equal(new Set(report.filter(r => r.depth === 2).map(r => r.opening)).size, 3);
    assert.ok(report.some(r => r.build === 'rage' && r.berserk > 0));
    assert.ok(report.some(r => r.depth === 2 && r.result === 'clear'));
  } finally { await browser.close(); }
})().catch(err => { console.error(err); process.exitCode = 1; });
