'use strict';

// Printed pieces pivot about the collision centre. Cache only constant paths
// through Sketch.path, and animate their transforms from simulation time.
const BOSS_FORMS = (() => {
  const { path, dot, pose } = Sketch;
  const ink = '#231e29', blue = '#205568', sea = '#37878a', foam = '#99d5bc';
  const white = '#fff8df', paper = '#f3d6a0', gold = '#ffc148', red = '#db4931';
  const sides = [-1, 1];
  const paint = (e, color) => e.flash > 0 ? '#fff' : color;
  const fire = e => e.rage ? '#ff6536' : gold;
  const opening = e => Math.max(e.mouthOpen || 0, e.state === 'atk' ? 0.28 : 0);

  // Mirrored pieces point to the right. Rotate relative to their hinge.
  function hinge(g, side, x, y, angle) {
    pose(g, side * x, y, side * angle);
    g.scale(side, 1);
  }
  function eyes(g, e, x, y, glow = white) {
    for (const s of sides) {
      hinge(g, s, x, y, -0.22 - opening(e) * 0.28);
      dot(g, 0, 0, 9, 11);
      dot(g, 0, 1, 5, 7, e.rage ? '#ff7743' : glow);
      dot(g, -2, -1, 1.7, 2.2, white);
      path(g, 'M-10 -5L11 -7', null, 3.8);
      g.restore();
    }
  }
  function wax(g, x, y, size, color = red) {
    pose(g, x, y, -0.14);
    g.scale(size, size);
    path(g, 'M-10 -4Q-7 -12 0 -9Q8 -11 10 -2Q12 5 5 9Q-2 13 -9 7Q-12 2 -10 -4Z', color, 2.4);
    path(g, 'M-6 -3L0 3L6 -3M-4 5L-2 3M4 5L2 3', null, 1.9, white);
    g.restore();
  }

  // Duodeno: a brass measuring tape worms out from under a curling page.
  function worm(g, e) {
    const t = e.anim * (e.rage ? 10 : 7), open = opening(e);
    for (let i = 3; i >= 1; i--) {
      const a = t - i * 0.85;
      pose(g, 9 * Math.sin(a), i * 12 + 2 * Math.cos(a), Math.sin(a) * 0.14);
      g.scale(1 - 0.11 * i, 1);
      path(g, 'M-33 -16L34 -18L31 0Q28 15 -23 11L-33 4Z', paint(e, i === 2 ? '#ed8d40' : gold), 3.8);
      path(g, 'M-26 3Q-3 11 29 2L24 8Q0 15 -23 10Z', '#a9472a');
      path(g, 'M-24 -3v5M-16 -4v9M-8 -2v4M0 -4v10M8 -3v5M16 -5v9M24 -4v5', null, 1.9);
      g.restore();
    }
    pose(g, Math.sin(t) * 4, -13 + Math.cos(t) * 2, Math.sin(t) * 0.09);
    for (const s of sides) {
      hinge(g, s, 20, -23, 0.13 * Math.cos(t));
      path(g, 'M0 0Q-3 -11 14 -20', null, 4);
      dot(g, 13, -20, 6, 6); dot(g, 12, -21, 3.6, 3.6, red);
      g.restore();
    }
    path(g, 'M-37 5Q-43 -28 -14 -32C5 -39 29 -29 36 -10Q46 18 19 27L-12 29Q-33 26 -37 5Z', paint(e, '#e57739'), 4.2);
    path(g, 'M-33 -10Q-13 -33 5 -13Q27 -28 34 -5L31 10Q22 20 1 15Q-24 21 -33 7Z', paper, 2.6);
    path(g, 'M-20 -23L-9 -26M-6 -28L1 -28', null, 2.8, white);
    eyes(g, e, 18, -4, foam);
    pose(g, 1, 14, -0.09);
    g.scale(1 + open * 0.22, 1 + open * 0.33);
    dot(g, 0, 0, 17, 14); dot(g, 0, 0, 13, 11, fire(e));
    dot(g, 0, 1, 8 + open * 3, 6 + open * 3);
    path(g, 'M-7 -6L-5 -1L-1 -6M1 -6L4 -2L7 -6', white);
    g.restore();
    g.restore();
  }

  // Larvato: two perforated stamps and a pair of swallowtail ribbons.
  function fly(g, e) {
    const t = e.anim, flap = Math.sin(t * (e.rage ? 19 : 15));
    const open = opening(e);
    for (const s of sides) {
      hinge(g, s, 12, 9, 0.21 * flap + open * 0.2);
      path(g, 'M0 0L31 -6Q52 14 33 23L26 21L32 41Q4 29 0 0Z', '#ca5c38', 3.4);
      path(g, 'M11 7L31 14L24 23Z', gold, 2);
      g.restore();
      hinge(g, s, 11, -4, flap * 0.34 - 0.22 * open);
      path(g, 'M0 3L7 -28Q16 -24 16 -35Q25 -30 26 -41Q35 -36 37 -47Q46 -43 48 -53L57 -54L61 -46Q53 -39 63 -36Q55 -26 64 -23Q55 -14 62 -10L57 -1L23 12Z', paint(e, white), 3);
      path(g, 'M9 1L15 -22L51 -43L55 -10L30 4Z', sea, 2.3);
      path(g, 'M13 -2L29 -22L35 -17L50 -27L51 -14L28 0Z', blue);
      dot(g, 38, -23, 8, 9, ink, 0.3);
      dot(g, 38, -24, 5, 6, gold, 0.3);
      path(g, 'M12 1L52 -12M32 2L51 -5', null, 1.6, white);
      g.restore();
    }
    pose(g, 0, 2 * flap, 0.05 * Math.sin(t * 6));
    path(g, 'M-20 2Q-21 29 1 40Q21 29 20 0Z', gold, 3.5);
    path(g, 'M-17 16L0 24L16 14L13 23L0 31L-14 23Z', ink);
    path(g, 'M-11 -25Q-16 -48 -30 -44M10 -24Q15 -46 27 -47', null, 4.3);
    path(g, 'M-31 -15L-16 -32L-5 -28L0 -36L8 -28L18 -33L31 -12L27 7L3 20L-23 10Z', paint(e, '#443550'), 4);
    for (const s of sides) {
      hinge(g, s, 15, -8, 0.27);
      dot(g, 0, 0, 13, 16); dot(g, 0, 0, 10, 13, fire(e));
      dot(g, -3, 1, 5, 8); dot(g, -5, -4, 2.6, 3.5, white);
      g.restore();
    }
    dot(g, 0, 9, 5 + 5 * open, 6 + 6 * open);
    path(g, 'M-6 4L-2 13L0 4L3 12L7 3', white);
    g.restore();
  }

  // These three share the original blob form, but not the silhouette.
  function blob(g, e) {
    if (e.def.id === 'gluttono') return Sketch.gluttono(g, e);
    if (e.def.id === 'sanguino') return octopus(g, e);
    const t = e.anim, open = opening(e);
    // Chubbler's drop slot opens and the delivery flag snaps up.
    pose(g, 42, -9, 0.65 - open * 0.9 + Math.sin(t * 4) * 0.12);
    path(g, 'M0 0L0 -40', null, 5);
    path(g, 'M-2 -43L22 -44L16 -35L22 -26L0 -25Z', red, 3);
    g.restore();
    path(g, 'M-44 31L-40 49L-22 48L-19 34M21 30L27 49L42 47L44 29', blue, 4);
    path(g, 'M-48 31L-46 -14Q-46 -50 -5 -51Q40 -56 46 -17L48 35Q27 47 -33 41Z', paint(e, sea), 4.4);
    path(g, 'M-43 -13Q-32 -59 8 -45L-11 -41L-22 -35L-27 -17Z', foam);
    path(g, 'M-42 18L-36 37L39 36L42 22L0 26Z', blue);
    path(g, 'M-45 2L45 -1L42 24L-42 30Z', ink, 3);
    path(g, 'M-38 28L-31 13L-25 26L-17 18L-8 26L10 25L15 16L21 25L29 12L35 22Z', white, 2);
    pose(g, 0, -open * 13 + Math.sin(t * 4) * 2, -0.04);
    path(g, 'M-38 1L-30 18L-21 4L-12 12L-6 2L4 13L14 3L23 16L28 6L35 10L38 0Z', paper, 2.6);
    path(g, 'M-52 -6L-43 -13L44 -12L52 -9L49 3L-51 5Z', paint(e, '#487e67'), 3.9);
    path(g, 'M-45 -3L-26 -4M24 -4L43 -5', null, 2, foam);
    dot(g, 0, -19, 22, 22); dot(g, 0, -19, 18, 18, fire(e));
    dot(g, 0, -19, 14, 14, white); dot(g, -1, -17, 7, 9 + open * 3);
    dot(g, -3, -21, 3, 3, white);
    path(g, 'M-24 -39L-1 -29L24 -42', null, 5);
    g.restore();
    wax(g, 1, 32, 0.87);
  }

  // Osseo is lashed to a crescent of driftwood and a broken ship's wheel.
  function skull(g, e) {
    const t = e.anim, open = opening(e);
    pose(g, 0, -4, 0.2 * t + open * 0.65);
    dot(g, 0, 0, 44, 44); dot(g, 0, 0, 40, 40, '#ab6339');
    dot(g, 0, 0, 35, 35);
    for (let i = 0; i < 8; i++) {
      g.rotate(TAU / 8);
      path(g, 'M-5 -36L-4 -48L-6 -53L-3 -58L4 -58L6 -53L4 -48L5 -36Z', gold, 2.9);
    }
    g.restore();
    pose(g, 0, Math.sin(t * 5) * 2, -0.07);
    path(g, 'M-23 12L-16 35L20 35L24 8Z', ink, 3);
    pose(g, 0, 28 + open * 11, 0.03);
    path(g, 'M-25 -6L-18 -9L-14 -3L-6 -7L-1 -3L6 -7L11 -3L18 -8L24 -4L20 8L-7 13L-21 9Z', paint(e, paper), 3.4);
    path(g, 'M-9 -4L-9 5M5 -5L6 2M15 -3L16 1', null, 2);
    g.restore();
    path(g, 'M-33 9Q-45 -28 -16 -39L-3 -41L-7 -31L5 -40Q42 -34 34 -2L38 7L28 14L18 13L16 21L-16 22L-23 14Z', paint(e, white), 4);
    path(g, 'M-32 -7L-27 7L-21 4L-16 16L-8 18L-14 10L-17 -5ZM-4 -37L2 -25L-7 -19', '#a2b7aa');
    path(g, 'M-4 -35L1 -25L-7 -20L-5 -16M-8 16L-8 22M3 14L3 20', null, 2);
    for (const s of sides) {
      hinge(g, s, 17, -5, -0.28 - open * 0.26);
      path(g, 'M-13 -7L12 -10Q16 10 2 12Q-12 11 -13 -7Z', ink, 2);
      dot(g, -2, 1, 4.3, 6.4, e.rage ? red : '#57cfcd');
      dot(g, -3, -1, 1.9, 2.6, white);
      g.restore();
    }
    path(g, 'M0 3L6 11L-5 11Z', ink);
    path(g, 'M-41 -15L-38 -33Q-6 -55 36 -34L41 -19L8 -25L-16 -23Z', paint(e, blue), 3);
    path(g, 'M-36 -23L-24 -29M24 -27L32 -25', null, 2, foam);
    wax(g, 1, -33, 0.93);
    g.restore();
  }

  // Mortuum carries a working lighthouse lens inside an oilskin hood.
  function reaper(g, e) {
    const t = e.anim, open = opening(e);
    for (const s of sides) {
      hinge(g, s, 21, 5, Math.sin(t * 5 + s) * 0.17 - open * 0.4);
      path(g, 'M-5 1Q15 -12 23 11L35 30L22 25L28 38L-4 29Z', blue, 3.6);
      path(g, 'M7 8L18 21L12 20L16 29', null, 2, sea);
      g.restore();
    }
    path(g, 'M-35 8L-22 -21L23 -21L33 15L43 38L26 32L27 43L8 36L-1 46L-19 35L-33 41Z', paint(e, '#343452'), 4);
    path(g, 'M-26 9L-11 22L-15 33L-1 39L11 28L20 14L22 32L33 34L19 4Z', ink);
    path(g, 'M-24 12L-6 27L22 11M-29 21L-20 27', null, 2.3, foam);
    pose(g, 0, -3 * open + 1.8 * Math.sin(t * 4), -0.04);
    path(g, 'M-39 1L-30 -32L-11 -47L21 -48L35 -27L40 5Q5 24 -39 1Z', paint(e, blue), 4);
    path(g, 'M-33 -5L-24 -26L-14 -17L3 -29L22 -25L34 -2Q4 19 -33 -5Z', ink, 2);
    path(g, 'M-25 -11L-8 -7L-12 -2L-22 -3ZM9 -7L26 -12L20 -1L12 -2Z', fire(e));
    path(g, 'M-22 -27L-21 -48L22 -46L23 -25Z', gold, 3.2);
    path(g, 'M-12 -26L-9 -45L8 -47L10 -26Z', open ? white : '#fff199', 2);
    path(g, 'M-31 -47L-1 -60L29 -45L-4 -42Z', red, 3.3);
    path(g, 'M-29 -28L-6 -23L27 -27M-2 -60L-1 -65', null, 4);
    g.restore();
    // The attack lane itself is projected in world space by drawBossByDef.
    dot(g, 0, 15, 12 + open * 3, 12 + open * 3);
    dot(g, 0, 15, 9 + open * 2, 9 + open * 2, open ? '#cf8ddb' : gold);
    dot(g, -1, 13, 3 + open * 4, 4 + open * 4, white);
  }

  // Utero: two folded envelopes pulse along the centre crease.
  function heart(g, e) {
    const t = e.anim * (e.rage ? 10 : 6), open = opening(e);
    const beat = Math.pow(Math.max(0, Math.sin(t)), 4);
    for (const s of sides) {
      hinge(g, s, 11, -22, 0.08 * Math.sin(t + s) - open * 0.2);
      path(g, 'M-6 1L-5 -28L6 -36L22 -28L16 -25L15 -16L6 -20L11 0Z', '#893844', 3.3);
      path(g, 'M-4 -19L6 -27L16 -22', null, 2, '#fa8061');
      g.restore();
    }
    g.scale(1 + 0.08 * beat, 1 + 0.1 * beat);
    for (const s of sides) {
      hinge(g, s, 0, 0, -open * 0.09);
      path(g, 'M0 -22L13 -39L36 -37L49 -19L44 8L0 49Z', paint(e, s > 0 ? '#c53d43' : '#ec654d'), 4);
      path(g, 'M0 -20L34 -33L22 -9Z', '#ff9273');
      path(g, 'M0 45L0 8L42 -1Z', '#a42e43');
      path(g, 'M1 -21L21 -9L43 -17M3 13L22 -9L38 4L2 45', null, 2.1);
      path(g, 'M4 34L15 21M25 -30L33 -31L39 -23', null, 2.5, paper);
      path(g, 'M3 3L44 -7L43 4L9 13Z', paper, 2);
      g.restore();
    }
    wax(g, 0, 6, 1.38 + open * 0.32, open ? fire(e) : '#913042');
    if (beat > 0.4) path(g, 'M-51 -29L-59 -34M49 -32L58 -40M4 -52L4 -60', null, 3, red);
  }

  // Sanguino: three ink wells and a skirt of curling rubber stamps.
  function octopus(g, e) {
    const t = e.anim * (e.rage ? 8 : 5), open = opening(e);
    for (const s of sides) {
      for (let i = 0; i < 3; i++) {
        hinge(g, s, 6 + i * 12, 14 - i * 6, 0.13 * Math.sin(t + i * 2 + s) - 0.56 * i - open * 0.17);
        path(g, 'M-9 -5Q-13 21 3 30Q21 40 24 20Q14 30 11 16L8 -3Z', paint(e, '#b33a44'), 3);
        path(g, 'M-4 9Q-1 27 13 30', null, 2.5, '#ff9c6f');
        dot(g, 4, 17, 2, 2, paper);
        g.restore();
      }
    }
    pose(g, 0, -3 - 4 * open, 0.05 * Math.sin(t));
    path(g, 'M-43 0Q-42 -48 -10 -45L2 -50L10 -44Q42 -43 44 1L37 16L8 24L-29 19Z', paint(e, '#dd4e43'), 4.4);
    path(g, 'M-33 -22Q-26 -38 -14 -37M31 -26L35 -16', null, 3, '#ffad72');
    path(g, 'M-41 -7L-26 -23L-12 -14L0 -31L13 -15L27 -21L43 -5L38 6L-34 11Z', '#8f3443');
    for (const s of [-1, 0, 1]) {
      pose(g, 25 * s, s ? -5 : -19, -0.32 * s);
      dot(g, 0, 0, 14, 14); dot(g, 0, 0, 11, 11, s ? white : fire(e));
      dot(g, -2 * s, 1, 5, 8); dot(g, -2 * s - 2, -2, 2.4, 2.4, white);
      g.restore();
    }
    dot(g, 0, 13, 16 + open * 6, 10 + open * 9);
    path(g, 'M-13 7L-8 15L-4 6L3 12L8 5L13 8', white);
    path(g, 'M-7 19Q-4 12 8 19Q2 23 -7 19Z', '#ee7961');
    g.restore();
  }

  function infernus(g, e) {
    const t = e.anim, open = opening(e);
    for (const s of sides) {
      hinge(g, s, 30, -22, 0.09 * Math.sin(t * 5) + 0.12 * open);
      path(g, 'M-12 -5L13 -13L19 -34Q32 -13 20 2L0 13Z', paper, 4);
      path(g, 'M13 -11L25 -7M7 -10L15 5', null, 2.4, '#a26d50');
      g.restore();
    }
    pose(g, 0, -26, Math.sin(t * 9) * 0.08);
    g.scale(1, 0.87 + 0.09 * Math.sin(t * 17) + 0.28 * open);
    path(g, 'M-21 3L-25 -23L-14 -15Q-10 -21 -14 -36L3 -26L14 -41L15 -21L25 -28L20 1Z', red, 3);
    path(g, 'M-13 -3L-9 -18L0 -11L8 -28L13 -5Z', gold);
    g.restore();
    path(g, 'M-39 -21L-24 -37L25 -35L42 -21L47 21L36 44L-36 45L-47 24Z', paint(e, '#873440'), 4);
    path(g, 'M-43 -21L-17 -35L32 -30L44 -15L6 -26Z', '#ee683b');
    path(g, 'M-38 -16L-4 -6L-13 4L-31 0ZM6 -7L39 -17L29 0L14 2Z', gold, 3);
    path(g, 'M-23 -7L-16 -5M20 -7L28 -10', null, 3.2);
    pose(g, 0, 20, -0.05);
    g.scale(1, 0.8 + 0.36 * open);
    path(g, 'M-37 -9L2 -14L37 -10L32 17L-31 16Z', ink, 4);
    path(g, 'M-32 10L-30 -2L-21 6L-9 -8L-6 3L10 -10L12 4L21 -1L27 7L32 0L30 13L-30 13Z', red);
    path(g, 'M-18 12L-5 5L0 10L16 0L14 12Z', '#ffde6c');
    path(g, 'M-31 -8L-24 4L-17 -10L-7 -3L0 -12L8 -4L16 -10L24 2L31 -8Z', paper);
    for (const x of [-18, 0, 18]) dot(g, x, 13, 2, 2, gold);
    g.restore();
    path(g, 'M-36 35L-27 38M24 38L33 36', null, 2.7, '#e66f4c');
  }

  function angel(g, e) {
    const t = e.anim, open = opening(e);
    for (const s of sides) {
      hinge(g, s, 16, -4, 0.21 * Math.sin(t * 5) - open * 0.36);
      path(g, 'M-3 -11L23 -15L60 -44Q61 -22 42 -13L55 -16Q53 -3 32 0L47 1Q39 14 20 10L26 18L3 16Z', paint(e, white), 3.5);
      path(g, 'M1 3L35 -9L26 0L36 -1L20 7L4 8Z', '#86bdbc');
      path(g, 'M5 -1L41 -22M15 -3L33 -10M28 -15L31 -22', null, 2, '#806e61');
      g.restore();
      hinge(g, s, 7, 16, 0.13 * Math.cos(t * 5 + s));
      path(g, 'M-4 -10L12 -4L25 27L11 21L2 36L-7 11Z', paint(e, sea), 3);
      path(g, 'M3 3L8 19L16 16', null, 2, foam);
      g.restore();
    }
    pose(g, 0, -3 + Math.sin(t * 5) * 2);
    path(g, 'M-36 -12L-15 -38L5 -43L28 -30L36 -6L21 24L0 35L-27 19Z', paint(e, white), 3.8);
    path(g, 'M-34 -7L0 16L33 -7L21 22L0 32L-24 19Z', paper, 2.1);
    path(g, 'M-32 -21L-3 -9L28 -22L17 -3L0 6L-17 -3Z', blue, 2.6);
    path(g, 'M-20 -13L-6 -8L-11 -4L-20 -9ZM20 -14L7 -9L11 -4L19 -9Z', fire(e));
    path(g, 'M-9 -27L0 -41L8 -27L0 -16Z', gold, 2.4);
    wax(g, 0, 16, 0.9 + open * 0.38);
    pose(g, 0, -49 - open * 6, 0.13 * Math.cos(t * 3));
    const ring = 'M-27 0C-27 -12 27 -12 27 0S-27 12 -27 0Z';
    path(g, ring, null, 8);
    path(g, ring, null, 4.3, gold);
    g.restore();
    g.restore();
  }

  function crown(g, e, size) {
    pose(g, 0, 0, -0.06 + 0.07 * Math.sin(e.anim * 4));
    g.scale(size, size);
    path(g, 'M-28 -1L-35 -28L-16 -15L0 -36L14 -16L34 -28L28 0Z', paint(e, fire(e)), 3.8);
    path(g, 'M-23 -6L-26 -14L-16 -9L1 -24L11 -8L26 -15L22 -5Z', '#e98937');
    path(g, 'M-29 -4L27 -5L29 2L-29 3Z', gold, 2.5);
    path(g, 'M-7 -11L0 -22L7 -11L0 -4Z', red, 2.2);
    path(g, 'M-20 -8L-14 -8M11 -8L18 -8', null, 2.4, white);
    g.restore();
  }
  function idol(g, e) {
    const t = e.anim, open = opening(e);
    // A gilt seal with a rotating brass dentil edge and two ribbon tails.
    pose(g, 0, -2, t * 0.23 + open * 0.32);
    for (let i = 0; i < 12; i++) {
      g.rotate(TAU / 12);
      path(g, 'M-10 -39L-11 -49L0 -55L10 -50L11 -38Z', i % 2 ? gold : '#cc863b', 3);
    }
    g.restore();
    dot(g, 0, 0, 46, 46); dot(g, 0, 0, 42, 42, paint(e, gold));
    dot(g, 0, 0, 36, 36); dot(g, 0, 0, 33, 33, '#bd6235');
    path(g, 'M-31 -9L-24 -19L0 -24L25 -17L32 -9L25 8L1 25L-23 10Z', paint(e, paper), 3);
    path(g, 'M-26 6L1 -4L28 5L1 23Z', gold, 2.6);
    eyes(g, e, 15, -5, fire(e));
    dot(g, 0, 11, 9 + open * 8, 5 + open * 7);
    path(g, 'M-6 9L5 9L4 13L-6 13Z', white);
    for (const s of sides) {
      hinge(g, s, 22, 26, 0.13 * Math.sin(t * 6 + s) - 0.32 * open);
      path(g, 'M-10 2L7 -6L23 24L7 19L3 31Z', red, 3);
      path(g, 'M-4 4L5 12L9 4', null, 2.2, gold);
      g.restore();
    }
    g.translate(0, -30 - open * 3);
    crown(g, e, 1);
  }

  function shadow(g, e) {
    const t = e.anim, open = opening(e);
    pose(g, 27, -12, Math.sin(t * 5) * 0.21 - open * 0.18);
    path(g, 'M-5 -9Q23 -8 17 -29Q0 -31 2 -51Q20 -50 25 -39Q36 -56 51 -54Q47 -30 30 -28Q40 17 0 26Z', paint(e, blue), 4);
    path(g, 'M7 -45L24 -34L39 -46M29 -19L29 -8', null, 2.4, foam);
    g.restore();
    pose(g, -4, 2 * Math.sin(t * 3), 0.07 * Math.sin(t * 4));
    path(g, 'M-47 -3Q-41 -45 -3 -41L14 -45L9 -36Q43 -27 45 10Q43 38 16 43L-13 37L-26 44L-25 33Q-53 25 -47 -3Z', paint(e, '#39344e'), 4.5);
    path(g, 'M-44 4Q-21 26 38 0L38 17L16 32L-5 28L-29 30L-43 17Z', ink);
    path(g, 'M-39 10Q1 23 32 6L16 19L-4 17L-20 20Z', '#7c90aa');
    path(g, 'M-38 -13Q-25 -33 -10 -34M-30 -13L-21 -21', null, 2.8, '#8395ba');
    eyes(g, e, 20, -6, foam);
    for (const s of sides) {
      hinge(g, s, 28, 15, 0.2 * Math.cos(t * 4 + s) - open * 0.56);
      path(g, 'M-6 0Q8 4 29 15Q6 28 -11 9', paint(e, blue), 3.4);
      path(g, 'M-2 6L13 14', null, 2.5, sea);
      g.restore();
    }
    if (open > 0) {
      pose(g, 0, 14);
      g.scale(1, 0.35 + open);
      path(g, 'M-21 -2Q-4 -19 20 -7Q-3 9 -21 -2Z', ink, 3);
      path(g, 'M-17 -4L-12 2L-7 -8L1 -2L4 -8L9 -3L14 -8', white);
      g.restore();
    }
    g.restore();
  }

  function dodo(g, e) {
    const t = e.anim, open = opening(e);
    // A mantle of returned envelopes. Keep Dodo's antenna and walking boots.
    for (const s of sides) {
      hinge(g, s, 17, 1, 0.12 * Math.sin(t * 5 + s) - open * 0.35);
      path(g, 'M-16 -7Q16 -21 33 4L49 30L32 28L37 43L11 32L-17 38Z', paint(e, '#ad3840'), 4);
      path(g, 'M-6 28L5 4L28 14L21 35Z', paper, 2.6);
      path(g, 'M5 5L10 24L28 14M28 6L35 19', null, 2.2);
      g.restore();
    }
    pose(g, 0, 9);
    g.scale(1.77, 1.77);
    drawDodo(g, 0, 0, {
      time: t, walk: t * 8, moving: e.z > 0 || Math.abs(e.vx) > 10,
      aimX: 0, aimY: 0.4, hurtFlash: e.flash > 0, headColor: white,
      eyeColor: e.rage ? red : '#8e1b12', brow: true,
    });
    g.restore();
    pose(g, -12, -39 - 4 * open + Math.sin(t * 3) * 2, -0.15);
    crown(g, e, 0.82);
    g.restore();
    wax(g, 1, 24, 0.87 + 0.16 * open);
  }

  function dumate(g, e) {
    drawDumateBody(g, e.r, e.anim, {
      flash: e.flash > 0, rage: e.rage, mouthOpen: opening(e),
    });
  }

  return { blob, worm, fly, skull, reaper, heart, demon: infernus, angel, idol, shadow, dodo, dumate };
})();

// Shared by combat, the offer, execution scene and codex. A blue return stub
// with pin-feed holes, an offset carbon copy and a lifting corner.
function drawDumateBody(g, r, t, o = {}) {
  const { pose, path, dot } = Sketch;
  const ink = '#211e36', white = '#fff8df', open = o.mouthOpen || 0;
  pose(g, 0, 0, -0.08 + Math.sin(t * 1.7) * 0.05);
  g.scale(r / 60, r / 60);
  pose(g, 5, 4, 0.13 + open * 0.1);
  path(g, 'M-53 -41Q-53 -52 -40 -52L46 -50L50 38L37 48L-53 49Z', '#45479c', 4, ink);
  path(g, 'M-39 43L25 41M43 -28L44 18', null, 2, '#b8d0ff');
  g.restore();
  path(g, 'M-55 -29Q-56 -54 -34 -55L31 -54Q52 -54 54 -32L55 26L24 54L-32 53Q-55 51 -55 30Z',
    o.flash ? '#fff' : '#8f9df5', 5, ink);
  path(g, 'M-51 25L-40 34L32 29L45 0L51 -28L52 25L22 51L-31 49Q-49 47 -51 25Z', '#6872d7');
  path(g, 'M-38 -46L26 -47M-36 -41L2 -42', null, 2.5, '#e6f6ff');
  for (const x of [-45, 44]) {
    for (let i = 0; i < 5; i++) dot(g, x, -31 + i * 13, 2.6, 3, '#3f428c');
  }
  path(g, 'M-38 -31V29M37 -32L38 20', null, 1.4, '#5559ae');
  const eye = o.rage ? '#cc393a' : ink;
  dot(g, -16, -10, 6, 8, eye); dot(g, 17, -13, 6, 8, eye);
  dot(g, -18, -13, 2, 2.5, white); dot(g, 15, -16, 2, 2.5, white);
  if (open > 0.05) {
    pose(g, 0, 15, -0.12);
    g.scale(1 + 0.18 * open, 0.54 + 0.66 * open);
    path(g, 'M-23 -10Q-4 -4 22 -13Q19 16 0 16Q-17 17 -23 -10Z', ink, 2, ink);
    path(g, 'M-10 10Q-4 2 9 11Q-1 17 -10 10Z', '#cb85b4');
    g.restore();
  } else {
    path(g, 'M-31 2L-26 10Q-5 32 24 18', null, 7.4, ink);
  }
  path(g, 'M22 53Q30 44 21 29Q45 34 54 25L26 54Z', '#e6f1ff', 3.5, ink);
  path(g, 'M-31 39L-17 39L-11 36L-8 41L-3 38L10 39', null, 2.5, white);
  g.restore();
}
