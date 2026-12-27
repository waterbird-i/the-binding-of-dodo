'use strict';
// ---------------- render ----------------
function render() {
  ctx.save();
  if (G.shake > 0 && !G.paused) ctx.translate(rand(-G.shake, G.shake) * 0.5, rand(-G.shake, G.shake) * 0.5);

  if (G.state === 'menu') {
    renderMenu();
    ctx.restore();
    applyPostFX(ctx);
    // the codex is an interface, not scenery: drawn above the grain so its 12px
    // condition lines stay readable (renderMenu no longer draws it itself)
    if (G.unlockPanel) renderUnlockPanel();
    if (G.mail) renderMail();
    if (G.confirmReplace) renderReplacePrompt();
    return;
  }

  // room base
  const room = G.room;
  if (!room._base) buildRoomBase(room);
  ctx.drawImage(room._base, 0, 0);

  // blood stains
  for (const s of room.stains) drawStain(ctx, s);

  drawLetter(ctx);

  // trapdoor
  if (room.trapdoor) {
    ctx.save();
    ctx.translate(room.trapdoor.x, room.trapdoor.y);
    ctx.fillStyle = '#0c0906';
    ctx.strokeStyle = PAL.outline;
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.ellipse(0, 0, 26, 18, 0, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#3a2c1c';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(0, 0, 19, 12, 0, 0, TAU); ctx.stroke();
    ctx.restore();
  }
  // the spiked hatch: same hole, ringed with red spikes and an ominous pulse
  if (room.trapdoorHard) {
    const td = room.trapdoorHard;
    ctx.save();
    ctx.translate(td.x, td.y);
    ctx.fillStyle = '#a3271b';
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * TAU;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 22, Math.sin(a) * 15);
      ctx.lineTo(Math.cos(a + 0.2) * 32, Math.sin(a + 0.2) * 22.5);
      ctx.lineTo(Math.cos(a - 0.2) * 32, Math.sin(a - 0.2) * 22.5);
      ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = '#160806';
    ctx.strokeStyle = '#7e1a10';
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.ellipse(0, 0, 26, 18, 0, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = 'rgba(201,35,26,' + (0.3 + 0.3 * Math.sin(performance.now() / 220)) + ')';
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.ellipse(0, 0, 36, 26, 0, 0, TAU); ctx.stroke();
    ctx.restore();
  }

  // doors (hidden secret walls draw nothing — the wall looks solid)
  const DOOR_KINDS = { boss: 1, treasure: 1, shop: 1, curse: 1, challenge: 1, secret: 1, devil: 1, sacrifice: 1 };
  for (const side of ['N', 'S', 'W', 'E']) {
    const next = room.doors[side];
    if (!next) continue;
    if (room.hiddenSides && room.hiddenSides[side]) continue;
    const doorKind = DOOR_KINDS[next.kind] ? next.kind
      : (room.kind === 'curse' ? 'curse' : 'normal');   // curse spikes hurt on the way out too
    drawDoor(ctx, side, room.cleared ? 'open' : 'closed', doorKind);
  }

  // rocks
  for (const rk of room.rocks) drawRock(ctx, rk.cx, rk.cy, room.seed);

  // sacrifice altar spikes / devil statue (room furniture, drawn live)
  if (room.kind === 'sacrifice') drawSpikeBed(ctx, W / 2, H / 2, performance.now() / 1000);
  if (room.kind === 'devil') drawDevilStatue(ctx, W / 2, H / 2 - 65, performance.now() / 1000);

  // pedestals & pickups
  for (const ped of room.pedestals) {
    drawPedestal(ctx, ped);
    // devil deals wear their price in hearts under the pedestal
    if (ped.devilPrice && !ped.taken && ped.def) {
      // affordable deals glow, ones you can't pay for are greyed — the pedestal
      // itself now says whether the trade is possible, not just the tooltip
      const canPay = devilDealAfford(G.player, ped.devilPrice);
      const price = devilPriceFor(G.player, ped.devilPrice);
      const soul = G.player.maxHp - price * 2 < 2;
      const count = devilFreeDeal(G.player) ? 0 : soul ? devilSoulCost(G.player) / 2 : price;
      for (let i = 0; i < count; i++) {
        drawHeartShape(ctx, ped.x - (count - 1) * 10 + i * 20, ped.y + 36, 11,
          canPay ? (soul ? '#9db6e8' : '#c9231a') : '#4a3f38', canPay ? PAL.outline : '#2a221d');
      }
    }
  }
  for (const pk of room.pickups) drawPickup(ctx, pk);
  if (room.shopItems) for (const w of room.shopItems) drawShopWare(ctx, w, G.player.coins);
  for (const b of G.liveBombs) drawLiveBomb(ctx, b);

  // entities sorted by y for painter's order
  const drawList = [];
  for (const e of G.enemies) drawList.push({ y: e.y, fn: () => drawEnemyByType(e) });
  for (const f of G.familiars) drawList.push({ y: f.y, fn: () => drawFamiliar(ctx, f) });
  const p = G.player;
  drawList.push({
    y: p.y, fn: () => {
      // Let the initial contact pose read at full opacity before flickering.
      const blinkHurt = p.invuln > 0 && p.hurtFlash < 0.16 && Math.floor(p.invuln * 14) % 2 === 0 && G.state === 'play';
      // facing for the 8-direction wing pose: movement wins, else aim
      const fdx = p.moving ? p.vx : p.aimX, fdy = p.moving ? p.vy : p.aimY;
      ctx.save();
      if (blinkHurt) ctx.globalAlpha *= 0.48;
      drawDodo(ctx, p.x, p.y, {
        time: G.stats.time, charId: p.charId, motion: G.motionIndex, shot: p.shotPose,
        charge: p.laser ? clamp(p.laserCharge / laserChargeTime(p), 0, 1) : 0,
        walk: p.walk, gait: p.gait, moving: p.moving, aimX: p.aimX, aimY: p.aimY,
        hurt: p.hurtFlash / 0.35, hitX: p.hitX, hitY: p.hitY,
        headColor: p.appearance.headColor, eyeColor: p.appearance.eyeColor,
        hat: p.appearance.hat, big: p.appearance.big,
        aura: rageBerserk(p) ? 'rgba(201,35,26,0.42)' : p.appearance.aura,
        brow: p.appearance.brow,
        blink: p.blink > 0,
        wings: p.flight, wingGrow: p.wingGrow, flap: p.flap,
        dirX: fdx, dirY: fdy,
      });
      ctx.restore();
      // Holy Mantle bubble
      if (p.shieldUp) {
        ctx.save();
        ctx.strokeStyle = 'rgba(180,220,255,' + (0.45 + 0.2 * Math.sin(p.walk * 2)) + ')';
        ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.ellipse(p.x, p.y - 10, 30, 36, 0, 0, TAU); ctx.stroke();
        ctx.restore();
      }
      // Brimstone charge-up: a blood orb swells at the beak + progress ring
      if (p.laser && p.laserCharge > 0) {
        const k = clamp(p.laserCharge / laserChargeTime(p), 0, 1);
        const ox = p.x + p.aimX * 22, oy = p.y - 10 + p.aimY * 22;
        ctx.save();
        ctx.globalAlpha = 0.45 + 0.55 * k;
        ctx.fillStyle = '#c9231a';
        ctx.beginPath();
        ctx.arc(ox, oy, 3 + 8 * k + Math.sin(performance.now() / 35) * 1.5 * k, 0, TAU);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,140,120,' + (0.35 + 0.65 * k) + ')';
        ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.arc(ox, oy, 14, -Math.PI / 2, -Math.PI / 2 + TAU * k); ctx.stroke();
        ctx.restore();
      }
    }
  });
  drawList.sort((a, b) => a.y - b.y);
  for (const d of drawList) d.fn();

  // projectiles + particles on top
  for (const t of G.tears) drawTear(ctx, t);
  if (G.floorNum !== 1) for (const s of G.eshots) drawEnemyShot(ctx, s);
  for (const b of G.beams) drawBeam(ctx, b);
  for (const l of G.lasers) {
    if (l.warm > 0) drawLaserLane(ctx, l.x, l.y, l.angle, l.len, l.w, l.du);
    drawLaser(ctx, l);
  }
  for (const o of G.orbits) drawOrbital(ctx, o);
  for (const pa of G.particles) {
    // expanding ground shockwave (处决 ring)
    if (pa.kind === 'ring') {
      const k = 1 - pa.life / pa.maxLife;
      ctx.save();
      ctx.globalAlpha = clamp(pa.life / pa.maxLife, 0, 1);
      ctx.strokeStyle = pa.color;
      ctx.lineWidth = pa.lineW || 3;
      ctx.beginPath();
      ctx.ellipse(pa.x, pa.y, pa.r * (1 + k * (pa.grow || 2)), pa.r * (1 + k * (pa.grow || 2)) * 0.42, 0, 0, TAU);
      ctx.stroke();
      ctx.restore();
      continue;
    }
    // floating popup label (处决!)
    if (pa.kind === 'text') {
      ctx.save();
      ctx.globalAlpha = clamp(pa.life / pa.maxLife, 0, 1);
      ctx.font = 'bold ' + (pa.size || 14) + 'px ' + UI_SANS;
      ctx.textAlign = 'center';
      ctx.strokeStyle = 'rgba(30,12,6,0.9)';
      ctx.lineWidth = 3;
      ctx.strokeText(pa.text, pa.x, pa.y);
      ctx.fillStyle = pa.color;
      ctx.fillText(pa.text, pa.x, pa.y);
      ctx.restore();
      continue;
    }
    ctx.globalAlpha = clamp(pa.life / pa.maxLife, 0, 1);
    ctx.fillStyle = pa.color;
    ctx.beginPath(); ctx.arc(pa.x, pa.y, pa.r, 0, TAU); ctx.fill();
    ctx.globalAlpha = 1;
  }

  // Keep the contrasting ink outlines above hit debris on the paper stage.
  if (G.floorNum === 1) for (const s of G.eshots) drawEnemyShot(ctx,s);

  // item info cards float above everything else in the room: pedestals,
  // pickups and shop wares all show name + effect when the player is near
  const tips = [];
  const preview = roomPreview();
  if (!preview) for (const ped of room.pedestals) {
    if (ped.taken || !ped.def) continue;
    if (dist(ped.x, ped.y, p.x, p.y) < 150) {
      const tip = { name: ped.def.name, desc: ped.def.desc, x: ped.x, y: ped.y };
      if (ped.devilPrice) {
        tip.priceLabel = '代价　' + devilDealLabel(p, ped.devilPrice);
        tip.can = devilDealAfford(p, ped.devilPrice);
      }
      tips.push(tip);
    }
  }
  for (const pk of room.pickups) {
    if (pk.taken) continue;
    if (!preview && dist(pk.x, pk.y, p.x, p.y) < 118) {
      const t = { heart: ['红心', '回复一颗心!'], halfheart: ['半颗心', '回复半颗心!'],
        soulheart: ['魂心', '蓝色护心 先于红心消耗!'],
        coin: ['金币', '捡起来存进钱袋!'], chest: ['宝箱', '开启宝箱拿奖励!'],
        bomb: ['炸弹', (IS_TOUCH ? '点「炸弹」按钮放置' : '按 E 放置') + ' 能炸开裂缝的墙!'],
        battery: ['电池', '为主动道具充能一层!'],
        soulflame: ['魂火', '充能一层 集齐 3 团凝成半颗魂心!'] }[pk.kind];
      if (t) tips.push({ name: t[0], desc: t[1], x: pk.x, y: pk.y });
    }
  }
  if (room.kind === 'sacrifice' && dist(W / 2, H / 2, p.x, p.y) < 130) {
    tips.push(room.altarDone
      ? { name: '献祭尖刺', desc: '祭坛已经餍足 不再回应', x: W / 2, y: H / 2 }
      : { name: '献祭尖刺', desc: '以血换取馈赠　已献祭 ' + (room.sacrifices || 0) + '/3',
          x: W / 2, y: H / 2 });
  }
  for (const t of tips) drawItemTooltip(ctx, t, G.player.coins);

  // curse of darkness: the room falls into shadow around a small lantern
  // radius — devil rooms live in the same gloom by nature
  if (G.state === 'play' && (G.floorCurse === 'darkness' || room.kind === 'devil')) {
    const dark = ctx.createRadialGradient(p.x, p.y, 55, p.x, p.y, 320);
    dark.addColorStop(0, 'rgba(4,2,1,0)');
    dark.addColorStop(0.55, 'rgba(4,2,1,0.4)');
    dark.addColorStop(1, 'rgba(4,2,1,0.86)');
    ctx.fillStyle = dark;
    ctx.fillRect(0, 0, W, H);
  }

  // room-entry veil: walking through a door used to be an instant teleport with
  // nothing in between (G.fadeT was declared for this and never wired up)
  if (G.fadeT > 0) {
    ctx.fillStyle = 'rgba(4,3,2,' + (0.8 * clamp(G.fadeT / 0.14, 0, 1)).toFixed(3) + ')';
    ctx.fillRect(0, 0, W, H);
  }
  // screen-level damage readout, over the room but under the interface
  drawScreenDamage(ctx);
  ctx.restore();

  // Vignette + grain belong to the *scene*: they used to be composited last, on
  // top of everything, which put the strongest part of the vignette (0.26–0.39
  // alpha, measured at the heart row and the minimap) straight over the two
  // readouts the player checks most, plus a 10% noise overlay that made 11–13px
  // HUD text look furry. The interface now draws above them and stays crisp.
  applyPostFX(ctx);

  // 最后一发命中后可能直接进入抉择，旧首领血条不能压在确认提示下。
  if (G.state !== 'dumateOffer') {
    renderHUD();
    if (G.toast && !preview) renderToast();
  }
  if (G.state === 'play' && !G.paused) {
    if (preview) drawRoomPreview(preview);
    else if (G.floorIntro && room.kind === 'start') renderFloorIntro();
  }

  if (G.state === 'play' && G.mapOverlay && G.floorCurse !== 'lost') drawFullMap(ctx, G.floor, G.room);
  if (G.state === 'dead') renderDeath();
  if (G.state === 'win') renderWin();
  if (G.state === 'dumateOffer') renderDumateOffer();
  if (G.state === 'dumateExec') renderDumateExec();
  // the map overlay stands in for the pause panel: on touch it opens by pausing
  if (G.paused && !G.mapOverlay) (G.unlockPanel ? renderUnlockPanel() : renderPause());
  if (G.state === 'play' && !G.paused && !preview && G.unlockPopups.length) renderUnlockPopups();
  if (G.mail) renderMail();
}

// Two screen-level readouts the game was missing entirely. Getting hit used to
// be visible only on the character (a colour flash) and in the room (a shake) —
// nothing told the *player* at the edge of their vision that they had just been
// hurt, and nothing at all warned them while sitting on the last heart. Both are
// edge blooms, so they never hide the middle of the screen where the bullets are.
function drawScreenDamage(g) {
  if (G.state !== 'play' && G.state !== 'dead') return;
  const p = G.player;
  const hurt = clamp((G.hurtT || 0) / 0.45, 0, 1);
  const low = p && p.hp > 0 && p.hp <= 2 && G.state === 'play'
    ? 0.5 + 0.5 * Math.sin(performance.now() / 260) : 0;
  const k = Math.max(hurt * 0.85, low * 0.5);
  if (k <= 0.01) return;
  g.save();
  const grad = g.createRadialGradient(W / 2, H / 2, H * 0.3, W / 2, H / 2, H * 0.95);
  grad.addColorStop(0, 'rgba(176,18,10,0)');
  grad.addColorStop(1, 'rgba(176,18,10,' + (0.55 * k).toFixed(3) + ')');
  g.fillStyle = grad;
  g.fillRect(0, 0, W, H);
  g.restore();
}

// 半透明带表示玩家中心会被命中的范围，虚线仍标示光束中心。
function drawLaserLane(g, x, y, angle, len, width, du) {
  g.save();
  g.lineCap = 'round';
  g.lineWidth = 2 * laserHitRadius(G.player, width);
  g.strokeStyle = du ? 'rgba(104,130,255,0.22)' : 'rgba(169,64,221,0.22)';
  g.beginPath(); g.moveTo(x, y);
  g.lineTo(x + Math.cos(angle) * len, y + Math.sin(angle) * len);
  g.stroke();
  g.restore();
}

function drawEnemyByType(e) {
  if (e.freezeT > 0) {
    ctx.save();
    ctx.strokeStyle = '#bfeaff'; ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(e.x, e.y - (e.z || 0), e.r + 7, -Math.PI / 2, TAU * e.freezeT / 5 - Math.PI / 2);
    ctx.stroke();
    ctx.restore();
  }
  // frost ring first, so it sits under the body
  if ((e.slowT || 0) > 0 && e.spawnT <= 0) drawFrostRing(e);
  // materialize animation: rises out of the floor, fades in, with a
  // shrinking ring on the ground so the grace window reads clearly
  if (e.spawnT > 0) {
    const k = clamp(1 - e.spawnT / (e.spawnMax || 0.55), 0, 1);
    const groundY = e.y + e.r * 0.95;
    ctx.save();
    ctx.strokeStyle = 'rgba(240,230,210,' + (0.35 + 0.3 * Math.abs(Math.sin(e.anim * 18))) + ')';
    if (G.floorNum === 1) ctx.strokeStyle = '#2959629e';
    ctx.lineWidth = 3;
    const ringR = e.r * (2.4 - 1.5 * k);
    ctx.beginPath(); ctx.ellipse(e.x, groundY, ringR, ringR * 0.42, 0, 0, TAU); ctx.stroke();
    ctx.globalAlpha = 0.2 + 0.8 * k;
    ctx.beginPath(); ctx.rect(e.x - e.r * 3.2, groundY - 420, e.r * 6.4, 420);
    ctx.clip();
    ctx.translate(0, (1 - k) * e.r * 1.8);
    drawEnemyCore(e);
    ctx.restore();
    return;
  }
  drawEnemyCore(e);
}

// Each enemy's art is authored at a fixed reference radius; before drawing we
// scale the whole sprite by (e.r / ref) around its position. Tuning a
// collision radius therefore rescales face and body together — features can
// never drift out of sync with the hitbox.
const ENEMY_REF_R = {
  gaper: 16, fly: 9, spitter: 16, hopper: 13, sentry: 17,
  boomfly: 12, globin: 15, knight: 15, vis: 16,
};
function drawEnemyCore(e) {
  const ref = ENEMY_REF_R[e.type];
  // hitPop: a body that just took a hit swells ~7% for a tenth of a second. With
  // the 2-frame hit-stop on the same enemy this reads as an impact, which is the
  // confirmation that was missing when every tear ending looked identical.
  const pop = 1 + 0.07 * clamp((e.hitPop || 0) / 0.12, 0, 1);
  const k = e.isBoss ? 1 : (ref ? e.r / ref : 1) * pop;
  const scaled = Math.abs(k - 1) > 0.01;
  if (scaled) {
    ctx.save();
    ctx.translate(e.x, e.y);
    ctx.scale(k, k);
    ctx.translate(-e.x, -e.y);
  }
  switch (e.type) {
    case 'gaper': drawGaper(ctx, e); break;
    case 'fly': drawFly(ctx, e); break;
    case 'spitter': drawSpitter(ctx, e); break;
    case 'hopper': drawHopper(ctx, e); break;
    case 'sentry': drawSentry(ctx, e); break;
    case 'boomfly': drawBoomfly(ctx, e); break;
    case 'globin': drawGlobin(ctx, e); break;
    case 'knight': drawKnight(ctx, e); break;
    case 'vis': drawVis(ctx, e); break;
    case 'boss': drawBossByDef(ctx, e); break;
  }
  if (scaled) ctx.restore();
}

function roomPreview() {
  if (G.state !== 'play' || G.paused) return null;
  const r = G.room, p = G.player;
  const fork = r.trapdoorHard && r.cleared;
  const distance = o => dist(p.x, p.y, o.x, o.y);
  const showcase = r.kind === 'treasure' || r.kind === 'devil';
  const wares = (r.shopItems || []).filter(w => !w.taken && w.near);
  const goods = wares.length ? wares : r.pedestals.filter(o => !o.taken && o.def &&
    (showcase || ((fork || needsConfirmation(o)) && distance(o) < 150)));
  if (fork) {
    // 分岔房也有免费奖励。走近奖励先看效果，靠近出口再比较路线。
    const gate = Math.min(distance(r.trapdoor), distance(r.trapdoorHard));
    const action = roomAction();
    if (!action && r.pickups.some(o => !o.taken && distance(o) < Math.min(118, gate))) return null;
    if ((action && action.hard != null) || !goods.some(o => distance(o) < gate)) return {
      title: '靠近出口确认路线',
      cards: [
        { target: r.trapdoor, name: '左 · 安稳之路', desc: '常规地形与敌群', cost: '正常奖励' },
        { target: r.trapdoorHard, name: '右 · 危险之路', desc: '错位岩墙，敌人增援，首领更强', cost: '宝藏和首领奖励各两份' },
      ],
    };
  }
  if (!goods.length) return null;
  const both = goods.some(o => o.doubleTake);
  const one = goods.some(o => o.choiceGroup);
  const title = one ? '只能选一件' : both ? '两件都能拿' :
    (wares.length ? '商店' : r.kind === 'devil' ? '恶魔交易' : fork ? '首领奖励' : '宝藏');
  const cards = goods.slice(0, 2).map(o => {
    const def = o.def || o;
    let cost = (o.price != null || needsConfirmation(o)) ? '靠近后确认' : '免费 · 碰撞获取';
    if (o.devilPrice) cost = devilDealLabel(p, o.devilPrice);
    if (o.price) cost = o.price + ' 金币';
    if (def.active && p.active) cost = (o.price ? cost + ' · 舍弃 ' : '替换 ') + p.active.def.name;
    if (o.price > p.coins) cost += ' · 金币不足';
    else if (o.kind === 'heart' && p.hp >= p.maxHp) cost += ' · 已满血';
    else if (o.kind === 'battery' && (!p.active || p.active.charge >= p.active.def.cost)) cost += ' · 暂时用不上';
    else if (o.devilPrice && !devilDealAfford(p, o.devilPrice)) cost += ' · 生命不足';
    const desc = p.charId === 'lost' && def.desc.includes('生命上限+')
      ? def.desc.replace(/生命上限\+(\d+)/, (_, hearts) => '攻击 +' + lostHpToDmg(Number(hearts) * 2)).replace('并回满!', '')
      : def.desc;
    return { target: o, name: def.name, desc, cost };
  });
  return { title, cards, shop: !!wares.length };
}

function roomActionBox(action) {
  return { x: W / 2 - 146, y: action.shop ? 58 : 166, w: 292, h: 56 };
}

function insideBox(x, y, b) {
  return x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h;
}

function roomActionHit(x, y) {
  const action = roomAction();
  return action && insideBox(x, y, roomActionBox(action));
}

function drawRoomPreview(view) {
  const action = roomAction();
  // 从北门进入时把说明放到道具下方，窄屏留出左摇杆和右侧道具键。
  const shopBelow = view.shop && (action || G.player.y < 248);
  const below = !view.shop && !action && G.player.y < 200;
  const compact = (below || shopBelow) && IS_TOUCH;
  const y = shopBelow ? 262 : below ? (G.room.trapdoorHard ? 411 : 340) : 50;
  const space = compact && G.previewSpace;
  const limit = space ? Math.max(180, space.right - space.left) : W;
  const width = Math.min(limit, view.cards.length === 2 ? (compact ? 470 : 628) : 390);
  const x = space ? clamp((W - width) / 2, space.left, space.right - width) : (W - width) / 2;
  ctx.save();
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(22,14,9,0.94)';
  ctx.fillRect(x, y, width, 108);
  ctx.strokeStyle = '#b19158'; ctx.lineWidth = 2;
  ctx.strokeRect(x, y, width, 108);
  ctx.font = 'bold 15px ' + UI_SANS; ctx.fillStyle = '#f5ce7f';
  ctx.fillText(view.title, x + width / 2, y + 16, width - 14);
  const cw = width / view.cards.length;
  view.cards.forEach((card, i) => {
    const cx = x + (i + 0.5) * cw;
    if (i) { ctx.fillStyle = '#71522f'; ctx.fillRect(x + cw, y + 32, 2, 65); }
    const hot = action && action.target === card.target;
    if (hot) { ctx.fillStyle = 'rgba(219,171,77,0.16)'; ctx.fillRect(cx - cw / 2 + 4, y + 30, cw - 8, 74); }
    ctx.fillStyle = hot ? '#ffdb78' : '#fff2cf';
    ctx.font = 'bold 16px ' + UI_SERIF;
    const side = view.cards.length === 2 && card.target.def ? (i ? '右 · ' : '左 · ') : '';
    ctx.fillText(side + card.name, cx, y + 43, cw - 14);
    ctx.font = '14px ' + UI_SANS; ctx.fillStyle = '#f0ddba';
    ctx.fillText(card.desc, cx, y + 68, cw - 14);
    ctx.fillStyle = /不足|已满|用不上/.test(card.cost) ? '#ff9e87' : '#badd9c';
    ctx.fillText(card.cost, cx, y + 92, cw - 14);
  });
  if (action) {
    const b = roomActionBox(action);
    ctx.fillStyle = G.hover.kind === 'action' ? '#fff3be' : '#f3d48f';
    ctx.strokeStyle = '#402d1c'; ctx.lineWidth = 3;
    ctx.fillRect(b.x, b.y, b.w, b.h); ctx.strokeRect(b.x, b.y, b.w, b.h);
    ctx.fillStyle = '#312315'; ctx.font = 'bold 17px ' + UI_SANS;
    ctx.fillText((IS_TOUCH ? '确认 · ' : 'Enter · ') + action.label, W / 2, b.y + b.h / 2, b.w - 16);
  }
  ctx.restore();
}

function renderHUD() {
  const p = G.player;
  // on touch the left column slides below the corner buttons (see syncHudTop)
  ctx.save();
  ctx.translate(0, G.hudTop);
  if (G.floorNum === 1) Tidebook.hud(ctx,p);
  if (G.floorCurse === 'unknown') {
    // curse of the unknown: the heart row collapses into a single '?'
    drawHeartShape(ctx, 34, 30, 15, '#3a2c22', PAL.outline);
    ctx.save();
    ctx.fillStyle = '#efe6d2';
    ctx.font = 'bold 18px ' + UI_SANS;
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText('?', 54, 31);
    ctx.restore();
  } else if (G.hudTop > 0 && p.maxHp + p.soulHp > 8 && roomPreview()) {
    drawHeartShape(ctx, 28, 30, 12, '#c9231a', PAL.outline);
    ctx.font = 'bold 14px ' + UI_SANS; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillStyle = '#fff0dc'; ctx.fillText(p.hp / 2 + '/' + p.maxHp / 2, 46, 31, 55);
    if (p.soulHp) {
      drawHeartShape(ctx, 115, 30, 11, '#9db6e8', PAL.outline);
      ctx.fillText(String(p.soulHp / 2), 130, 31, 29);
    }
  } else {
    drawHUDHearts(ctx, p.hp, p.maxHp, p.soulHp);
  }
  ctx.restore();
  // curse of the lost: no minimap at all (the Tab overlay is gated below too)
  if (G.floorCurse !== 'lost') drawMinimap(ctx, G.floor, G.room);
  // coins
  ctx.save();
  ctx.translate(0, G.hudTop);
  ctx.fillStyle = '#e7b93c';
  ctx.strokeStyle = PAL.outline;
  ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.arc(34, 60, 8, 0, TAU); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#efe6d2';
  ctx.font = 'bold 16px ' + UI_SANS;
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText('× ' + p.coins, 48, 61);
  // bombs
  ctx.fillStyle = '#232019';
  ctx.strokeStyle = G.floorNum === 1 ? '#e4c59c' : PAL.outline;
  ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.arc(34, 86, 8, 0, TAU); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = '#c9a437';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(37, 79); ctx.quadraticCurveTo(41, 74, 38, 72); ctx.stroke();
  ctx.fillStyle = '#efe6d2';
  ctx.font = 'bold 16px ' + UI_SANS;
  ctx.fillText('× ' + p.bombs, 48, 87);
  // 生气 dodo: the rage meter sits beside the consumables
  if (p.charId === 'rage') {
    const rx = 104, ry = 80, rw = roomPreview() ? 45 : 84, rh = 9;
    const k = p.rageMeter || 0;
    ctx.fillStyle = 'rgba(10,8,6,0.55)';
    ctx.fillRect(rx - 2, ry - 2, rw + 4, rh + 4);
    ctx.fillStyle = rageBerserk(p) ? '#e8452f' : '#a3271b';
    ctx.fillRect(rx, ry, rw * k, rh);
    ctx.strokeStyle = PAL.outline;
    ctx.lineWidth = 2;
    ctx.strokeRect(rx, ry, rw, rh);
    ctx.fillStyle = rageBerserk(p) ? '#e8452f' : 'rgba(240,230,210,0.7)';
    ctx.font = 'bold 11px ' + UI_SANS;
    ctx.fillText(rageBerserk(p) ? '暴走!' : '怒气', rx, ry - 17);
  }
  // 暗黑 dodo: reaped soul flames toward the next half soul heart
  if (p.charId === 'dark') {
    ctx.fillStyle = '#8fb8dd';
    ctx.font = 'bold 12px ' + UI_SANS;
    ctx.fillText('魂火 ' + ((p.soulSparks || 0) % 3) + ' / 3', 97, 88, 62);
  }
  // active item slot: icon in a frame, charge pips underneath
  if (p.active) {
    const ax = 34, ay = 130;
    const def = p.active.def;
    const full = p.active.charge >= def.cost;
    ctx.fillStyle = 'rgba(10,8,6,0.55)';
    ctx.strokeStyle = full ? '#f4d03f' : '#5d4c33';
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.rect(ax - 22, ay - 22, 44, 44); ctx.fill(); ctx.stroke();
    ctx.save();
    ctx.translate(ax, ay);
    ctx.scale(0.95, 0.95);
    drawItemIcon(ctx, 0, 0, def);
    ctx.restore();
    // pips: one bar per charge level this item needs
    const pw = Math.min(12, (44 - (def.cost - 1) * 3) / def.cost);
    const totalW = def.cost * pw + (def.cost - 1) * 3;
    for (let i = 0; i < def.cost; i++) {
      const bx = ax - totalW / 2 + i * (pw + 3);
      ctx.fillStyle = i < p.active.charge ? '#f4d03f' : '#3a3128';
      ctx.strokeStyle = PAL.outline;
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.rect(bx, ay + 27, pw, 7); ctx.fill(); ctx.stroke();
    }
    if (full) {
      ctx.fillStyle = 'rgba(244,208,63,' + (0.55 + 0.35 * Math.sin(performance.now() / 250)) + ')';
      ctx.font = 'bold 12px ' + UI_SANS;
      ctx.textAlign = 'center';
      ctx.fillText(IS_TOUCH ? '道具' : '空格', ax, ay + 47);
      ctx.textAlign = 'left';
    }
  }
  ctx.restore();

  // floor name (screen-fixed, so outside the HUD column shift)
  ctx.save();
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = 'bold 13px ' + UI_SERIF;
  ctx.fillStyle = 'rgba(240,230,210,0.5)';
  if (G.floorNum === 1) {
    if (!G.enemies.some(e => e.isBoss)) {
      ctx.fillStyle = '#332634'; ctx.font = 'italic bold 14px ' + UI_SERIF;
      ctx.fillText('—  01  —', 343, 24);
    }
  } else ctx.fillText(FLOOR_NAMES[G.floorNum - 1] || 'BASEMENT', W / 2, H - 18);
  if (G.dev) {
    ctx.textAlign = 'right';
    ctx.fillStyle = '#7fbf4a';
    ctx.fillText('DEV　' + (devIdx + 1) + '/' + ITEM_DEFS.length + '　[ / ]', W - 18, H - 18);
  }
  ctx.restore();

  // boss hp bar
  const boss = G.enemies.find(e => e.isBoss);
  if (boss && G.floorNum === 1) Tidebook.bossMeter(ctx,boss);
  else if (boss) {
    ctx.save();
    const bw = 300, bx = W / 2 - bw / 2, by = H - 44;
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(bx - 4, by - 4, bw + 8, 18);
    ctx.fillStyle = '#5c0f09';
    ctx.fillRect(bx, by, bw, 10);
    // Damage lag: a white ghost bar trails the red fill by a fraction of a second
    // so a big hit reads as a chunk of health coming off, not as the bar quietly
    // being shorter than last frame. hpLag is advanced in updateEnemies (dt-aware).
    const ratio = clamp(boss.hp / boss.maxHpRef, 0, 1);
    const lag = boss.hpLag === undefined ? ratio : boss.hpLag;
    if (lag > ratio) {
      ctx.fillStyle = 'rgba(240,230,210,0.55)';
      ctx.fillRect(bx + bw * ratio, by, bw * (lag - ratio), 10);
    }
    ctx.fillStyle = boss.rage ? '#e8452f' : '#c9231a';
    ctx.fillRect(bx, by, bw * ratio, 10);
    ctx.strokeStyle = PAL.outline; ctx.lineWidth = 2;
    ctx.strokeRect(bx, by, bw, 10);
    ctx.textAlign = 'center';
    ctx.font = 'bold 15px ' + UI_SERIF;
    ctx.fillStyle = '#efe6d2';
    ctx.strokeStyle = 'rgba(12,8,6,0.85)';
    ctx.lineWidth = 4;
    const label = boss.name + (boss.rage ? '　【狂暴】' : '');
    ctx.strokeText(label, W / 2, by - 12);
    ctx.fillText(label, W / 2, by - 12);
    ctx.restore();
  }

}

function renderToast() {
    const ta = toastAlpha();
    const rise = (1 - ta) * 10;
    ctx.save();
    ctx.globalAlpha = ta;
    ctx.textAlign = 'center';
    ctx.font = 'bold 26px ' + UI_SERIF;
    ctx.fillStyle = '#f3ecd8';
    ctx.strokeStyle = PAL.outline;
    ctx.lineWidth = 5;
    ctx.strokeText(G.toast.title, W / 2, 96 + rise);
    ctx.fillText(G.toast.title, W / 2, 96 + rise);
    ctx.font = 'italic 17px ' + UI_SERIF;
    ctx.strokeStyle = 'rgba(23,17,12,0.9)';
    ctx.lineWidth = 4;
    ctx.strokeText(G.toast.desc, W / 2, 122 + rise, W - 64);
    ctx.fillStyle = '#d8ccb0';
    ctx.fillText(G.toast.desc, W / 2, 122 + rise, W - 64);
    ctx.restore();
}

// Toasts store only a countdown, so the fade-in is measured here from the moment
// this particular toast object first appeared. Identity comparison is enough:
// every toast is a fresh object literal.
let _toastRef = null, _toastAge = 0;
function toastAlpha() {
  if (G.toast !== _toastRef) { _toastRef = G.toast; _toastAge = 0; }
  _toastAge += 1 / 60;
  return clamp(Math.min(_toastAge / 0.16, G.toast.t / 0.4), 0, 1);
}

// floor entry banner: big location name over a dark band, fades in and out
function renderFloorIntro() {
  const fi = G.floorIntro;
  const a = clamp(Math.min((fi.max - fi.t) / 0.35, fi.t / 0.6), 0, 1);
  ctx.save();
  ctx.globalAlpha = a;
  if (fi.num === 1 && !fi.hard && !fi.curse) {
    Tidebook.intro(ctx, a);
    ctx.restore();
    return;
  }
  const bandY = H / 2 - 125, bandH = 226;
  const grad = ctx.createLinearGradient(0, bandY, 0, bandY + bandH);
  grad.addColorStop(0, 'rgba(8,5,3,0)');
  grad.addColorStop(0.25, 'rgba(8,5,3,0.78)');
  grad.addColorStop(0.75, 'rgba(8,5,3,0.78)');
  grad.addColorStop(1, 'rgba(8,5,3,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, bandY, W, bandH);

  ctx.textAlign = 'center';
  ctx.font = 'bold 40px ' + UI_SERIF;
  ctx.lineWidth = 8;
  ctx.strokeStyle = '#0f0a07';
  ctx.strokeText(fi.name, W / 2, H / 2 - 46);
  ctx.fillStyle = '#e8dcc0';
  ctx.fillText(fi.name, W / 2, H / 2 - 46);

  const pen = HANDWRITING[(fi.num - 1) % 5];
  ctx.font = pen[2] + '20px ' + UI_SERIF;
  ctx.fillStyle = pen[1];
  ctx.fillText(FLOOR_LETTERS[fi.num - 1], W / 2, H / 2 - 6, 620);
  ctx.font = 'bold 16px ' + UI_SERIF;
  ctx.fillStyle = 'rgba(216,204,176,0.9)';
  ctx.fillText('第 ' + fi.num + ' 层　/　共 ' + FLOOR_COUNT + ' 层', W / 2, H / 2 + 28);
  if (fi.hard) {
    ctx.font = 'bold 17px ' + UI_SERIF;
    ctx.fillStyle = '#e8452f';
    ctx.fillText('危险之路　·　敌人更强　宝物翻倍', W / 2, H / 2 + 54);
  }
  if (fi.curse) {
    const c = FLOOR_CURSES[fi.curse];
    ctx.font = 'bold 17px ' + UI_SERIF;
    ctx.fillStyle = '#a06be0';
    ctx.fillText(c.name + '　·　' + c.desc, W / 2, H / 2 + (fi.hard ? 78 : 54));
  }
  ctx.restore();
}
