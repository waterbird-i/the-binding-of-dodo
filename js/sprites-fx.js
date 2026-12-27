'use strict';
// ================= POST FX =================
// Radial vignette (baked once) + animated film grain (tiled noise pattern,
// re-offset every frame). Applied over the whole frame including HUD.
let _vignette = null, _grainPattern = null;
function ensurePostFX(g) {
  if (!_vignette) {
    _vignette = document.createElement('canvas');
    _vignette.width = W; _vignette.height = H;
    const vg = _vignette.getContext('2d');
    const grad = vg.createRadialGradient(W / 2, H / 2, H * 0.42, W / 2, H / 2, H * 0.98);
    grad.addColorStop(0, 'rgba(8,4,2,0)');
    grad.addColorStop(0.65, 'rgba(8,4,2,0.22)');
    grad.addColorStop(1, 'rgba(6,3,2,0.52)');
    vg.fillStyle = grad;
    vg.fillRect(0, 0, W, H);
  }
  if (!_grainPattern) {
    const gc = document.createElement('canvas');
    gc.width = 160; gc.height = 160;
    const gg = gc.getContext('2d');
    const img = gg.createImageData(160, 160);
    for (let i = 0; i < img.data.length; i += 4) {
      const v = 90 + (Math.random() * 130) | 0;
      img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
      img.data[i + 3] = 255;
    }
    gg.putImageData(img, 0, 0);
    _grainPattern = g.createPattern(gc, 'repeat');
  }
}
function applyPostFX(g) {
  ensurePostFX(g);
  g.drawImage(_vignette, 0, 0);
  g.save();
  g.globalCompositeOperation = 'overlay';
  g.globalAlpha = 0.10;
  const ox = (Math.random() * 160) | 0, oy = (Math.random() * 160) | 0;
  g.translate(-ox, -oy);
  g.fillStyle = _grainPattern;
  g.fillRect(0, 0, W + 160, H + 160);
  g.restore();
}

// ================= CHILD-CRAYON TEXT =================
// End-of-run screens are "drawn by a kid": every glyph gets its own seeded
// size/rotation/baseline wobble plus double offset passes for a waxy edge.
const CRAYON_FONT = '"Wawati SC","Hannotate SC","HanziPen SC","Chalkboard SE","Comic Sans MS",cursive';
function drawCrayonText(g, text, x, y, size, color, seed, opts = {}) {
  const rng = mulberry32(seed);
  const chars = [...text];
  g.save();
  g.textBaseline = 'middle';
  g.font = 'bold ' + size + 'px ' + CRAYON_FONT;
  const spacing = opts.spacing || 0;
  const widths = chars.map(ch => g.measureText(ch).width);
  let total = widths.reduce((a, b) => a + b, 0) + spacing * (chars.length - 1);
  let cx = (opts.align === 'left' ? x : x - total / 2);
  g.textAlign = 'center';
  for (let i = 0; i < chars.length; i++) {
    const s = size * (0.9 + rng() * 0.2);
    const rot = (rng() - 0.5) * 0.16;
    const dy = (rng() - 0.5) * size * 0.18;
    g.save();
    g.translate(cx + widths[i] / 2, y + dy);
    g.rotate(rot);
    g.font = 'bold ' + s.toFixed(1) + 'px ' + CRAYON_FONT;
    g.fillStyle = color;
    g.globalAlpha = (opts.alpha != null ? opts.alpha : 1) * 0.35;
    g.fillText(chars[i], 1.3, 1);
    g.fillText(chars[i], -1, -0.7);
    g.globalAlpha = opts.alpha != null ? opts.alpha : 1;
    g.fillText(chars[i], 0, 0);
    g.restore();
    cx += widths[i] + spacing;
  }
  g.restore();
}

// hand-wobbled line for crayon borders / doodles
function drawCrayonLine(g, x1, y1, x2, y2, rng, color, width) {
  const len = Math.hypot(x2 - x1, y2 - y1);
  const segs = Math.max(2, Math.round(len / 34));
  g.strokeStyle = color;
  g.lineWidth = width;
  g.lineCap = 'round';
  g.beginPath();
  g.moveTo(x1 + (rng() - 0.5) * 3, y1 + (rng() - 0.5) * 3);
  for (let i = 1; i <= segs; i++) {
    const t = i / segs;
    g.lineTo(x1 + (x2 - x1) * t + (rng() - 0.5) * 4, y1 + (y2 - y1) * t + (rng() - 0.5) * 4);
  }
  g.stroke();
}

// ================= HUD =================
function drawHUDHearts(g, hp, maxHp, soulHp = 0) {
  const hearts = Math.ceil(maxHp / 2);
  for (let i = 0; i < hearts; i++) {
    const x = 34 + i * 30, y = 30;
    const v = hp - i * 2; // 2 = full, 1 = half, <=0 empty
    drawHeartShape(g, x, y, 15, '#3a2c22', PAL.outline); // empty container
    if (v >= 2) drawHeartShape(g, x, y, 15, '#c9231a', PAL.outline);
    else if (v === 1) {
      g.save();
      g.beginPath(); g.rect(x - 16, y - 18, 16, 36); g.clip();
      drawHeartShape(g, x, y, 15, '#c9231a', PAL.outline);
      g.restore();
      drawHeartShape(g, x, y, 15, null, PAL.outline);
    }
  }
  // soul hearts ride after the red row — no containers, they burn away first
  const souls = Math.ceil(soulHp / 2);
  for (let i = 0; i < souls; i++) {
    const x = 34 + (hearts + i) * 30, y = 30;
    const v = soulHp - i * 2;
    if (v >= 2) drawHeartShape(g, x, y, 15, '#9db6e8', PAL.outline);
    else {
      g.save();
      g.beginPath(); g.rect(x - 16, y - 18, 16, 36); g.clip();
      drawHeartShape(g, x, y, 15, '#9db6e8', PAL.outline);
      g.restore();
      drawHeartShape(g, x, y, 15, null, PAL.outline);
    }
  }
}

// The local +x axis follows the incoming shot. Keep the ink at the near edge
// of the target and fan it back out, leaving the face and telegraphs readable.
function drawInkImpact(g, e) {
  const hit = e.impact;
  if ((!hit.x && !hit.y) || e.fade === 0) return;
  const { pose, path } = Sketch;
  const life = clamp(e.hitPop / 0.12, 0, 1);
  const spread = 1 - life * life;
  const cream = '#fff9dc';
  pose(g, e.x, e.y - (e.z || 0), Math.atan2(hit.y, hit.x));
  g.globalAlpha *= Math.min(1, life * 2.4) * (e.fade ?? 1);
  g.translate(-e.r - 2, 0);
  const size = clamp(0.6 + e.r * 0.02, 0.8, 1.24);
  g.scale(size, size);
  if (hit.reply) {
    // The seal lands first, then two paper corners peel away.
    const stamp = 1.14 - spread * 0.29;
    pose(g, 1, 0, -0.21);
    g.scale(stamp, stamp);
    path(g, 'M-9 -7L9 -6L8 7L-9 6Z', '#9ce3e5', 2.5, '#143452');
    path(g, 'M-8 -6L0 1L8 -5Z', cream, 1.6, '#143452');
    path(g, 'M-7 5L-3 1M7 5L3 1', null, 1.6, '#143452');
    g.restore();
    pose(g, -4 - spread * 8, -5 - spread * 9, -spread);
    path(g, 'M-6 -3L3 0L-2 4Z', cream, 1.6);
    g.restore();
    pose(g, -5 - spread * 10, 5 + spread * 6, 0.7 * spread);
    path(g, 'M-4 2L4 -3L2 4Z', '#59c3c7', 1.5);
    g.restore();
  } else if (hit.crit) {
    // A four-point print and a pair of detached rays echo the gold shot.
    pose(g, 0, 0, -0.2 + spread * 0.32);
    const radius = 0.72 + 0.5 * spread;
    g.scale(radius, radius);
    path(g, 'M-15 0L-4 -4L0 -14L3 -4L12 -1L3 3L-1 14L-4 4Z', '#ffbd35', 2.2);
    path(g, 'M-9 0L-2 -2L0 -8L1 -2L7 0L1 1L-1 8L-2 2Z', cream);
    g.restore();
    const gap = 6 + 7 * spread;
    pose(g, -gap, -gap);
    path(g, 'M-6 -5L1 -3L3 3L-3 1Z', cream, 1.7);
    g.restore();
    pose(g, -gap, gap);
    path(g, 'M-6 5L-1 -2L3 -2L2 2Z', '#ffbd35', 1.7);
    g.restore();
  } else {
    g.translate(-5 * spread, 0);
    const marks = 'M-12 -9L-3 -3M-14 0L-5 1M-8 9L-3 5';
    path(g, marks, null, 4);
    path(g, marks, null, 1.9, cream);
    path(g, 'M-2 -4L4 -1L1 4L-3 2Z', '#92e8db', 1.6);
  }
  g.restore();
}

// Slowed / frozen enemies had no persistent tell at all — the only feedback was a
// one-off splash when the item landed, and after that a crawling enemy looked
// exactly like a healthy one. A pale frost ring at the feet says why it is slow,
// and fades with the remaining duration.
function drawFrostRing(e) {
  const k = clamp((e.slowT || 0) / 1.6, 0, 1);
  const gy = e.y + e.r * 0.9;
  ctx.save();
  ctx.strokeStyle = '#9fd8ff';
  ctx.globalAlpha = 0.25 + 0.45 * k;
  ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.ellipse(e.x, gy, e.r * 1.15, e.r * 0.45, 0, 0, TAU); ctx.stroke();
  ctx.globalAlpha *= 0.5;
  ctx.beginPath(); ctx.ellipse(e.x, gy, e.r * 0.7, e.r * 0.28, 0, 0, TAU); ctx.stroke();
  ctx.restore();
}
