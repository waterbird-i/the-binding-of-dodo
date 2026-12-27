'use strict';
const { section, ok, INDEX_URL } = require('../helpers.cjs');

module.exports = async ({ context }) => {
  section('回信折痕');
  const sandbox = await context.browser().newContext();
  try {
    const page = await sandbox.newPage();
    await page.goto(INDEX_URL);
    const result = await page.evaluate(() => {
      const out = {};
      G.dev = false;
      G.charIdx = CHAR_DEFS.findIndex(c => c.id === 'dodo');
      G.pendingSeedStr = 'DODO00088';
      setDifficulty('normal');
      startRun();
      const room = G.floor.rooms.find(r => r.kind === 'normal');
      room.rocks = [];
      const dt = 1 / 60;
      const near = (a, b) => Math.abs(a - b) < 1e-8;
      function scene() {
        G.freeze = 0;
        G.player = makePlayer('dodo');
        enterRoom(room, 'N');
        G.enemies = [];
        Object.assign(G.player, { x: 200, y: 298, damage: 8 });
        G.letter = { x: 320, y: 288 };
        return G.player;
      }
      // 后续碰撞样本只保留折痕，移除普通主弹和第一轮回射，避免重复计伤。
      function makeLine(extra = {}) {
        const p = scene();
        stampLetter(G, p.x, p.y - 10, 0, 150, p.tearSize);
        Object.assign(p, { x: 640, y: 288 }, extra);
        spawnPlayerTears(G, 0, -1);
        G.tears = [];
        return p;
      }
      const enemy = (x, y, opts = {}) => Object.assign(makeEnemy('gaper', x, y, 1),
        { spawnT: 0, hp: 30 }, opts);
      const planes = () => G.tears.filter(t => t.reply && t.returned);

      // 与实际键盘共用事件监听和 updatePlay，无额外确认、道具或专用按键。
      const key = (code, down) => window.dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { code }));
      let p = scene();
      G.enemies = [enemy(800, 200, { spawnT: 5 })];
      key('ArrowRight', true); updatePlay(dt); key('ArrowRight', false);
      for (let i = 0; i < 20; i++) updatePlay(dt);
      const stamped = G.letter?.angle === 0 && !G.fold;
      key('KeyS', true);
      for (let i = 0; i < 30; i++) updatePlay(dt);
      key('KeyS', false);
      const moved = p.y >= 298 + TILE && !G.fold;
      key('ArrowUp', true); updatePlay(dt); key('ArrowUp', false);
      out.keys = stamped && moved && !G.letter && G.tears.some(t => t.reply && t.vx > 0) &&
        G.fold?.x === 320 && G.fold.y === 288 && G.fold.ex === p.x && G.fold.ey === p.y;

      p = scene();
      p.laser = true;
      fireBrimstone(G, 1, 0);
      p.y += TILE - 1;
      fireBrimstone(G, 0, -1);
      const wait = !!G.letter && !G.fold;
      p.y++;
      fireBrimstone(G, 0, -1);
      out.laserReply = wait && !G.letter && G.fold?.x === 320 && G.fold.ex === p.x &&
        G.fold.ey === p.y && G.beams.some(b => b.x === 320);

      p = makeLine();
      const a = enemy(360, 288), b = enemy(420, 288, { spawnT: 1 });
      const c = enemy(520, 288, { z: 200 }), d = enemy(730, 288);
      G.enemies = [a, b, c, d];
      addEnemyTear(G, 480, 288, 0, 50, 5, 1);
      updateEnemyShots(G, 0);
      out.zero = G.fold?.life === 1.2 && G.fold.left === 3 && a.hp === 30 &&
        G.eshots.length === 1 && !G.tears.length;
      p.x = 720; p.y = 440; p.damage = 40;
      updateEnemyShots(G, dt);
      out.fixed = G.fold?.ex === 640 && G.fold.ey === 288 && near(G.fold.life, 1.2 - dt) &&
        a.hp === 24 && b.hp === 30 && c.hp === 30 && d.hp === 30;
      b.spawnT = 0; c.z = 0; a.y = 420;
      updateEnemyShots(G, dt);
      a.y = 288;
      updateEnemyShots(G, dt);
      out.once = [a, b, c].every(e => e.hp === 24) && d.hp === 30;
      for (let i = 3; i < 71; i++) updateEnemyShots(G, dt);
      const last = G.fold && near(G.fold.life, dt);
      updateEnemyShots(G, dt + 1e-6);
      const late = enemy(460, 288);
      G.enemies = [late]; G.tears = [];
      addEnemyTear(G, 460, 288, 0, 50, 5, 1);
      updateEnemyShots(G, dt);
      out.expire = last && !G.fold && late.hp === 30 && G.eshots.length === 1 && !planes().length;

      p = makeLine({ explosive: 72, ipecac: true, split: 2, multishot: 3 });
      // 一帧从线下 60 穿到线上 60，起终点均不在线上。另一发仅穿过延长线。
      addEnemyTear(G, 430, 348, -Math.PI / 2, 7200, 6, 1);
      addEnemyTear(G, 740, 348, -Math.PI / 2, 7200, 6, 1);
      updateEnemyShots(G, dt);
      out.sweep = planes().length === 1 && G.fold?.left === 2 && G.eshots.length === 1 && near(G.eshots[0].x, 740);
      G.eshots = [];
      // 端点敌弹先于玩家碰撞处理。容量耗尽后，仍保留接触伤害。
      addEnemyTear(G, p.x, p.y, 0, 0, 5, 1);
      bossShotFrom(G, 480, 288, 0, 100, 5, 1, 1);
      addEnemyTear(G, 520, 288, 0, 0, 5, 1);
      updateEnemyShots(G, dt);
      const shots = planes();
      out.budget = p.hp === 6 && G.fold?.left === 0 && shots.length === 3 && G.eshots.length === 1 &&
        shots.every(t => !t.mainShot && !t.split && !t.explosive && !t.selfHarm &&
          Number.isFinite(t.damage) && t.damage > 0 && Math.hypot(t.vx, t.vy) > 0);
      const newcomer = enemy(500, 288);
      G.enemies = [newcomer];
      updateEnemyShots(G, dt);
      out.spent = newcomer.hp === 24 && G.eshots.length === 1 && planes().length === 3;
      const plane = shots[0];
      if (plane) {
        const { x, y } = plane;
        const fly = Object.assign(makeEnemy('boomfly', x, y, 1), { hp: 0.01, spawnT: 0 });
        const bystander = enemy(x + 50, y);
        G.letter = { x, y };
        Object.assign(p, { x, y, hp: 6, invuln: 0 });
        G.tears = [plane]; G.enemies = [fly, bystander];
        updateTears(G, 0.005);
        out.safe = fly.dead && bystander.hp === 30 && p.hp === 6 && G.letter?.angle == null && !G.tears.length;
      }

      p = makeLine();
      p.x = 480; p.y = 390;
      addEnemyLaser(G, { x: 480, y: 160, angle: Math.PI / 2, warm: 0, life: 1, len: 300 });
      updateEnemyShots(G, dt); updateLasers(G, dt);
      out.laser = p.hp === 5 && G.lasers.length === 1 && G.fold?.left === 3 && !planes().length;
      enterRoom(G.floor.start, 'S');
      out.leave = !G.fold;
      makeLine();
      const active = !!G.fold;
      onRoomCleared(room);
      out.clear = active && !G.fold;

      const bossRoom = G.floor.rooms.find(r => r.kind === 'boss');
      enterRoom(bossRoom, 'S');
      const boss = G.enemies[0];
      boss.spawnT = 0;
      damageEnemy(G, boss, boss.hp - boss.maxHpRef / 2 - 1, 0, 0);
      updateBossAI(G, boss, dt);
      const before = !boss.rage && !G.letter;
      damageEnemy(G, boss, 1, 0, 0);
      updateBossAI(G, boss, dt);
      const l = G.letter;
      out.rage = before && boss.rage && !!l && l.angle == null &&
        dist(l.x, l.y, G.player.x, G.player.y) >= 130 && !pointHitsRock(bossRoom, l.x, l.y) &&
        G.enemies.every(e => dist(l.x, l.y, e.x, e.y) >= e.r + 60) &&
        Object.values(DOOR_POS).every(d => dist(l.x, l.y, d.x, d.y) >= 150);
      if (l) {
        stampLetter(G, l.x - 40, l.y, 0, 80, 5);
        G.player.x += TILE;
        spawnPlayerTears(G, 1, 0);
        updateBossAI(G, boss, dt);
        out.single = !G.letter && !!G.fold;
      }
      damageEnemy(G, boss, boss.hp, 0, 0);
      out.killed = boss.dead && !G.fold && !G.letter;
      G.pendingSeedStr = 'DODO00088';
      startRun();
      enterRoom(G.floor.rooms.find(r => r.kind === 'boss'), 'S');
      const second = G.enemies[0];
      second.spawnT = 0;
      damageEnemy(G, second, second.hp / 2, 0, 0);
      updateBossAI(G, second, dt);
      const unread = !!G.letter;
      damageEnemy(G, second, second.hp, 0, 0);
      updateBossAI(G, second, dt);
      out.unread = unread && second.dead && !G.letter;
      G.floorNum = 3;
      enterRoom(makeRoom(1, 0, 'miniboss'), 'S');
      const mini = G.enemies[0];
      mini.spawnT = 0;
      damageEnemy(G, mini, mini.hp / 2, 0, 0);
      updateBossAI(G, mini, dt);
      out.mini = mini.rage && !G.letter;
      return out;
    });
    ok('只用方向键射击和 WASD 移动即可盖章、回射和展开折痕', result.keys);
    ok('激光回射沿用一格门槛，差一像素不展开', result.laserReply);
    ok('时间冻结不消耗折痕寿命、接触次数和拦截次数', result.zero);
    ok('折痕定点并保存开火时攻击，跳过出生、高空和延长线', result.fixed);
    ok('落地和出生结束后可命中，反复进出同一折痕只受伤一次', result.once);
    ok('1.2 秒结束后停止拦截和伤害', result.expire);
    ok('跨帧高速敌弹被截获，延长线上的敌弹通过', result.sweep);
    ok('脚下端点和首领弹均可拦截，三发上限不受多发、分裂和爆炸影响', result.budget);
    ok('三次用尽后折痕仍能伤害新敌人', result.spent);
    ok('纸飞机可击杀爆炸飞虫，不自伤、不连爆、不分裂、不再盖章', result.safe);
    ok('敌方激光可穿过折痕并命中玩家，不消耗拦截次数', result.laser);
    ok('切换房间和清场均移除折痕', result.leave && result.clear);
    ok('正式首领恰到半血时，在安全位置放一封信', result.rage);
    ok('狂暴信只投一次，首领死亡后移除折痕和未用的信', result.single && result.killed && result.unread);
    ok('小首领狂暴不发信', result.mini);
  } finally {
    await sandbox.close();
  }
};
