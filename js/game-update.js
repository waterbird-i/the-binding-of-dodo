'use strict';
// Drive the feet from actual travel after wall/rock resolution. The body can
// ease into its new pose without changing motion, aim or shot inheritance.
function updateDodoWalk(p, dx, dy, dt) {
  if (dt <= 0) return;
  const gait = p.gait;
  const distance = Math.hypot(dx, dy);
  const speed = distance / dt;
  p.moving = speed > 3;
  if (p.moving) {
    // Longer strides at speed keep the cadence readable with speed upgrades.
    gait.length = 40 + 0.26 * speed;
    p.walk = (p.walk + TAU * distance / gait.length) % TAU;
    const turn = gait.weight === 0 ? 1 : 1 - Math.exp(-30 * dt);
    gait.x = lerp(gait.x, dx / distance, turn);
    gait.y = lerp(gait.y, dy / distance, turn);
  }
  const target = p.moving ? Math.min(1, speed / 95) : 0;
  gait.weight = lerp(gait.weight, target, 1 - Math.exp(-24 * dt));
  if (!target && gait.weight < 0.005) gait.weight = 0;
}

// ---------------- update ----------------
function updatePlay(dt) {
  const p = G.player;
  G.stats.time = (performance.now() - G.stats.startTime) / 1000;
  // World hit-stop: for a few frames after a kill (longer for a boss) the *world*
  // holds still — enemies, bullets, beams, particles. Everything the player does
  // still resolves (movement, firing, pickups, room logic): freezing the entire
  // update made a single frame do nothing at all, which is also the contract the
  // headless suites drive the game with.
  if (G.freeze > 0) G.freeze = Math.max(0, G.freeze - dt);
  const wdt = G.freeze > 0 ? 0 : dt;

  // --- movement input ---
  let ix = 0, iy = 0;
  if (keys.KeyW) iy -= 1;
  if (keys.KeyS) iy += 1;
  if (keys.KeyA) ix -= 1;
  if (keys.KeyD) ix += 1;
  ix += touch.moveX; iy += touch.moveY;
  const il = Math.hypot(ix, iy);
  if (il > 1) { ix /= il; iy /= il; }
  const startX = p.x, startY = p.y;
  const ms = p.moveSpeed + rageSpeedAdd(p);
  movePlayer(p, G.room, ix * ms, iy * ms, dt);
  updateDodoWalk(p, p.x - startX, p.y - startY, dt);
  if (p.flight) p.flap += dt * (p.moving ? 13 : 8);
  const cooldown = Math.max(0, p.fireCd);
  p.fireCd = Math.max(0, cooldown - dt);
  p.invuln = Math.max(0, p.invuln - dt);
  p.hurtFlash = Math.max(0, p.hurtFlash - dt);
  p.blink = Math.max(0, p.blink - dt);
  if (p.shotPose) {
    p.shotPose.t += dt / p.shotPose.duration;
    if (p.shotPose.t >= 1) p.shotPose = null;
  }
  p.wingGrow = Math.max(0, p.wingGrow - dt * 1.4);
  updateRage(p, dt);

  // --- fire input ---
  if (p.laser || (bufferedShot && cooldown > bufferedShot.remaining + 1e-9)) clearBufferedShot();
  let fd = null;
  if (fireStack.length) fd = FIRE_DIRS[fireStack[fireStack.length - 1]];
  if (touch.fire) fd = touch.fire;
  if (bufferedShot) fd = bufferedShot.dir;
  if (fd) { p.aimX = fd[0]; p.aimY = fd[1]; }
  else if (il > 0.1) { p.aimX = ix / (il || 1); p.aimY = iy / (il || 1); }
  // Brimstone: holding the fire key charges the laser; it releases on its own
  // the moment the charge completes. Letting go early bleeds the charge away.
  if (p.laser) {
    if (fd && cooldown < dt) {
      // Only the part after cooldown charges the beam. Carry any overshoot
      // into the next cooldown so held fire never loses a frame per cycle.
      const need = laserChargeTime(p);
      p.laserCharge += dt - cooldown;
      if (p.laserCharge + 1e-9 >= need) {
        const remainder = Math.max(0, p.laserCharge - need);
        p.laserCharge = 0;
        fireBrimstone(G, fd[0], fd[1]);
        p.fireCd = Math.max(0, p.fireCd - remainder);
      }
    } else if (p.laserCharge > 0) {
      p.laserCharge = Math.max(0, p.laserCharge - dt * 4);
    }
  } else if (fd && (cooldown < dt - 1e-9 || (bufferedShot && cooldown <= dt + 1e-9))) {
    // Fire once within [now, now+dt). Carry the unused part of the frame
    // into the next interval, but never accumulate credit while idle.
    // Even at maximum rage the shortest interval (40 ms) exceeds a frame.
    spawnPlayerTears(G, fd[0], fd[1]);
    p.fireCd = Math.max(0, p.fireCd - (dt - cooldown));
    clearBufferedShot();
  } else if (bufferedShot) {
    bufferedShot.remaining -= dt;
    if (bufferedShot.remaining < -1e-9) clearBufferedShot();
  }

  if (G.state !== 'play') return;
  updateTears(G, wdt);
  if (G.state !== 'play') return;
  updateEnemies(G, wdt, dt);
  if (G.state !== 'play') return;
  updateEnemyShots(G, wdt);
  if (G.state !== 'play') return;
  updateBeams(G, wdt);
  updateLasers(G, wdt);
  if (G.state !== 'play') return;
  updateOrbitals(G, wdt);
  updateFamiliars(G, wdt);
  updateParticles(G, wdt);
  updateBombs(wdt);
  if (G.state !== 'play') return;

  // --- pickups ---
  for (const pk of G.room.pickups) {
    pk.anim += dt;
    if (pk.taken) continue;
    // magnet items drag nearby coins/hearts in
    if (p.pickupMagnet > 0) {
      const d = dist(pk.x, pk.y, p.x, p.y);
      if (d < p.pickupMagnet && d > 1) {
        pk.x += (p.x - pk.x) / d * 150 * dt;
        pk.y += (p.y - pk.y) / d * 150 * dt;
      }
    }
    if (dist(pk.x, pk.y, p.x, p.y) < 22 + p.r) {
      if (pk.kind === 'heart') {
        if (p.hp < p.maxHp) { p.hp = Math.min(p.maxHp, p.hp + 2); pk.taken = true; SFX.heart(); }
        else if (p.soulOverflow && p.soulHp < 12) { p.soulHp = Math.min(12, p.soulHp + 2); pk.taken = true; SFX.heart(); }
      } else if (pk.kind === 'halfheart') {
        if (p.hp < p.maxHp) { p.hp = Math.min(p.maxHp, p.hp + 1); pk.taken = true; SFX.heart(); }
        else if (p.soulOverflow && p.soulHp < 12) { p.soulHp = Math.min(12, p.soulHp + 1); pk.taken = true; SFX.heart(); }
      } else if (pk.kind === 'soulheart') {
        // soul hearts stack past the red row and burn away first
        if (p.soulHp < 12) { p.soulHp = Math.min(12, p.soulHp + 2); pk.taken = true; SFX.heart(); }
      } else if (pk.kind === 'coin') {
        p.coins++; pk.taken = true; SFX.coin();
        if (p.coins >= 25) metaEvent('coins_25');
      } else if (pk.kind === 'bomb') {
        p.bombs++; pk.taken = true; SFX.thud();
      } else if (pk.kind === 'soulflame') {
        pk.taken = true;
        absorbSoulflame(p);
      } else if (pk.kind === 'battery') {
        // only consumed when it actually charges something
        if (p.active && p.active.charge < p.active.def.cost) {
          addActiveCharge(p, 1);
          pk.taken = true;
          SFX.coin();
        }
      } else if (pk.kind === 'chest') {
        pk.taken = true;
        SFX.chest();
        if (chance(0.6)) spawnItemPedestal(G.room, pk.x, pk.y - 10);
        else {
          G.room.pickups.push(makePickup('coin', pk.x - 24, pk.y));
          G.room.pickups.push(makePickup(chance(0.5) ? 'heart' : 'coin', pk.x + 24, pk.y));
        }
        resolvePedestals(G.room, p);
      }
    }
  }
  const collected = G.room.pickups.some(pk => pk.taken);
  G.room.pickups = G.room.pickups.filter(pk => !pk.taken);
  if (collected || G.checkpointPending) saveCheckpoint();

  // --- item pedestals ---
  for (const ped of G.room.pedestals) {
    ped.anim += dt;
    ped.swapT = Math.max(0, (ped.swapT || 0) - dt);
    ped.denyT = Math.max(0, (ped.denyT || 0) - dt);
    if (ped.taken || !ped.def || ped.swapT > 0) continue;
    if (!needsConfirmation(ped) && dist(ped.x, ped.y, p.x, p.y) < 26 + p.r) takePedestal(ped);
  }
  for (const w of G.room.shopItems || []) {
    w.anim += dt;
    w.denyT = Math.max(0, w.denyT - dt);
    w.near = !w.taken && dist(w.x, w.y, p.x, p.y) < 132;
  }

  // --- sacrifice room: bleed on the spike bed, the altar pays out ---
  // Flight does NOT clear the spikes here (unlike curse doors): the altar
  // demands real contact. A room-side cooldown paces the offerings (and keeps
  // dev-mode immunity from farming the altar every frame).
  if (G.room.kind === 'sacrifice') {
    G.room.altarCd = Math.max(0, (G.room.altarCd || 0) - dt);
    if (!G.room.altarDone && G.room.altarCd <= 0 && p.invuln <= 0 &&
        dist(p.x, p.y, W / 2, H / 2) < 46) {
      G.room.altarCd = 1.2;
      hurtPlayer(G, 2, W / 2, H / 2 + 40, '献祭尖刺');
      if (G.state !== 'play') return;
      G.room.sacrifices = (G.room.sacrifices || 0) + 1;
      sacrificeReward(G.room, G.room.sacrifices);
      saveCheckpoint();
    }
  }

  // --- room cleared? ---
  if (!G.room.cleared && G.room.enemiesSpawned && G.enemies.length === 0) {
    if (G.room.challengeWaves > 0) {
      // next challenge wave rolls in instead of opening the doors
      G.room.challengeWaves--;
      spawnChallengeWave(G.room);
      G.toast = { title: '下一波!', desc: '守住!', t: 1.4 };
      SFX.door();
    } else {
      onRoomCleared(G.room);
    }
  }

  // 脚下刚生成的出口，须先走出去再回来。分岔只接受明确确认。
  if (G.room.cleared && G.room.trapdoor && !G.room.trapdoorHard) {
    const hatch = G.room.trapdoor;
    if (dist(hatch.x, hatch.y, p.x, p.y) >= 26) hatch.blocked = false;
    else if (!hatch.blocked) { nextFloor(false); return; }
  }

  // --- door transitions (multi-room floors) ---
  if (G.room.cleared) {
    for (const side in G.room.doors) {
      if (G.room.hiddenSides && G.room.hiddenSides[side]) continue;  // unbombed secret wall
      const dp = DOOR_POS[side];
      if (dist(p.x, p.y, dp.x, dp.y) < 30) {
        const next = G.room.doors[side];
        const opposite = { N: 'S', S: 'N', W: 'E', E: 'W' }[side];
        // curse room doors are lined with spikes — half a heart to cross,
        // in and out. Defence works exactly as intuition says: flight sails
        // over them, the holy shield eats the hit, damage reduction and
        // invulnerability apply normally. Only teleporting away (回家的路)
        // leaves without paying.
        const spiked = (G.room.kind === 'curse' || next.kind === 'curse') && !p.flight;
        enterRoom(next, opposite);
        if (spiked) hurtPlayer(G, 1, DOOR_POS[opposite].x, DOOR_POS[opposite].y, '诅咒门尖刺');
        if (next.cleared) saveCheckpoint();
        return;
      }
    }
  }

  if (G.toast) { G.toast.t -= dt; if (G.toast.t <= 0) G.toast = null; }
  if (G.floorIntro) { G.floorIntro.t -= dt; if (G.floorIntro.t <= 0) G.floorIntro = null; }
  G.shake = Math.max(0, G.shake - dt * 40);
  // room-entry fade (set by enterRoom): a short black lift on the new room
  G.fadeT = Math.max(0, (G.fadeT || 0) - dt);
}

// 确认时重算当前位置和价格，离开目标或打开面板后不保留待执行的交易。
function needsConfirmation(ped) {
  return ped.choiceGroup || ped.doubleTake || ped.devilPrice || (ped.def.active && G.player.active);
}

function roomAction() {
  if (G.state !== 'play' || G.paused) return null;
  const room = G.room, p = G.player;
  const near = o => dist(o.x, o.y, p.x, p.y) < 26 + p.r;
  if (room.trapdoorHard && room.cleared) {
    if (near(room.trapdoorHard)) return { target: room.trapdoorHard, label: '走危险之路', hard: true };
    if (near(room.trapdoor)) return { target: room.trapdoor, label: '走安稳之路', hard: false };
  }
  for (const ped of room.pedestals) {
    if (!ped.def || ped.taken || ped.swapT > 0 || !near(ped) || !needsConfirmation(ped)) continue;
    const verb = ped.devilPrice ? '交易' : (ped.def.active && p.active ? '替换为' : '拿取');
    return { target: ped, label: verb + ' ' + ped.def.name };
  }
  for (const w of room.shopItems || []) {
    if (!w.taken && near(w)) return { target: w, shop: true, label: '购买 ' + (w.def || w).name };
  }
  return null;
}

function confirmRoomAction() {
  const action = roomAction();
  if (!action) return;
  if (action.hard != null) nextFloor(action.hard);
  else if (action.shop) buyWare(action.target);
  else takePedestal(action.target);
}

function takePedestal(ped) {
  const p = G.player;
  // devil deal: pay in hearts before anything is granted
  if (ped.devilPrice) {
    if (!devilDealAfford(p, ped.devilPrice)) {
      if (ped.denyT <= 0) {
        ped.denyT = 1.2;
        SFX.deny();
        G.toast = { title: '生命不足', desc: '恶魔对你的躯壳不感兴趣', t: 1.4 };
      }
      return;
    }
    devilDealPay(p, ped.devilPrice);
    clampPlayerStats(p);
    spawnBlood(G, p.x, p.y, 10);
    SFX.hurt();
  }
  if (ped.def.active) {
    // spacebar item: swap with whatever is currently held
    const charge = p.active && p.active.charge;
    const old = equipActive(p, ped.def);
    if (ped.savedCharge != null) p.active.charge = ped.savedCharge;
    else noteItemTaken();
    G.toast = { title: ped.def.name, desc: ped.def.desc + (IS_TOUCH ? '　点道具使用' : '　空格使用'), t: 2.6 };
    SFX.item();
    if (old && !ped.devilPrice) { ped.def = old; ped.savedCharge = charge; ped.swapT = 1.2; }
    else ped.taken = true;
  } else {
    ped.taken = true;
    const hadFlight = p.flight;
    const hpBonus = applyItemToPlayer(p, ped.def);
    clampPlayerStats(p);
    p.itemsTaken.push(ped.def.id);
    noteItemTaken();
    G.toast = { title: ped.def.name, desc: ped.def.desc + (hpBonus ? '（上限折攻击 +' + hpBonus + '）' : ''), t: 2.6 };
    SFX.item();
    // flight pickup flourish: feathers burst out as the wings sprout
    if (!hadFlight && p.flight) spawnFeathers(G, p.x, p.y);
    // 3 items of one set trigger a transformation (js/items.js)
    checkTransformations(G, p);
  }
  // choice pair: taking one crumbles its twin to dust
  if (ped.choiceGroup) {
    for (const o of G.room.pedestals) {
      if (o !== ped && !o.taken && o.choiceGroup === ped.choiceGroup) {
        o.taken = true;
        spawnSplash(G, o.x, o.y - 20, '#8b8375');
      }
    }
  }
  // challenge room: grabbing the prize slams the doors and starts the waves
  if (G.room.kind === 'challenge' && !G.room.challengeStarted) {
    G.room.challengeStarted = true;
    G.room.cleared = false;
    G.room.enemiesSpawned = true;
    G.room.challengeWaves = 1;   // one more wave after this first one
    spawnChallengeWave(G.room);
    G.toast = { title: '挑战开始!', desc: '击退所有来袭的敌人!', t: 2.2 };
    G.shake = Math.max(G.shake, 6);
    SFX.door();
  }
  saveCheckpoint();
}

function buyWare(w) {
  const p = G.player;
  if (p.coins < w.price) {
    if (w.denyT <= 0) {
      w.denyT = 1.2;
      SFX.deny();
      G.toast = { title: '金币不足', desc: '还差 ' + (w.price - p.coins) + ' 金币', t: 1.2 };
    }
    return;
  }
  if (w.kind === 'heart') {
    if (p.hp >= p.maxHp) return;      // don't waste coins at full health
    p.coins -= w.price;
    p.hp = Math.min(p.maxHp, p.hp + 2);
    w.taken = true;
    SFX.coin(); SFX.heart();
  } else if (w.kind === 'bomb') {
    p.coins -= w.price;
    p.bombs += 2;
    w.taken = true;
    SFX.coin(); SFX.thud();
  } else if (w.kind === 'battery') {
    // useless without a chargeable spacebar item — don't take the money
    if (!p.active || p.active.charge >= p.active.def.cost) {
      if (w.denyT <= 0) {
        w.denyT = 1.2;
        SFX.deny();
        G.toast = { title: '暂时用不上', desc: p.active ? '主动道具已充满' : '还没有主动道具', t: 1.2 };
      }
      return;
    }
    p.coins -= w.price;
    addActiveCharge(p, 1);
    w.taken = true;
    SFX.coin();
  } else if (w.kind === 'active') {
    p.coins -= w.price;
    w.taken = true;
    equipActive(p, w.def);   // shop swaps discard the old item
    noteItemTaken();
    G.toast = { title: w.def.name, desc: w.def.desc + (IS_TOUCH ? '　点道具使用' : '　空格使用'), t: 2.6 };
    SFX.coin(); SFX.item();
  } else {
    p.coins -= w.price;
    w.taken = true;
    const hadFlight = p.flight;
    const hpBonus = applyItemToPlayer(p, w.def);
    clampPlayerStats(p);
    p.itemsTaken.push(w.def.id);
    noteItemTaken();
    G.toast = { title: w.def.name, desc: w.def.desc + (hpBonus ? '（上限折攻击 +' + hpBonus + '）' : ''), t: 2.6 };
    SFX.coin(); SFX.item();
    if (!hadFlight && p.flight) spawnFeathers(G, p.x, p.y);
    checkTransformations(G, p);
  }
  if (w.taken) saveCheckpoint(true);
}
