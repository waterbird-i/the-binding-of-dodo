'use strict';
// The margins of an old picture book. All actor poses are in local units,
// relative to the original collision circle. Cache only constant pen strokes.
const Sketch = (() => {
  const ink = '#231e29', white = '#fff8df', red = '#dc4931';
  const lines = new Map();
  function path(g, d, fill, weight = 0, color = ink) {
    let line = lines.get(d);
    if (!line) { line = new Path2D(d); lines.set(d, line); }
    if (fill) { g.fillStyle = fill; g.fill(line); }
    if (weight) { g.lineWidth = weight; g.strokeStyle = color; g.stroke(line); }
  }
  function dot(g,x,y,rx,ry,color = ink,tilt = 0) {
    g.beginPath(); g.ellipse(x,y,rx,ry,tilt,0,TAU);
    g.fillStyle = color; g.fill();
  }
  function pose(g,x,y,angle = 0) {
    g.save();
    g.lineCap = g.lineJoin = 'round';
    g.translate(x,y);
    if (angle) g.rotate(angle);
  }
  function shadow(g,x,y,size) {
    dot(g,x,y,size,size * 0.29,'rgba(54,35,37,.19)',-0.04);
    dot(g,x-1,y,size * 0.7,size * 0.17,'rgba(54,35,37,.21)');
  }

  // A little dog-eared scrap with one oversized tooth. It stops sniffing
  // and opens its mouth as soon as the chase accelerates.
  function snap(g,e) {
    const t = e.anim * (e.awake ? 15 : 7);
    const stride = Math.sin(t);
    const coat = e.flash > 0 ? white : '#ed7446';
    pose(g,e.x,e.y);
    shadow(g,1,20,17);
    if (G.player.x > e.x) g.scale(-1,1);
    for (const s of [-1,1]) {
      pose(g,5+s*6,7,s*stride*0.77);
      path(g,'M0 0Q5 7 0 11L-5 12',null,3.6);
      g.restore();
    }
    g.translate(0,-2 - Math.abs(stride) * 3);
    g.rotate(0.08 * stride);
    path(g,'M10 1Q21 4 22 -6L24 -1 27 -5Q25 10 12 10Z',coat,2.3);
    path(g,'M-16 -9L10 -3Q21 2 12 11L-15 10L-6 4Z',ink,2);
    path(g,'M-21 13L-17 3L-13 9L-7 1L-4 8L3 4L8 9Z',white,1.9);
    path(g,'M-21 13Q-2 13 15 10L15 2Q-1 5 -21 13Z',coat,2.5);
    pose(g,11,1,e.awake ? 0.06 + stride * 0.12 : -0.36);
    path(g,'M-30 -16L-26 -3L-21 -10L-17 -1L-12 -6L-10 -2L-4 -9Z',white,2);
    path(g,'M-33 -17Q-17 -21 -10 -16L-6 -24L1 -13L6 -9L4 6Q-7 -9 -33 -17Z',coat,2.8);
    path(g,'M-6 -20L-4 -11L-9 -14ZM-2 -9L5 -8L3 3Z','#ab3929');
    path(g,'M-18 -15Q-9 -17 -6 -10Q-14 -6 -18 -15',white,1.8);
    dot(g,-14,-13,1.8,2.6);
    path(g,'M-19 -14L-6 -10',null,1.5);
    path(g,'M-4 -6l-1 2M-1 -5l-1 3M-23 -16l-4 1',null,1.15);
    dot(g,-32,-16,3,2.7);
    g.restore();
    if (e.awake) path(g,'M-19 9Q-19 14 -21 16Q-23 11 -19 9','#63b3aa',1);
    g.restore();
  }

  function frog(g,e) {
    const z = e.z || 0;
    const crouch = z ? 0 : clamp(1 - e.hopCd / 0.22,0,1);
    const fold = (e.squash || 0) + crouch;
    const back = e.flash > 0 ? white : '#a3b452';
    pose(g,e.x,e.y);
    shadow(g,0,13,17 - Math.min(z/5,9));
    g.translate(0,14-z);
    for (const side of [-1,1]) {
      pose(g,side*7,-7 + fold*2);
      g.scale(side,1);
      g.rotate(z ? 0.67 : fold * 0.17);
      path(g,'M-2 -4Q20 -16 9 0L5 4L12 6L0 6L6 -2L0 0Z',back,2.4);
      g.restore();
    }
    g.scale(1+fold*0.15,1-fold*0.34+(z ? 0.2 : 0));
    path(g,'M-12 -6L-16 -15L-9 -17L-14 -24L-6 -25L0 -22L13 -26L12 -14L16 -12L7 -4Z','#526652',2.6);
    path(g,'M-15 -13L0 -9L15 -13L9 -5L-1 -2L-12 -6Z',back,2.2);
    path(g,'M-11 -9L-2 -6L7 -7L-2 -4Z','#e6dc86');
    path(g,'M-16 -17L-13 -31L0 -26L10 -33L16 -20Q1 -10 -16 -17Z',back,2.7);
    path(g,'M-11 -28L-7 -21L3 -23M-14 -16L-1 -12L14 -18',null,1.4);
    dot(g,-2,-20,9,5.3,ink,-0.12);
    dot(g,-2,-20,6.6,4.4,crouch ? '#ff653d' : '#ffd584',-0.15);
    dot(g,-3,-20,1.8,4);
    dot(g,0,-22,1.2,1,white);
    if (crouch > 0.3) path(g,'M-18 -24l-5 -6M16 -27l3 -7',null,2.3,red);
    g.restore();
  }

  function moth(g,e) {
    const t = e.anim;
    pose(g,e.x,e.y);
    shadow(g,0,14,8);
    g.translate(0,Math.sin(t*11)*2);
    g.rotate(clamp(e.vx * 0.004,-0.3,0.3));
    for (const s of [-1,1]) {
      pose(g,2*s,-2);
      g.scale(s,1);
      g.rotate(0.06 + 0.68*Math.sin(t*33));
      path(g,'M0 0Q7 -15 17 -12L14 -3L10 -3L12 2Q6 5 0 0Z','#f7c867',2.1);
      path(g,'M1 0L13 -8L9 -3L6 -3L8 -1Z','#b85f37');
      g.restore();
    }
    path(g,'M-6 3Q-10 -3 -2 -9Q3 -7 7 0Q8 5 0 9Z',e.flash > 0 ? white : ink,2);
    path(g,'M-4 -4Q-3 -10 -9 -10M2 -5Q4 -12 7 -10',null,1.6);
    dot(g,-3,0,1.8,2.5,'#ff895b',-0.4);
    dot(g,2,0,1.5,2.5,'#ffbc72',0.4);
    g.restore();
  }

  // Gluttono is a dog-eared book that has already swallowed half the story.
  // The covers hinge apart on a spit. A bookmark counts its remaining hops.
  function gluttono(g,e) {
    const t = e.anim, cover = e.flash > 0 ? white : (e.rage ? '#ef4730' : '#bd4534');
    const lift = e.mouthOpen * 9 + Math.sin(t*4)*2;
    pose(g,0,0,Math.sin(t*3.5)*0.035);
    for (const side of [-1,1]) {
      pose(g,side*33,24,Math.sin(t*6)*0.1*side);
      g.scale(side,1);
      path(g,'M0 0Q-7 20 0 22Q25 24 14 13L7 11L7 0Z',ink,3);
      path(g,'M2 17L12 16',null,1.8,'#a4937b');
      g.restore();
    }
    path(g,'M-50 -15Q-44 -46 -19 -53L43 -30L47 26Q18 44 -44 26Z',ink,4.3);
    path(g,'M-30 20Q-7 1 20 16Q35 18 34 28L-35 29Z','#ae3f41');
    path(g,'M-9 16Q2 17 4 22',null,2);
    path(g,'M-45 22L-40 5L-30 17L-25 11L-21 21L16 22L24 8L28 17L38 2L43 23Z',white,3);
    path(g,'M-49 12Q-3 31 47 12L47 28Q4 45 -47 26Z','#eec58d',3.4);
    path(g,'M-43 19L-21 25M-35 24L-8 29M4 28Q33 25 40 21',null,1.4,'#91552d');
    path(g,'M-53 24Q-15 39 51 22L48 33Q7 49 -51 31Z',cover,3.3);
    pose(g,4,26,0.13*Math.sin(t*6));
    path(g,'M-10 0L8 -1L8 26L-1 19L-9 25Z','#257d7e',2.5);
    if (e.atk === 'hop3') {
      for (let i=0; i<e.hops; i++) dot(g,-5+i*3.1,7,1.15,3,white);
    } else path(g,'M-4 6l4 5 4 -5',null,1.8,white);
    g.restore();
    g.translate(0,-lift);
    g.rotate(-0.05 - 0.045*e.mouthOpen);
    path(g,'M-46 -12L-34 5L-31 -10L-22 1L-17 -7L-12 9L-4 -6L9 -8L16 0L21 -11L30 7L40 -14Z',white,3.2);
    path(g,'M-49 -29Q-21 -40 -4 -26Q14 -39 46 -29L49 -12L6 -4L-7 -7L-45 -12Z','#f7dcaa',3.5);
    path(g,'M-42 -18L-16 -14M-33 -21L-19 -19M19 -14L43 -20M25 -12L38 -15',null,1.4,'#935332');
    path(g,'M-48 -26Q-58 -41 -42 -51L-31 -55L-27 -49Q-6 -54 2 -42Q24 -58 46 -47L54 -25Q16 -30 4 -15L-6 -14Q-21 -26 -48 -26Z',cover,4);
    path(g,'M-43 -46Q-20 -52 -4 -35M14 -39L38 -45L45 -35M-43 -36L-38 -40M-39 -34L-34 -38',null,1.7,'#fd965e');
    path(g,'M-15 -48L-26 -63L-8 -60L-4 -65L3 -49L-1 -38Z',white,2.6);
    path(g,'M-19 -59L-2 -45L-8 -59',null,1.3);
    path(g,'M-36 -38Q-44 -17 -27 -17Q-15 -17 -13 -28ZM12 -29Q17 -14 30 -19Q38 -22 33 -42Z',e.rage ? '#ffbe33' : white,3.5);
    dot(g,-23,-26,3.8,6); dot(g,22,-27,4.2,6);
    path(g,'M-42 -42Q-16 -27 -8 -26M8 -26L37 -46',null,4.6);
    if (e.rage) path(g,'M-53 -48l-9 -9M49 -52l6 -14M55 -44l12 -6',null,3.4,red);
    g.restore();
  }

  function tear(g,t) {
    pose(g,t.x,t.y);
    shadow(g,0,11,t.r * 0.72);
    g.rotate(Math.atan2(t.vy || 0,t.vx || 0));
    g.scale(t.r/6,t.r/6);
    path(g,'M-12 0C-4 -2 0 -10 5 -4C12 6 -3 9 -12 0Z',t.color || '#4bbac3',1.9,'#213341');
    dot(g,1,-2,2,1.45,white);
    g.restore();
  }
  function shot(g,s) {
    pose(g,s.x,s.y);
    shadow(g,0,11,s.r*0.72);
    dot(g,0,0,s.r+2,s.r+2,ink);
    dot(g,0,0,s.r+0.35,s.r+0.35,white);
    dot(g,0,0,s.r-1,s.r-1,'#e93122');
    g.scale(s.r/6,s.r/6);
    path(g,'M-2 0L0 -3L2 0L0 3Z',white);
    g.restore();
  }

  return { path, dot, pose, shadow, snap, frog, moth, gluttono, tear, shot };
})();
