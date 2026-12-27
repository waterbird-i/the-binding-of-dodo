'use strict';
// PW_CHANNEL=chrome node test/ink-atlas.cjs
// Use a fresh browser context. The contact sheets call the actual Canvas
// renderers, while the room shots use the game's floor and encounter logic.
const { loadPlaywright, findChromium, ROOT, INDEX_URL } = require('./helpers.cjs');
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');

function captureAtlas() {
  const pictures = {};
  function check(value, message) {
    if (!value) throw new Error(message);
  }
  function surface(w, h) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  }
  // Render each specimen on transparent pixels first. A label or a coloured
  // backing card must not make an empty or duplicated drawing pass.
  function specimen(size, draw, label) {
    // Rasterise the vector paths at least as large as their atlas tiles.
    const scale = size < 64 ? 4 : size < 128 ? 2 : 1;
    const c = surface(size * scale, size * scale);
    const g = c.getContext('2d');
    g.scale(scale, scale);
    draw(g, size / 2);
    g.scale(1 / scale, 1 / scale);
    check(g.getTransform().isIdentity, label + ' leaked its transform');
    const pixels = g.getImageData(0, 0, c.width, c.height).data;
    check(pixels.some((v, i) => i % 4 === 3 && v > 127), label + ' is empty');
    return c;
  }
  function sheet(key, cells, cols, w, h) {
    const c = surface(cols*w, Math.ceil(cells.length/cols)*h);
    const g = c.getContext('2d');
    g.fillStyle = '#fff4d8';
    g.fillRect(0, 0, c.width, c.height);
    g.font = 'bold 14px sans-serif';
    g.textAlign = 'center';
    cells.forEach(([image, name], i) => {
      const x = i % cols*w, y = Math.floor(i/cols)*h;
      g.fillStyle = Math.floor(i/cols)%2 ? '#d6e6dc' : '#f0dfbc';
      g.fillRect(x+2, y+2, w-4, h-4);
      const k = Math.min((w-6)/image.width, (h-28)/image.height);
      const iw = image.width*k, ih = image.height*k;
      g.drawImage(image, x+(w-iw)/2, y+(h-24-ih)/2, iw, ih);
      g.fillStyle = '#1d3441';
      g.fillText(name, x+w/2, y+h-10, w-8);
    });
    pictures[key] = c.toDataURL();
  }
  function enter(r, side = Object.keys(r.doors)[0]) {
    enterRoom(r, side);
    G.toast = G.floorIntro = G.floorCurse = null;
    G.fadeT = G.shake = 0;
    for (const e of G.enemies) e.spawnT = 0;
  }
  function snap(key) {
    render();
    pictures[key] = canvas.toDataURL();
  }
  const names = ['Gaper','Fly','Hopper','Spitter','Sentry','Boomfly','Globin','Knight','Vis'];
  const draw = [drawGaper,drawFly,drawHopper,drawSpitter,drawSentry,drawBoomfly,drawGlobin,drawKnight,drawVis];
  function actors(attack) {
    const cells = names.map((name, i) => {
      const e = makeEnemy(name.toLowerCase(), 40, 40, 1);
      Object.assign(e, { anim: attack ? 0.72 : 0.5, awake: attack, hopCd: attack ? 0.03 : 0.8,
        faceX: attack ? 1 : -1, faceY: 0, spin: 0.35, vx: 0, charge: attack ? 0.68 : 0,
        pile: attack ? 0.9 : 0, charging: attack ? 0.65 : 0, homingShots: attack });
      return [specimen(80, g => draw[i](g,e), name), name];
    });
    for (const [label, fn, opts] of [
      ['玩家', drawTear, {vx:1,vy:0}], ['敌弹', drawEnemyShot, {}],
      ['dumate', drawEnemyShot, {du:true}],
    ]) {
      cells.push([specimen(32, (g,p) => fn(g, {x:p, y:p, r:7, ...opts}), label), label]);
    }
    return cells;
  }

  setDifficulty('normal');
  G.pendingSeedStr = 'DODO00002';
  startRun();
  const floors = [], bosses = [], backgrounds = new Set();
  const refs = actors(false);
  const fingerprints = refs.map(([c]) => c.toDataURL());
  check(new Set(fingerprints).size === refs.length, 'duplicate actors or projectile styles');
  sheet('actors', refs.concat(actors(true)), 6, 174, 156);
  // Use one seed for all background checks. Differences must come from the
  // theme, not the normal variation between room seeds or a changed HUD.
  const thumb = surface(160, 96);
  function backdrop() {
    const base = buildRoomBase({ kind:'normal', seed:17827 });
    thumb.getContext('2d').drawImage(base, 0, 0, thumb.width, thumb.height);
    return thumb.toDataURL();
  }
  function bossCell(b) {
    const c = specimen(224, (g,p) => drawBossByDef(g, {
      ...b, x:p, y:p, spawnT:0, anim:1.3, mouthOpen:0.2,
    }), b.def.id);
    bosses.push([c,b.name]);
  }
  const specials = new Set(['treasure','shop','sacrifice','challenge','curse','secret','devil']);
  for (let depth=1; depth<=FLOOR_COUNT; depth++) {
    if (depth>1) { G.floorNum = depth; loadFloor(); }
    check(THEME_DEPTH === depth, 'stale theme on floor ' + depth);
    const sample = backdrop();
    check(sample === backdrop(), 'unstable room on floor ' + depth);
    backgrounds.add(sample);
    actors(false).forEach(([c,name], i) => {
      check(c.toDataURL() === fingerprints[i], name + ' changed on floor ' + depth);
    });
    if (depth===1) {
      G.paused = true;
      G.pauseAnim = 1;
      G.toast = G.floorIntro = null;
      snap('pause');
      G.unlockPanel = true;
      snap('codex');
      G.unlockPanel = false;
      G.paused = false;
      enter(G.floor.start.doors.W, 'E');
      check(G.enemies.some(e => e.type === 'spitter'), 'missing DODO00002 west spitter');
    } else enter(G.floor.rooms.find(r => r.kind === 'normal'));
    render();
    if ([1,2,12].includes(depth)) pictures['floor-'+depth] = canvas.toDataURL();
    const frame = surface(480,288);
    frame.getContext('2d').drawImage(canvas,0,0,480,288);
    floors.push([frame, depth + '  ' + FLOOR_NAMES[depth-1]]);

    enter(G.floor.rooms.find(r => r.kind === 'boss'));
    const boss = G.enemies[0];
    bossCell(boss);
    if (depth===2 || depth===12) snap('boss-'+depth);
    if (depth === FLOOR_COUNT) {
      for (const def of [FINAL_BOSS_DEF,DUMATE_DEF]) bossCell(makeBoss(def,W/2,H/2));
    } else if (depth===4 || specials.has('devil')) {
      // Dark dodo guarantees the deal roll. Use the actual reward placement
      // and door attachment, then restore the player before taking the frame.
      const id = G.player.charId;
      G.player.charId = 'dark';
      G.enemies = [];
      withRng(321, () => onBossKilled(G,boss));
      G.player.charId = id;
      G.room.cleared = true;
      G.toast = null;
      if (depth===4) snap('fork');
    }
    for (const kind of specials) {
      const room = G.floor.rooms.find(r => r.kind === kind);
      if (!room) continue;
      enter(room);
      if (kind === 'devil') Object.assign(G.player, {x:W/2, y:H/2+125});
      snap(kind);
      specials.delete(kind);
    }
  }
  check(!specials.size, 'missing rooms ' + [...specials].join(', '));
  check(backgrounds.size === 12, 'expected 12 distinct backdrops');
  check(new Set(bosses.map(([c]) => c.toDataURL())).size === 14, 'expected 14 distinct bosses');
  sheet('floors', floors, 3, 484, 316);
  sheet('bosses', bosses, 7, 220, 240);
  const items = [...ITEM_DEFS,...ACTIVE_DEFS].map(def => [
    specimen(60, (g,p) => drawItemIcon(g,p,p,def), def.id), def.name,
  ]);
  check(new Set(items.map(([c]) => c.toDataURL())).size === items.length, 'duplicate stamps');
  sheet('items', items, 10, 112, 94);
  const drops = ['heart','halfheart','soulheart','coin','chest','bomb','battery','soulflame'];
  sheet('pickups', drops.map(kind => [
    specimen(64, (g,p) => drawPickup(g,{kind,x:p,y:p,anim:0.3}), kind), kind,
  ]), 8, 126, 146);
  return {pictures, summary: [floors.length,bosses.length,names.length,items.length,drops.length]};
}

async function run() {
  const {chromium} = loadPlaywright();
  const browser = await chromium.launch(process.env.PW_CHANNEL
    ? { channel: process.env.PW_CHANNEL } : { executablePath: findChromium() || undefined });
  try {
    const errors = [];
    const page = await browser.newPage({viewport:{width:960,height:576}});
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(INDEX_URL);
    const {pictures, summary} = await page.evaluate(captureAtlas);
    assert.deepEqual(errors, []);
    const dir = path.join(ROOT,'.playtest','ink-atlas');
    fs.mkdirSync(dir,{recursive:true});
    for (const [name,url] of Object.entries(pictures)) {
      fs.writeFileSync(path.join(dir,name+'.png'), Buffer.from(url.split(',')[1],'base64'));
    }
    console.log('Ink atlas passed (floors, bosses, enemies, items, pickups):',summary,'in',dir);
  } finally {
    await browser.close();
  }
}
run().catch(error => { console.error(error); process.exitCode = 1; });
