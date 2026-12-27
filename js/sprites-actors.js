'use strict';
// Presentation only. All three poses use the same stride clock, contacts,
// shot events and hit direction. Movement and hitboxes never read this table.
const DODO_STYLES = [
  { name: 'A · 轻踏', lift: 1,    bounce: 1,    sway: 1,    lean: 0.07, kick: 3.8, squash: 0.09, hit: 4.8 },
  { name: 'B · 弹跳', lift: 1.15, bounce: 1.45, sway: 1.55, lean: 0.03, kick: 4.8, squash: 0.17, hit: 5.5 },
  { name: 'C · 疾步', lift: 0.72, bounce: 0.54, sway: 0.55, lean: 0.16, kick: 5.6, squash: 0.06, hit: 6.2 },
];

function dodoReaction(o, style) {
  const spring = o.motion === 1, quick = o.motion === 2;
  const hurt = o.hurt || 0; // remaining fraction
  const hitT = 1 - hurt;
  const hx = o.hitX || 0, hy = o.hitY || 0;
  const hit = hurt * hurt * Math.cos(hitT * (quick ? 9 : 7));
  const flinch = clamp((hurt - 0.42) * 2.3, 0, 1);
  // Recoil starts on the release frame, crosses neutral and settles. A
  // real hit takes priority, including when the fire key is held down.
  const shot = o.shot;
  const t = shot ? shot.t : 1;
  const power = (shot?.laser ? 1.3 : 1) * (1 - flinch);
  const press = (1 - t) * (1 - t) * power;
  const kick = press * Math.cos(t * (spring ? 7.4 : quick ? 10 : 6.3));
  const sx = shot?.x || 0, sy = shot?.y || 0;
  const charge = (o.charge || 0) * (1 - flinch);
  const dx = style.hit * hx * hit - sx * style.kick * kick;
  const dy = style.hit * hy * hit - sy * style.kick * kick;
  const hop = spring ? Math.sin(hitT * TAU) * hurt * 8 + Math.sin(t * TAU) * press * 5 : 0;
  const squeeze = 0.08 * charge + style.squash * (kick + hit * 1.24);
  return {
    dx, dy: dy * 0.72 - hop + 1.8 * charge,
    tilt: dx * (spring ? 0.032 : 0.017) + (quick ? 0.08 : 0.045) * hx * hit,
    squeeze, press, flinch, charge,
    fx: lerp(o.aimX || 0, sx, press / 1.3),
    fy: lerp(o.aimY || 0, sy, press / 1.3),
  };
}

// Two short brush marks follow the tear. Fade before the next rapid shot.
function drawDodoPuff(g, shot) {
  const t = shot.t / 0.55;
  if (t >= 1 || shot.laser) return;
  g.save();
  g.translate(0, -10);
  g.rotate(Math.atan2(shot.y, shot.x));
  g.globalAlpha *= (1 - t) * Math.min(1, shot.duration * 6);
  g.fillStyle = '#86c8c5';
  g.strokeStyle = '#302230';
  g.lineWidth = 1.2;
  for (const s of [-1, 1]) {
    const d = 29 + t * 19, k = s * (8 + t * 5);
    g.beginPath(); g.moveTo(d, k);
    g.quadraticCurveTo(d + 5, k + s * 4, d + 10 - s * 2, k + s * 4);
    g.quadraticCurveTo(d + 6, k + s, d, k); g.fill(); g.stroke();
  }
  g.restore();
}

// Short ink strokes on the side of contact, clear of the eyes and boots.
function drawDodoImpact(g, o) {
  const t = (1 - o.hurt) / 0.44;
  if (t < 0 || t >= 1) return;
  g.save();
  g.translate(0, -11);
  g.rotate(Math.atan2(-o.hitY, -o.hitX));
  g.globalAlpha *= 1 - t * t;
  for (const s of [-1, 0, 1]) {
    g.save();
    g.rotate(s * 0.36 - 0.05);
    g.translate(32 + 10 * t + 2 * s, 0);
    const tip = (s === 0 ? 14 : s < 0 ? 9 : 6) * (1 - t);
    g.beginPath(); g.moveTo(0, 0); g.lineTo(tip, -2.8); g.lineTo(tip + 1, 1); g.closePath();
    g.fillStyle = '#ffe9b9'; g.fill();
    g.lineWidth = 1.4; g.strokeStyle = '#802e37'; g.stroke();
    g.restore();
  }
  g.restore();
}

// Local ankle path for one boot. Phase zero is mid-stance. While planted,
// the foot travels back by the distance the body has travelled forward.
function dodoFoot(phase, side, length) {
  const t = ((phase / TAU + (side > 0 ? 0.5 : 0)) % 1) - 0.5;
  const stance = Math.min(0.21, 15 / length);
  const swing = Math.max(0, (Math.abs(t) - stance) / (0.5 - stance));
  const a = swing * Math.PI / 2;
  const travel = -clamp(t, -stance, stance) * length * Math.cos(a);
  // The heel leads on the way down, the toe trails on the way up.
  const lift = Math.sin(a) * (7 - 0.12 * travel);
  const roll = Math.sin(2 * a) * (t > 0 ? 0.35 : -0.2) - 0.009 * travel;
  return { travel, lift, roll };
}

// Dodo is cut from a single scrap. Keep a fixed collision origin, even while
// the face recoils, the boots walk in another direction or the wings lift it.
function drawDodo(g, x, y, o) {
  const ink = '#291828';
  const style = DODO_STYLES[o.motion] || DODO_STYLES[0];
  const pose = dodoReaction(o, style);
  const spring = o.motion === 1, quick = o.motion === 2;
  const paper = o.hurt > 0.85 ? '#fff5e4' : o.hurtFlash || o.hurt > 0.46 ? '#ffac95' : (o.headColor || '#fff2d7');
  const headColor = paper === '#f7f3e9' ? '#fff2d9' : paper;
  const phase = o.walk || 0;
  // Standalone portraits and the menu can supply just a phase and a pose.
  const weight = o.gait?.weight ?? (o.moving ? 1 : 0);
  const walk = o.wings ? 0 : weight;
  const heading = o.gait?.x ?? 0;
  const depth = o.gait?.y ?? 1;
  const lateral = Math.abs(heading) * walk;
  const transfer = Math.cos(phase) * walk;
  const sway = transfer * (1.75 - lateral) * style.sway;
  const load = Math.cos(phase * 2 + 0.4) * walk;
  const ax = clamp(pose.fx, -1, 1), ay = clamp(pose.fy, -1, 1);
  const hover = o.wings ? 4 + Math.sin((o.flap || 0) * 0.8) * 2 : 0;
  const big = o.big ? 1.18 : 1;
  const time = o.time ?? phase;
  const bob = Math.sin(time * 3.2) * 0.8 * (1 - walk) + (3.3 * walk - 2.2 * load) * style.bounce;
  const dot = (cx, cy, rx, ry, color) => {
    g.fillStyle = color;
    g.beginPath(); g.ellipse(cx, cy, rx, ry, 0, 0, TAU); g.fill();
  };
  g.save();
  g.translate(x, y);
  g.lineCap = g.lineJoin = 'round';
  dot(1, 27, (o.wings ? 15 : 22 + lateral * 2) * big, 6, 'rgba(13,7,23,.33)');
  g.scale(big, big);
  g.translate(0, -hover);
  if (o.aura) dot(0, -8, 32, 30, o.aura);
  if (o.wings) drawDodoWings(g, o, headColor);
  if (o.hurt > 0.56) drawDodoImpact(g, o);
  else if (o.shot) drawDodoPuff(g, o.shot);

  // Render the cooler, far leg first. In profile the tracks narrow, while
  // walking up/down foreshortens the stride and leaves both feet visible.
  for (const side of [1, -1]) {
    const foot = dodoFoot(phase, side, o.gait?.length ?? 72);
    const stride = foot.travel * walk / big;
    // A short airborne interval at the top of the springy stride only.
    const hop = spring ? 2.6 * Math.max(0, -load) : 0;
    const lift = foot.lift * walk * style.lift + hop;
    const trail = o.wings ? Math.sin((o.flap || 0) * 0.5) * side * 1.8 : 0;
    const toe = side * (1 - lateral) + heading * walk;
    const bx = side * (10 - 8 * lateral) + heading * (stride - 3 * weight) + trail;
    // Offset the tracks perpendicular to diagonal travel so neither boot
    // disappears behind the other during the passing pose.
    const stagger = 1.5 * lateral + 6 * depth * heading * walk;
    const by = 22 + walk + depth * stride * 0.36 - lift - side * stagger
      - (o.wings ? 3 + trail : 0);
    const hipX = side * (5 - lateral * 2) + sway + pose.dx * 0.72;
    const hipY = -2 - bob + pose.dy;
    const bend = 1.2 + 0.57 * lift;
    const kneeX = (hipX + bx) / 2 + toe * bend;
    const kneeY = (by + 8 + hipY) / 2 - lift * 0.18;
    const boot = side === 1 && headColor === '#fff2d9' ? '#b7cdc1' : headColor;
    if (!o.wings && walk > 0) {
      const contact = walk * Math.max(0, 1 - lift / 5);
      dot(bx + 4 * toe, by + lift + 5, 9, 2, 'rgba(25,14,30,' + contact * 0.3 + ')');
    }
    // The leg and shoe share a single ankle in body space. Ink both edges
    // first, then run the fill down the shin and into the rotating heel.
    const leg = new Path2D();
    leg.moveTo(hipX, hipY);
    leg.bezierCurveTo(kneeX, kneeY - 3, kneeX, kneeY, bx, by);
    g.lineWidth = 9.8; g.strokeStyle = ink; g.stroke(leg);
    g.save();
    g.translate(bx, by);
    // Roll about the ankle, letting the toe move continuously through a
    // reversal instead of mirroring the entire boot in one frame.
    g.rotate(toe * (foot.roll * walk - 0.06));
    g.translate(3.35 * toe, 0);
    const width = 7.1 + 1.35 * Math.abs(toe);
    g.beginPath(); g.moveTo(-width, 0);
    g.bezierCurveTo(-width + 0.8, -7, width - 0.8, -7, width, 0);
    g.quadraticCurveTo(width + 0.4, 5, width - 5, 5);
    g.quadraticCurveTo(0, 5.8, 4 - width, 5);
    g.quadraticCurveTo(-width, 5, -width, 0);
    g.lineWidth = 5.6; g.stroke();
    g.fillStyle = boot; g.fill();
    g.restore();
    g.lineWidth = 4.8; g.strokeStyle = boot; g.stroke(leg);
    if (o.charId === 'gambler' && side < 0) {
      g.save(); g.translate(bx, by);
      g.rotate(toe * (foot.roll * walk - 0.06));
      for (const i of [-1, 0, 1]) dot(3.35 * toe + i * 4, 1 - i * toe, 1.25, 1.25, '#146a4b');
      g.restore();
    }
  }
  g.translate(sway + pose.dx, -bob + pose.dy);
  g.rotate(-0.045 + transfer * 0.048 * style.sway + heading * walk * style.lean + ax * 0.045 + pose.tilt);
  g.scale(1 + pose.squeeze * 0.8 + load * 0.018, 1 - pose.squeeze - load * 0.025);
  for (const side of [-1, 1]) {
    const reach = Math.max(0, side * ax) * pose.press;
    const ex = side * (24 + 3.5 * reach - 1.8 * pose.charge);
    const ey = -11 + side * 1.8 + side * transfer * style.sway - 4 * pose.flinch + (1 + ay * 5) * pose.press;
    dot(ex, ey, 8 + reach, 8.3, ink);
    dot(ex, ey, 4.1 + reach, 4.7, headColor);
    if (o.charId === 'dark') dot(ex + side * 2, ey + 5, 2.5, 4, '#cda5ff');
  }

  // Rounded head with a soft shadow along the lower cheek.
  g.save();
  g.beginPath();
  g.moveTo(11,-30); g.bezierCurveTo(18,-27.9, 21.8,-23.2, 23,-17);
  g.bezierCurveTo(29,14, -21,16, -23,-8);
  g.bezierCurveTo(-26,-25, -9,-36, 11,-30);
  g.closePath();
  g.fillStyle = headColor; g.fill();
  g.lineWidth = 4.7; g.strokeStyle = ink; g.stroke();
  g.clip();
  g.beginPath(); g.moveTo(-22,-20);
  g.bezierCurveTo(-16,5, 9,9, 24,-9);
  g.lineTo(22,14); g.lineTo(-26,12); g.closePath();
  g.fillStyle = 'rgba(40,109,109,.27)'; g.fill();
  g.restore();
  if (!o.locked) {
    g.beginPath(); g.moveTo(-17,-21); g.quadraticCurveTo(-11,-28,-4,-28);
    g.strokeStyle = 'rgba(255,255,245,.72)'; g.lineWidth = 1.7; g.stroke();
  }
  const lag = walk * (3.2 * Math.cos(phase - 0.8) * style.sway - 3.8 * heading);
  const tip = 5 + lag - pose.dx * 1.35 + Math.sin(time * 3.2) * 1.4;
  const tipY = -41 + pose.flinch * 4 + pose.charge * 2;
  g.beginPath(); g.moveTo(0,-31);
  if (o.charId === 'rage') { g.lineTo(-2,-37); g.lineTo(4,-36); }
  g.quadraticCurveTo(2 - lag * 0.25,-37,tip,tipY);
  g.lineWidth = 4; g.strokeStyle = ink; g.stroke();
  dot(tip,tipY,4.4,3.7,ink);
  if (!o.locked) dot(tip-0.8,tipY-1,1.7,1,'#edb978');

  g.save();
  g.translate(ax * (2.6 + pose.press * 1.5) - pose.dx * 0.28, ay * 2);
  if (!o.locked) {
    for (const x of [-16, 14]) {
      g.beginPath();
      g.moveTo(x-1,-10); g.lineTo(x+0.6,-12);
      g.moveTo(x+1,-9); g.lineTo(x+2.6,-11);
      g.strokeStyle = '#d96f4c'; g.lineWidth = 1.25; g.stroke();
    }
  }
  const eye = o.eyeColor || ink;
  if (pose.flinch > 0.16) {
    g.lineWidth = 2.6; g.strokeStyle = eye;
    for (const s of [-1, 1]) {
      const cx = s * 5.8 - 3;
      g.beginPath(); g.moveTo(cx + s * 2, -20); g.lineTo(cx - s * 2, -17);
      g.lineTo(cx + s * 2, -14); g.stroke();
    }
  } else if (o.blink) {
    g.strokeStyle = eye; g.lineWidth = 2.7;
    for (const cx of [-9, 2]) {
      g.beginPath(); g.moveTo(cx-3,-17);
      g.quadraticCurveTo(cx,quick ? -17 : -13,cx+3,-17); g.stroke();
    }
  } else {
    dot(-9,-17,3.2,4,eye); dot(2,-16,2.6,3.3,eye);
  }
  if (o.brow === 'angry' || pose.charge > 0.35 || (quick && pose.press > 0.02)) {
    g.beginPath(); g.moveTo(-14,-25); g.lineTo(-5,-22);
    g.moveTo(7,-24); g.lineTo(-1,-21); g.lineWidth = 3; g.strokeStyle = ink; g.stroke();
  }
  g.strokeStyle = ink; g.lineWidth = 3.8;
  g.beginPath();
  if (pose.flinch > 0.06) {
    if (quick) {
      g.moveTo(-3,-5); g.lineTo(0,-8); g.lineTo(4,-6); g.lineTo(7,-9);
    } else {
      g.ellipse(2,-6,4.7,2.4 + pose.flinch * (spring ? 3 : 1.5),-0.14,0,TAU);
      g.fillStyle = ink; g.fill();
      dot(2,-4,3.2,1.6,'#f18773');
      g.beginPath();
    }
  } else if (o.hurt > 0.15) {
    g.moveTo(-2,-6); g.quadraticCurveTo(3,-9,8,-6);
  } else if (pose.press > 0.1) {
    const wide = spring ? 5 : quick ? 2.4 : 3.4;
    dot(2,-7,wide,2.6 + Math.min(1,pose.press) * (spring ? 3.6 : 1.6),ink);
    if (spring) dot(2,-5,2.6,1.3,'#e7806b');
    g.beginPath();
  } else if (pose.charge > 0.08) {
    g.moveTo(-3,-6); g.quadraticCurveTo(2,-7 - 4 * pose.charge,8,-7);
  } else if (o.hurtFlash) g.arc(3,-7,4,0,TAU);
  else { g.moveTo(-1,-7); g.quadraticCurveTo(7,-1,13,-11); }
  g.stroke();
  g.restore();

  // hat / crown (item appearance)
  if (o.hat === 'crown') {
    g.fillStyle = '#f4d03f';
    g.strokeStyle = PAL.outline;
    g.lineWidth = 2.5;
    g.beginPath();
    g.moveTo(-13, -32); g.lineTo(-13, -44) ; g.lineTo(-6, -37); g.lineTo(0, -46); g.lineTo(6, -37); g.lineTo(13, -44); g.lineTo(13, -32);
    g.closePath(); g.fill(); g.stroke();
  }
  if (o.hat === 'halo') {
    g.strokeStyle = '#f7e463';
    g.lineWidth = 4;
    g.beginPath(); g.ellipse(0, -47, 14, 4.5, 0, 0, TAU); g.stroke();
  }
  if (o.hat === 'horns') {
    // devil transformation: two dark curved horns
    g.fillStyle = '#2b1210';
    g.strokeStyle = PAL.outline;
    g.lineWidth = 2.5;
    for (const s of [-1, 1]) {
      g.beginPath();
      g.moveTo(s * 8, -30);
      g.quadraticCurveTo(s * 16, -38, s * 13, -48);
      g.quadraticCurveTo(s * 12, -40, s * 4, -34);
      g.closePath(); g.fill(); g.stroke();
    }
  }
  if (o.hat === 'mushcap') {
    // mushroom transformation: spotted red cap
    g.fillStyle = '#b8432e';
    g.strokeStyle = PAL.outline;
    g.lineWidth = 2.8;
    g.beginPath();
    g.moveTo(-17, -32);
    g.quadraticCurveTo(0, -54, 17, -32);
    g.quadraticCurveTo(0, -38, -17, -32);
    g.closePath(); g.fill(); g.stroke();
    g.fillStyle = '#f3ecd8';
    g.beginPath();
    g.arc(-7, -38, 2.6, 0, TAU);
    g.arc(4, -43, 3, 0, TAU);
    g.arc(11, -36, 2.2, 0, TAU);
    g.fill();
  }
  g.restore();
}

// Flight wings. The facing (dirX/dirY) is quantized to 8 directions and each
// octant gets its own pose: facing away spreads both wings wide (you see the
// back), facing the camera tucks them, and side/diagonal facings enlarge the
// trailing wing while shrinking the leading one. wingGrow (1 → 0) plays the
// sprout-in animation right after the item is taken.
function drawDodoWings(g, o, headColor) {
  const grow = clamp(1 - (o.wingGrow || 0), 0, 1);
  const wScale = grow * (1 + 0.3 * Math.sin(grow * Math.PI));   // pop overshoot
  if (wScale < 0.04) return;
  let qx = 0, qy = 1;
  if (Math.hypot(o.dirX || 0, o.dirY || 0) > 0.01) {
    const oct = Math.round(Math.atan2(o.dirY, o.dirX) / (Math.PI / 4)) * (Math.PI / 4);
    qx = Math.sign(Math.round(Math.cos(oct) * 10));
    qy = Math.sign(Math.round(Math.sin(oct) * 10));
  }
  const flap = Math.sin(o.flap != null ? o.flap : o.walk * 1.2) * (o.moving ? 0.55 : 0.32);
  const spread = qy < 0 ? 1.22 : (qy > 0 ? 0.9 : 1.05);
  const lift = qy < 0 ? -5 : 0;
  for (const side of [-1, 1]) {
    const faceMul = qx === 0 ? 1 : (side === -qx ? 1.18 : 0.72);
    g.save();
    g.translate(side * 15, -16 + lift);
    g.scale(side * spread * faceMul * wScale, spread * wScale);
    g.rotate(-0.2 - flap * 0.5);
    g.fillStyle = headColor;
    g.strokeStyle = PAL.outline;
    g.lineWidth = 3.4;
    g.beginPath();
    g.moveTo(2, 3);
    g.quadraticCurveTo(15, -13 - flap * 9, 30, -9 - flap * 14);
    g.quadraticCurveTo(23, -2, 27, 3 - flap * 8);
    g.quadraticCurveTo(19, 6, 21, 11 - flap * 5);
    g.quadraticCurveTo(9, 12, 2, 8);
    g.closePath();
    g.fill(); g.stroke();
    // feather separations
    g.lineWidth = 1.6;
    g.beginPath();
    g.moveTo(6, 4); g.quadraticCurveTo(14, 0, 23, -5 - flap * 10);
    g.moveTo(6, 7); g.quadraticCurveTo(13, 6, 19, 3 - flap * 6);
    g.stroke();
    g.restore();
  }
}

// ================= TEARS =================
function drawTear(g, t) {
  if (THEME_DEPTH === 1) return Sketch.tear(g,t);
  g.save();
  // shadow on floor
  g.fillStyle = 'rgba(0,0,0,0.22)';
  g.beginPath(); g.ellipse(t.x, t.y + 14, t.r * 0.9, t.r * 0.4, 0, 0, TAU); g.fill();
  // tear body
  g.fillStyle = t.color || PAL.tear;
  g.strokeStyle = t.outline || PAL.tearOutline;
  g.lineWidth = 2.5;
  g.beginPath(); g.arc(t.x, t.y, t.r, 0, TAU); g.fill(); g.stroke();
  // highlight
  g.fillStyle = 'rgba(255,255,255,0.85)';
  g.beginPath(); g.arc(t.x - t.r * 0.35, t.y - t.r * 0.35, t.r * 0.28, 0, TAU); g.fill();
  g.restore();
}

function drawEnemyShot(g, s) {
  if (THEME_DEPTH === 1) return Sketch.shot(g,s);
  g.save();
  g.fillStyle = 'rgba(0,0,0,0.22)';
  g.beginPath(); g.ellipse(s.x, s.y + 12, s.r * 0.9, s.r * 0.4, 0, 0, TAU); g.fill();
  // s.du：dumate 的弹幕用它本体的蓝紫配色，其余敌弹保持血红
  g.fillStyle = s.du ? '#8f9df5' : '#b3241a';
  g.strokeStyle = s.du ? '#4552c9' : '#5c0f09';
  g.lineWidth = 2.5;
  g.beginPath(); g.arc(s.x, s.y, s.r, 0, TAU); g.fill(); g.stroke();
  g.fillStyle = s.du ? 'rgba(228,234,255,0.85)' : 'rgba(255,160,150,0.8)';
  g.beginPath(); g.arc(s.x - s.r * 0.3, s.y - s.r * 0.3, s.r * 0.25, 0, TAU); g.fill();
  g.restore();
}

// ================= ENEMIES =================
function drawGaper(g, e) {
  if (THEME_DEPTH === 1) return Sketch.snap(g,e);
  const bob = Math.abs(Math.sin(e.anim * 6)) * 2;
  g.save();
  g.translate(e.x, e.y);
  g.fillStyle = 'rgba(0,0,0,0.3)';
  g.beginPath(); g.ellipse(0, 22, 18, 7, 0, 0, TAU); g.fill();
  g.translate(0, -bob);
  g.lineCap = 'round';

  // shuffling legs
  const swing = Math.sin(e.anim * 6) * 5;
  g.strokeStyle = PAL.outline;
  g.lineWidth = 5;
  g.beginPath();
  g.moveTo(-6, 8); g.lineTo(-6 + swing, 20);
  g.moveTo(6, 8); g.lineTo(6 - swing, 20);
  g.stroke();

  // body blob
  const skin = e.flash > 0 ? '#ffffff' : PAL.gaper;
  g.fillStyle = skin;
  g.strokeStyle = PAL.outline;
  g.lineWidth = 4;
  g.beginPath(); g.ellipse(0, 2, 13, 11, 0, 0, TAU); g.fill(); g.stroke();

  // head
  g.beginPath(); g.ellipse(0, -14, 18, 17, 0, 0, TAU); g.fill(); g.stroke();

  // hollow black eyes (dripping)
  g.fillStyle = '#141010';
  g.beginPath();
  g.ellipse(-7, -17, 4.5, 6, 0, 0, TAU);
  g.ellipse(7, -17, 4.5, 6, 0, 0, TAU);
  g.fill();
  // gaping mouth with blood
  g.fillStyle = '#4a0d08';
  g.beginPath(); g.ellipse(0, -4, 6.5, 7.5, 0, 0, TAU); g.fill();
  g.strokeStyle = PAL.outline; g.lineWidth = 2.5; g.stroke();
  g.fillStyle = PAL.blood;
  g.beginPath();
  g.moveTo(-5, -1); g.quadraticCurveTo(-4, 6, -6, 9); g.quadraticCurveTo(-8, 5, -8, 0);
  g.closePath(); g.fill();
  g.restore();
}

function drawFly(g, e) {
  if (THEME_DEPTH === 1) return Sketch.moth(g,e);
  const bz = Math.sin(e.anim * 14) * 3;
  g.save();
  g.translate(e.x, e.y + bz);
  g.fillStyle = 'rgba(0,0,0,0.25)';
  g.beginPath(); g.ellipse(0, 16 - bz, 8, 3.5, 0, 0, TAU); g.fill();
  // wings
  const wf = Math.sin(e.anim * 40) * 0.6;
  g.fillStyle = 'rgba(220,225,235,0.75)';
  g.strokeStyle = 'rgba(40,40,50,0.8)';
  g.lineWidth = 1.5;
  g.save(); g.rotate(-0.5 + wf);
  g.beginPath(); g.ellipse(-9, -6, 8, 4, -0.5, 0, TAU); g.fill(); g.stroke();
  g.restore();
  g.save(); g.rotate(0.5 - wf);
  g.beginPath(); g.ellipse(9, -6, 8, 4, 0.5, 0, TAU); g.fill(); g.stroke();
  g.restore();
  // body
  g.fillStyle = e.flash > 0 ? '#fff' : '#2b2622';
  g.strokeStyle = PAL.outline;
  g.lineWidth = 3;
  g.beginPath(); g.arc(0, 0, 8.5, 0, TAU); g.fill(); g.stroke();
  // red eyes
  g.fillStyle = '#c92f1f';
  g.beginPath(); g.arc(-3, -1, 2.2, 0, TAU); g.arc(3, -1, 2.2, 0, TAU); g.fill();
  g.restore();
}

function drawSpitter(g, e) {
  const bz = Math.sin(e.anim * 8) * 4;
  g.save();
  g.translate(e.x, e.y + bz);
  g.fillStyle = 'rgba(0,0,0,0.25)';
  g.beginPath(); g.ellipse(0, 20 - bz, 14, 6, 0, 0, TAU); g.fill();
  // round fat body
  const skin = e.flash > 0 ? '#fff' : '#c98f8f';
  g.fillStyle = skin;
  g.strokeStyle = PAL.outline;
  g.lineWidth = 4;
  g.beginPath(); g.ellipse(0, 0, 17, 15, 0, 0, TAU); g.fill(); g.stroke();
  // small wings
  const wf = Math.sin(e.anim * 30) * 0.5;
  g.fillStyle = 'rgba(230,220,220,0.8)';
  g.strokeStyle = 'rgba(60,40,40,0.8)';
  g.lineWidth = 1.5;
  g.beginPath(); g.ellipse(-16, -8 + wf * 4, 7, 3.5, -0.6, 0, TAU); g.fill(); g.stroke();
  g.beginPath(); g.ellipse(16, -8 - wf * 4, 7, 3.5, 0.6, 0, TAU); g.fill(); g.stroke();
  // single big eye
  g.fillStyle = '#f5efe4';
  g.beginPath(); g.arc(0, -4, 6.5, 0, TAU); g.fill();
  g.strokeStyle = PAL.outline; g.lineWidth = 2.5; g.stroke();
  g.fillStyle = '#17110c';
  g.beginPath(); g.arc(e.eyeX || 0, -4 + (e.eyeY || 0), 3, 0, TAU); g.fill();
  // puckered mouth (charging -> open)
  const open = e.charge > 0.7 ? 5.5 : 2.5;
  g.fillStyle = '#4a0d08';
  g.beginPath(); g.ellipse(0, 7, open, open * 0.8, 0, 0, TAU); g.fill();
  g.strokeStyle = PAL.outline; g.lineWidth = 2; g.stroke();
  g.restore();
}

function drawHopper(g, e) {
  if (THEME_DEPTH === 1) return Sketch.frog(g,e);
  // small jumping enemy
  const air = e.z || 0;
  g.save();
  g.translate(e.x, e.y);
  g.fillStyle = 'rgba(0,0,0,0.28)';
  const shScale = 1 - clamp(air / 60, 0, 0.6);
  g.beginPath(); g.ellipse(0, 18, 14 * shScale, 6 * shScale, 0, 0, TAU); g.fill();
  g.translate(0, -air);
  const squash = e.squash || 0;
  g.scale(1 + squash * 0.35, 1 - squash * 0.3);
  const skin = e.flash > 0 ? '#fff' : '#9dbb72';
  g.fillStyle = skin;
  g.strokeStyle = PAL.outline;
  g.lineWidth = 4;
  // body
  g.beginPath(); g.ellipse(0, 0, 14, 13, 0, 0, TAU); g.fill(); g.stroke();
  // legs folded
  g.lineWidth = 3.5;
  g.beginPath();
  g.moveTo(-10, 8); g.quadraticCurveTo(-16, 12, -12, 16);
  g.moveTo(10, 8); g.quadraticCurveTo(16, 12, 12, 16);
  g.stroke();
  // eyes
  g.fillStyle = '#17110c';
  g.beginPath(); g.ellipse(-5, -3, 2.5, 3.5, 0, 0, TAU); g.ellipse(5, -3, 2.5, 3.5, 0, 0, TAU); g.fill();
  // frown
  g.strokeStyle = PAL.outline; g.lineWidth = 2.5;
  g.beginPath(); g.arc(0, 9, 5, 1.2 * Math.PI, 1.8 * Math.PI); g.stroke();
  g.restore();
}

// rooted turret: a fleshy stump with a rotating cross of eyes
function drawSentry(g, e) {
  g.save();
  g.translate(e.x, e.y);
  g.fillStyle = 'rgba(0,0,0,0.3)';
  g.beginPath(); g.ellipse(0, 20, 18, 7, 0, 0, TAU); g.fill();
  const skin = e.flash > 0 ? '#fff' : '#b9a2c4';
  // stone base
  g.fillStyle = '#8d8371';
  g.strokeStyle = PAL.outline;
  g.lineWidth = 4;
  g.beginPath();
  g.moveTo(-16, 18); g.lineTo(-11, 4); g.lineTo(11, 4); g.lineTo(16, 18);
  g.closePath(); g.fill(); g.stroke();
  // bulb
  g.fillStyle = skin;
  g.beginPath(); g.ellipse(0, -6, 16, 15, 0, 0, TAU); g.fill(); g.stroke();
  // four muzzles spinning with e.spin
  g.save();
  g.translate(0, -6);
  g.rotate(e.spin || 0);
  const charge = clamp((e.charge || 0) / 0.7, 0, 1);
  for (let i = 0; i < 4; i++) {
    g.rotate(TAU / 4);
    g.fillStyle = '#4a0d08';
    g.strokeStyle = PAL.outline;
    g.lineWidth = 2.5;
    g.beginPath(); g.ellipse(13, 0, 4.5 + charge * 2, 3.5 + charge * 1.5, 0, 0, TAU); g.fill(); g.stroke();
  }
  g.restore();
  // single angry eye that reddens while charging
  g.fillStyle = '#f5efe4';
  g.beginPath(); g.arc(0, -8, 6, 0, TAU); g.fill();
  g.strokeStyle = PAL.outline; g.lineWidth = 2.5; g.stroke();
  g.fillStyle = charge > 0.4 ? '#c9231a' : '#17110c';
  g.beginPath(); g.arc(0, -8, 3, 0, TAU); g.fill();
  g.restore();
}

// Boom Fly: fat red fly, glows hotter the lower its hp gets
function drawBoomfly(g, e) {
  const bz = Math.sin(e.anim * 12) * 3;
  g.save();
  g.translate(e.x, e.y + bz);
  g.fillStyle = 'rgba(0,0,0,0.25)';
  g.beginPath(); g.ellipse(0, 18 - bz, 10, 4.5, 0, 0, TAU); g.fill();
  const wf = Math.sin(e.anim * 38) * 0.6;
  g.fillStyle = 'rgba(230,215,215,0.75)';
  g.strokeStyle = 'rgba(50,30,30,0.8)';
  g.lineWidth = 1.5;
  g.save(); g.rotate(-0.5 + wf);
  g.beginPath(); g.ellipse(-11, -7, 9, 4.5, -0.5, 0, TAU); g.fill(); g.stroke();
  g.restore();
  g.save(); g.rotate(0.5 - wf);
  g.beginPath(); g.ellipse(11, -7, 9, 4.5, 0.5, 0, TAU); g.fill(); g.stroke();
  g.restore();
  g.fillStyle = e.flash > 0 ? '#fff' : '#a3231a';
  g.strokeStyle = PAL.outline;
  g.lineWidth = 3.5;
  g.beginPath(); g.arc(0, 0, 11.5, 0, TAU); g.fill(); g.stroke();
  // pulsing fuse glow
  g.fillStyle = 'rgba(255,180,60,' + (0.35 + 0.3 * Math.abs(Math.sin(e.anim * 7))) + ')';
  g.beginPath(); g.arc(0, 0, 6, 0, TAU); g.fill();
  g.fillStyle = '#17110c';
  g.beginPath(); g.arc(-3.5, -2, 2, 0, TAU); g.arc(3.5, -2, 2, 0, TAU); g.fill();
  g.restore();
}

// Globin: dripping red glob; while reforming it's just a puddle
function drawGlobin(g, e) {
  g.save();
  g.translate(e.x, e.y);
  g.fillStyle = 'rgba(0,0,0,0.3)';
  g.beginPath(); g.ellipse(0, 20, 17, 6.5, 0, 0, TAU); g.fill();
  const skin = e.flash > 0 ? '#fff' : '#b3372a';
  if (e.pile > 0) {
    // reforming puddle bubbles up as the timer runs out
    const k = clamp(1 - e.pile / 2.2, 0, 1);
    g.fillStyle = skin;
    g.strokeStyle = PAL.outline;
    g.lineWidth = 3.5;
    g.beginPath(); g.ellipse(0, 14, 17, 6 + k * 5, 0, 0, TAU); g.fill(); g.stroke();
    g.beginPath(); g.ellipse(-4, 10 - k * 6, 6 + k * 5, 4 + k * 5, 0, 0, TAU); g.fill(); g.stroke();
    g.restore();
    return;
  }
  const wob = Math.sin(e.anim * 5) * 2;
  g.fillStyle = skin;
  g.strokeStyle = PAL.outline;
  g.lineWidth = 4;
  g.beginPath(); g.ellipse(0, 4, 12, 9 + wob * 0.4, 0, 0, TAU); g.fill(); g.stroke();
  g.beginPath(); g.ellipse(0, -10, 15, 14, 0, 0, TAU); g.fill(); g.stroke();
  // drips
  g.fillStyle = '#7a1f12';
  g.beginPath();
  g.moveTo(-8, 0); g.quadraticCurveTo(-7, 8, -9, 12); g.quadraticCurveTo(-11, 7, -11, 1);
  g.closePath(); g.fill();
  g.fillStyle = '#2a0b06';
  g.beginPath();
  g.ellipse(-6, -12, 3.5, 5, 0, 0, TAU);
  g.ellipse(6, -12, 3.5, 5, 0, 0, TAU);
  g.fill();
  g.fillStyle = '#4a0d08';
  g.beginPath(); g.ellipse(0, -2, 5, 4, 0, 0, TAU); g.fill();
  g.restore();
}

// Knight: armored helmet facing the player, shield reads as the hard side
function drawKnight(g, e) {
  g.save();
  g.translate(e.x, e.y);
  g.fillStyle = 'rgba(0,0,0,0.3)';
  g.beginPath(); g.ellipse(0, 20, 17, 7, 0, 0, TAU); g.fill();
  const face = Math.atan2(e.faceY || 1, e.faceX || 0);
  // body
  const skin = e.flash > 0 ? '#fff' : '#8f96a3';
  g.fillStyle = skin;
  g.strokeStyle = PAL.outline;
  g.lineWidth = 4;
  g.beginPath(); g.ellipse(0, 2, 13, 12, 0, 0, TAU); g.fill(); g.stroke();
  // helmet head
  g.fillStyle = e.flash > 0 ? '#fff' : '#aeb6c4';
  g.beginPath(); g.ellipse(0, -12, 15, 14, 0, 0, TAU); g.fill(); g.stroke();
  // visor slit rotated toward facing
  g.save();
  g.translate(0, -12);
  g.rotate(face);
  g.fillStyle = '#17110c';
  g.fillRect(4, -6, 7, 12);
  g.fillStyle = '#c9231a';
  g.fillRect(6, -3, 3.5, 6);
  // frontal shield plate
  g.strokeStyle = '#d8dde6';
  g.lineWidth = 5;
  g.beginPath(); g.arc(0, 0, 18, -0.85, 0.85); g.stroke();
  g.strokeStyle = PAL.outline;
  g.lineWidth = 1.5;
  g.beginPath(); g.arc(0, 0, 20.5, -0.85, 0.85); g.stroke();
  g.restore();
  // plume
  g.fillStyle = '#c9231a';
  g.beginPath(); g.ellipse(0, -27, 4, 6 + Math.sin(e.anim * 4) * 1.5, 0, 0, TAU); g.fill();
  g.restore();
}

// Vis: pale slug with one huge eye that burns purple while charging
function drawVis(g, e) {
  g.save();
  g.translate(e.x, e.y);
  g.fillStyle = 'rgba(0,0,0,0.3)';
  g.beginPath(); g.ellipse(0, 18, 18, 7, 0, 0, TAU); g.fill();
  const skin = e.flash > 0 ? '#fff' : '#cbb8d8';
  g.fillStyle = skin;
  g.strokeStyle = PAL.outline;
  g.lineWidth = 4;
  const sq = e.charging > 0 ? Math.sin(e.anim * 18) * 0.04 : 0;
  g.save();
  g.scale(1 + sq, 1 - sq);
  g.beginPath(); g.ellipse(0, 0, 17, 15, 0, 0, TAU); g.fill(); g.stroke();
  g.restore();
  // folds
  g.strokeStyle = 'rgba(80,60,90,0.4)';
  g.lineWidth = 3;
  g.beginPath(); g.arc(0, 6, 11, 0.2 * Math.PI, 0.8 * Math.PI); g.stroke();
  // the eye: purple glow ramps up while a laser charges
  const chg = clamp((e.charging || 0) / 1.35, 0, 1);
  g.fillStyle = '#f5efe4';
  g.beginPath(); g.arc(0, -3, 8, 0, TAU); g.fill();
  g.strokeStyle = PAL.outline; g.lineWidth = 2.5; g.stroke();
  g.fillStyle = chg > 0 ? '#a85ceb' : '#2a2030';
  g.beginPath(); g.arc(0, -3, 3.5 + chg * 2.5, 0, TAU); g.fill();
  if (chg > 0) {
    g.globalAlpha = 0.35 + 0.3 * Math.abs(Math.sin(e.anim * 16));
    g.fillStyle = '#b06cf0';
    g.beginPath(); g.arc(0, -3, 11 + chg * 5, 0, TAU); g.fill();
    g.globalAlpha = 1;
  }
  g.restore();
}

// enemy lasers are purple on purpose: the player's Brimstone beam is red,
// so hostile beams must never read as the player's own shot
const ENEMY_LASER = {
  bright: 'rgba(196,130,255,0.95)',
  fade: 'rgba(90,40,150,0.12)',
  mid: 'rgba(110,50,180,0.35)',
  core: 'rgba(240,225,255,0.9)',
  glow: '#5b2a8e',
  warn: 'rgba(168,92,235,',
};
// dumate 的激光沿用它本体的蓝紫渐变（laser 上带 du 标记时启用）
const DUMATE_LASER = {
  bright: 'rgba(143,157,245,0.95)',
  fade: 'rgba(69,82,201,0.12)',
  mid: 'rgba(69,82,201,0.35)',
  core: 'rgba(235,240,255,0.9)',
  glow: '#4552c9',
  warn: 'rgba(143,157,245,',
};

// hitscan beam: hot core with a soft glow, fades over its short life
function drawBeam(g, b) {
  const a = clamp(b.life / b.maxLife, 0, 1);
  g.save();
  g.translate(b.x, b.y);
  g.rotate(b.angle);
  // Godhead trail: a faint smouldering band left where the beam passed
  if (b.trail) {
    const flick = 0.5 + 0.5 * Math.abs(Math.sin(b.life * 26));
    g.globalAlpha = a * 0.35 * flick;
    g.fillStyle = '#f0b23c';
    g.fillRect(0, -b.w * 0.4, b.len, b.w * 0.8);
    g.globalAlpha = a * 0.25;
    g.fillStyle = '#8e1b12';
    g.fillRect(0, -b.w * 0.2, b.len, b.w * 0.4);
    g.restore();
    return;
  }
  g.globalAlpha = a;
  const w = b.w * (0.7 + a * 0.3);
  const grad = g.createLinearGradient(0, 0, b.len, 0);
  if (b.friendly && b.crit) {
    // crit beams flash gold, matching the golden crit tears
    grad.addColorStop(0, 'rgba(255,222,120,0.95)');
    grad.addColorStop(1, 'rgba(180,120,20,0.15)');
  } else if (b.friendly) {
    grad.addColorStop(0, 'rgba(255,120,110,0.95)');
    grad.addColorStop(1, 'rgba(140,20,14,0.15)');
  } else {
    grad.addColorStop(0, ENEMY_LASER.bright);
    grad.addColorStop(1, ENEMY_LASER.fade);
  }
  g.fillStyle = grad;
  g.fillRect(0, -w / 2, b.len, w);
  g.fillStyle = b.friendly ? (b.crit ? 'rgba(255,250,220,0.95)' : 'rgba(255,240,230,0.9)') : ENEMY_LASER.core;
  g.fillRect(0, -w * 0.18, b.len, w * 0.36);
  g.globalAlpha = a * 0.5;
  g.fillStyle = b.friendly ? (b.crit ? '#8a6a10' : '#5c0f09') : ENEMY_LASER.glow;
  g.beginPath(); g.arc(0, 0, w * 0.9, 0, TAU); g.fill();
  g.restore();
}

// sustained enemy laser: dashed warning line while warming, then a fat
// pulsing purple beam that stays on screen and sweeps
function drawLaser(g, l) {
  const P = l.du ? DUMATE_LASER : ENEMY_LASER;
  g.save();
  g.translate(l.x, l.y);
  g.rotate(l.angle);
  if (l.warm > 0) {
    g.setLineDash([12, 9]);
    g.strokeStyle = P.warn + (0.35 + 0.4 * Math.abs(Math.sin(l.anim * 14))) + ')';
    g.lineWidth = 3;
    g.beginPath(); g.moveTo(0, 0); g.lineTo(l.len, 0); g.stroke();
    g.setLineDash([]);
  } else {
    const w = l.w * (0.85 + 0.15 * Math.sin(l.anim * 22));
    const grad = g.createLinearGradient(0, 0, l.len, 0);
    grad.addColorStop(0, P.bright);
    grad.addColorStop(1, P.mid);
    g.fillStyle = grad;
    g.fillRect(0, -w / 2, l.len, w);
    g.fillStyle = P.core;
    g.fillRect(0, -w * 0.2, l.len, w * 0.4);
    // muzzle glow
    g.globalAlpha = 0.6;
    g.fillStyle = P.glow;
    g.beginPath(); g.arc(0, 0, w * 1.1, 0, TAU); g.fill();
  }
  g.restore();
}

// orbiting tear
function drawOrbital(g, o) {
  g.save();
  g.fillStyle = 'rgba(0,0,0,0.2)';
  g.beginPath(); g.ellipse(o.x, o.y + 12, 7, 3, 0, 0, TAU); g.fill();
  g.fillStyle = '#dcecfb';
  g.strokeStyle = '#8fb2d6';
  g.lineWidth = 2.5;
  g.beginPath(); g.arc(o.x, o.y, 8, 0, TAU); g.fill(); g.stroke();
  g.fillStyle = 'rgba(255,255,255,0.85)';
  g.beginPath(); g.arc(o.x - 2.5, o.y - 2.5, 2.5, 0, TAU); g.fill();
  g.restore();
}

// little friend: a floating baby head that spits tears
function drawFamiliar(g, f) {
  const bob = Math.sin(f.anim * 3) * 3;
  g.save();
  g.translate(f.x, f.y + bob);
  g.fillStyle = 'rgba(0,0,0,0.25)';
  g.beginPath(); g.ellipse(0, 16 - bob, 10, 4, 0, 0, TAU); g.fill();
  g.fillStyle = '#f7f3e9';
  g.strokeStyle = PAL.outline;
  g.lineWidth = 3.5;
  g.beginPath(); g.ellipse(0, 0, 12, 11, 0, 0, TAU); g.fill(); g.stroke();
  g.fillStyle = '#17110c';
  g.beginPath();
  g.ellipse(-4, -2, 2, 2.8, 0, 0, TAU);
  g.ellipse(4, -2, 2, 2.8, 0, 0, TAU);
  g.fill();
  g.strokeStyle = PAL.outline;
  g.lineWidth = 2;
  g.beginPath(); g.arc(0, 4, 4, 0.15 * Math.PI, 0.85 * Math.PI); g.stroke();
  g.restore();
}

