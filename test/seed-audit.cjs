'use strict';
// 在独立 file:// 页面复算首层样本，只运行生成与碰撞逻辑，不写玩家存储。
const assert = require('node:assert/strict');
const { loadPlaywright, findChromium, INDEX_URL } = require('./helpers.cjs');

(async () => {
  const exe = findChromium();
  const browser = await loadPlaywright().chromium.launch(exe ? { executablePath: exe } : {});
  try {
    const page = await browser.newPage();
    await page.goto(INDEX_URL);
    const report = await page.evaluate(() => {
      const sample = { seeds: 10000, near: 0, pairs: 0, main: 0, active: 0, defense: 0, rooms: 0,
        emptyOrPillars: 0, duplicates: 0, rerollDuplicates: 0, unreachable: 0, unsafe: 0, noLetter: 0,
        mini: 0, slow: 0, mismatched: 0, openings: {}, orders: new Set(), focus: {} };
      const p = G.player = makePlayer('dodo');
      G.floorNum = 1; G.charIdx = 0; META.unlocked = {};
      const main = new Set(), defense = new Set();
      for (const d of poolDefs('treasure')) {
        const test = makePlayer('dodo'); d.apply(test);
        if (test.multishot > 1 || test.homing || test.piercing || test.bounce ||
            test.explosive || test.split || test.spectral) main.add(d.id);
        if (test.maxHp > p.maxHp || test.shieldMax || test.extraLives || test.dmgReduce) defense.add(d.id);
      }
      const make = (depth, hard) => withRng(floorSeed(G.runSeed, depth, 0), () => generateFloor(depth, hard));
      const resolve = r => withRng(floorSeed(G.runSeed, 1, r.seed), () => resolvePedestals(r, p));
      const sig = f => f.rooms.map(r => [r.kind, r.gx, r.gy, r.seed, Object.keys(r.doors).join(''),
        r.rocks.map(o => o.cx + COLS * o.cy).join('.'), r.pedestals.map(o => o.def && o.def.id).join('.')].join('/')).join('|');
      function accessible(f) {
        const visited = new Set([f.start]);
        for (const room of visited) for (const [side, next] of Object.entries(room.doors)) {
          if (next.doors[OPP[side]] !== room) return false;
          if (next.kind !== 'secret') visited.add(next);
        }
        return visited.size === f.rooms.filter(r => r.kind !== 'secret').length;
      }
      function connected(r) {
        const tiles = new Uint8Array(COLS * ROWS);
        for (const rock of r.rocks) tiles[rock.cy * COLS + rock.cx] = 1;
        const q = [(tiles.length - 1) / 2]; tiles[q[0]] = 2;
        for (let i = 0; i < q.length; i++) {
          const k = q[i];
          for (const j of [k - COLS, k + COLS, k - 1, k + 1]) {
            if (tiles[j] !== 0 || Math.abs(k % COLS - j % COLS) > 1) continue;
            tiles[j] = 2; q.push(j);
          }
        }
        return !tiles.includes(0) && [6, 84, 39, 51].every(k => tiles[k] === 2);
      }
      for (let i = 1; i <= sample.seeds; i++) {
        const seed = 'DODO' + String(i).padStart(5, '0');
        G.runSeed = seedFromString(seed);
        setDifficulty('normal');
        const f = G.floor = make(1, false);
        if (!accessible(f)) sample.unreachable++;
        const tr = f.rooms.find(r => r.kind === 'treasure');
        if (Object.values(f.start.doors).includes(tr)) sample.near++;
        resolve(tr);
        const ids = tr.pedestals.map(o => o.def.id);
        if (ids.length === 2) sample.pairs++;
        if (new Set(ids).size !== ids.length) sample.duplicates++;
        if (ids.some(id => main.has(id))) sample.main++;
        if (ids.some(id => defense.has(id))) sample.defense++;
        if (ids.some(id => ACTIVE_BY_ID[id])) sample.active++;
        const normal = sig(f);
        for (const mode of ['easy', 'hard', 'normal']) {
          setDifficulty(mode);
          const other = make(1, false);
          resolve(other.rooms.find(r => r.kind === 'treasure'));
          if (sig(other) !== normal) sample.mismatched++;
        }
        G.room = tr;
        G.particles = [];
        withRng(floorSeed(G.runSeed, 1, 33), () => ACTIVE_BY_ID.act_d6.use(G));
        const rerolled = tr.pedestals.filter(o => !o.taken).map(o => o.def.id);
        if (new Set(rerolled).size !== rerolled.length) sample.rerollDuplicates++;
        const firstTwo = [f, make(2, false)];
        if (firstTwo.some(fl => fl.rooms.some(r => r.kind === 'miniboss'))) sample.mini++;
        G.floorNum = 2;
        const opening = makeBoss(bossDefForFloor(2), 480, 245).opening;
        sample.openings[opening] = (sample.openings[opening] || 0) + 1;
        const order = Array.from({ length: 12 }, (_, j) => bossDefForFloor(j + 1).id);
        if (new Set(order).size !== 12) sample.mismatched++;
        sample.orders.add(order.join(','));
        G.floorNum = 1;
        const groups = [];
        for (const r of f.rooms.filter(r => r.kind === 'normal')) {
          sample.rooms++;
          if (r.rocks.length === 0 || (r.rocks.length === 4 &&
              r.rocks.every(o => [3, 9].includes(o.cx) && [2, 4].includes(o.cy)))) sample.emptyOrPillars++;
          if (!connected(r)) sample.unreachable++;
          G.room = r; G.enemies = []; p.x = W / 2; p.y = FLOOR_Y + 40;
          withRng(floorSeed(G.runSeed, 1, r.seed ^ 0x711e), () => spawnRoomEnemies(r));
          if (!G.enemies.length || G.enemies.some(e => dist(e.x, e.y, p.x, p.y) < 190 ||
              pointHitsRock(r, e.x, e.y))) sample.unsafe++;
          if (G.enemies.some(e => e.type === 'spitter' && e.shotSpeed < 230)) sample.slow++;
          groups.push(G.enemies.map(e => e.type).join(','));
          placeLetter(r);
          const l = G.letter;
          if (!l) sample.noLetter++;
          else if (dist(l.x, l.y, p.x, p.y) < 130 || pointHitsRock(r, l.x, l.y) ||
            Object.values(DOOR_POS).some(d => dist(l.x, l.y, d.x, d.y) < 150) ||
            G.enemies.some(e => dist(l.x, l.y, e.x, e.y) < e.r + 60)) sample.unsafe++;
        }
        if ([10, 20, 40, 88, 993].includes(i)) sample.focus[seed] = { ids, opening, groups };
        if (i <= 100) for (const d of [5, 9]) {
          const danger = make(d, true);
          if (!accessible(danger) || danger.rooms.some(r => r.kind === 'normal' && !connected(r))) sample.unreachable++;
          if (danger.rooms.find(r => r.kind === 'treasure').pedestals.length !== 2) sample.mismatched++;
        }
      }
      return { ...sample, orders: sample.orders.size };
    });
    console.log(JSON.stringify(report, null, 2));
    for (const key of ['duplicates', 'rerollDuplicates', 'unreachable', 'unsafe', 'mini', 'mismatched'])
      assert.equal(report[key], 0, key);
    assert.ok(report.near >= 9200 && report.pairs > 5000 && report.active > 1000 && report.defense > 0);
    assert.ok(report.main >= 3800 && report.main <= 4200);
    assert.ok(Math.abs(report.emptyOrPillars / report.rooms - 0.25) < 0.02);
    assert.ok(report.slow > 0 && Object.keys(report.openings).length === 3 && report.orders === 8);
  } finally { await browser.close(); }
})().catch(err => { console.error(err); process.exitCode = 1; });
