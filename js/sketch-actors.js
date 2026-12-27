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

  // The inkwell's bladder fills over the 0.9 s wind-up. Its cork lifts and
  // its nozzle opens at the bullet origin. Gold fins mark the homing variant.
  function spitter(g,e) {
    const k = clamp(e.charge / 0.9,0,1), t = e.anim;
    const glaze = e.flash > 0 ? white : '#3e798a';
    const trim = e.homingShots ? '#ffbd4e' : '#ace4cb';
    pose(g,e.x,e.y);
    shadow(g,0,19,15);
    g.translate(0,Math.sin(t*6)*2.8*(1-k));
    for (const s of [-1,1]) {
      pose(g,s*11,-2);
      g.scale(s,1);
      g.rotate(0.4*Math.sin(t*20)+0.25*k);
      path(g,'M0 -2L12 -11L11 -3L7 -2L9 1L4 5L0 4Z',trim,2.3);
      path(g,'M0 1L8 -5',null,1.3);
      g.restore();
    }
    pose(g,0,-13-5*k,0.12*Math.sin(t*8));
    path(g,'M-6 1L-8 -9L5 -10L6 1Z','#dba966',2.3);
    path(g,'M-4 -8L-4 -6M2 -7L3 -5',null,1.4,'#7d4634');
    g.restore();
    g.scale(1+0.16*k,1+0.07*k);
    path(g,'M-6 -12L6 -13C9 -8 17 -7 15 5Q13 16 1 16C-17 17 -21 -2 -6 -12Z',glaze,2.7);
    path(g,'M-12 1Q-8 7 2 4Q9 2 13 -1Q13 13 2 14Q-11 15 -12 1Z',k>0.75 ? red : '#293658');
    path(g,'M-8 -16L8 -17L9 -12L-8 -11Z',trim,2);
    path(g,'M-12 -3Q-11 -6 -8 -7M11 0L10 2',null,2,white);
    dot(g,0,-4,8,7,ink);
    dot(g,0,-4,6.1,5.2,k>0.72 ? '#ffb455' : white);
    dot(g,e.eyeX,-4+e.eyeY,2.5,2.8);
    dot(g,e.eyeX-1,-5+e.eyeY,0.9,0.9,white);
    dot(g,0,7,5+3*k,3.3+4.8*k);
    dot(g,0,7,3.3+3*k,1.8+4.3*k,k ? red : trim);
    dot(g,0,7,2+2*k,1+3.4*k,k>0.86 ? white : ink);
    if (k>0.72) path(g,'M-10 -18l-4 -5M9 -20l4 -6M13 -16l5 -2',null,2.2,red);
    g.restore();
  }

  // A four-way cancelling stamp. Keep each brass nib exactly on its shot ray.
  function sentry(g,e) {
    const k = clamp(e.charge / 0.7,0,1);
    pose(g,e.x,e.y);
    shadow(g,0,17,21);
    path(g,'M-20 15L-14 -2L15 -2L20 15L14 18L-16 18Z','#4d4349',2.6);
    path(g,'M-16 13L-11 2L13 1L16 13Z','#daa25e',1.7);
    pose(g,0,0,e.spin);
    for (let i=0; i<4; i++) {
      pose(g,3*k,0);
      path(g,'M5 -7L15 -5L20 0L15 6L5 7L9 0Z',e.flash>0 ? white : '#e8b96e',2.3);
      path(g,'M9 0L18 0L13 4Z','#99513e');
      path(g,'M13 -4L13 4',null,1.6);
      if (k>0) {
        g.globalAlpha *= k;
        path(g,'M22 -3L26 0L22 3',null,2.4,red);
      }
      g.restore();
      g.rotate(Math.PI/2);
    }
    g.restore();
    path(g,'M-12 -6L-5 -13L7 -12L13 -4L11 7L3 12L-8 10L-13 3Z',e.flash>0 ? white : '#b84734',2.6);
    dot(g,0,0,9,8.5);
    dot(g,0,0,6+1.5*k,5+2*k,k>0 ? '#ff782e' : '#ecdba5');
    dot(g,0,0,2.5+2*k,4,k>0.78 ? white : ink);
    path(g,'M-9 -6L-6 -9',null,1.5,white);
    g.restore();
  }

  // Flying red wax bomb with a sparking fuse and perforated stamp wings.
  function boomfly(g,e) {
    const t = e.anim, flare = Math.sin(t*30);
    pose(g,e.x,e.y);
    shadow(g,0,15,11);
    g.translate(0,Math.sin(t*9)*1.7);
    g.rotate(clamp(e.vx*0.0018,-0.25,0.25));
    for (const s of [-1,1]) {
      pose(g,s*8,-2);
      g.scale(s,1);
      g.rotate(Math.sin(t*26)*0.53);
      path(g,'M0 0L10 -10L13 -8L12 -5L15 -4L13 -1L15 1L11 4L3 6Z',white,2);
      path(g,'M3 0L10 -5L11 0L4 3Z','#dba15b');
      g.restore();
    }
    path(g,'M-4 -8L-4 -14L3 -15L4 -9ZM-1 -13Q-1 -22 6 -19','#59565e',2.3);
    pose(g,6,-19,t*5);
    g.scale(1+flare*0.15,1+flare*0.15);
    path(g,'M0 -6L1 -2L5 -3L3 0L6 3L1 2L-1 6L-2 1L-6 0L-2 -2Z','#ffd454',1.4,red);
    g.restore();
    path(g,'M-12 1Q-13 -9 -4 -11Q8 -14 12 -3Q15 9 4 12Q-10 15 -12 1Z',e.flash>0 ? white : red,2.5);
    path(g,'M-9 4Q-2 10 10 2Q6 14 -5 10Z','#9a2c36');
    path(g,'M-7 -5L-4 -7',null,1.7,white);
    path(g,'M-6 -1L6 5M-5 6L5 -2',null,3.3);
    dot(g,0,2,2.1,2.1,flare>0 ? white : '#ffb03f');
    g.restore();
  }

  // A walking bundle of undelivered letters. At first death the loose sheets
  // fold back into a stack, visibly counting down to the second life.
  function globin(g,e) {
    const t = e.anim, step = Math.sin(t*10);
    const paper = e.flash>0 ? white : '#a5d4bc';
    pose(g,e.x,e.y);
    shadow(g,0,16,18);
    if (e.pile>0) {
      const k = clamp(1-e.pile/2.2,0,1);
      for (let i=0; i<3; i++) {
        const s = i-1;
        pose(g,s*(1-k)*9,10-i*(1+4*k),s*(0.52*(1-k)+0.06));
        path(g,'M-13 -4L13 -5L14 4L-12 5Z',i===1 ? white : paper,2);
        path(g,'M-12 -3L0 2L12 -4',null,1.3);
        g.restore();
      }
      dot(g,0,10-2*(1+4*k),3+k,3+k,red);
      g.beginPath();
      g.arc(0,0,19,-Math.PI/2,TAU*k-Math.PI/2);
      g.strokeStyle = '#ae4029'; g.lineWidth = 2.6; g.stroke();
      g.restore();
      return;
    }
    for (const s of [-1,1]) {
      pose(g,7*s,9,s*step*0.5);
      path(g,'M0 0L0 7L5 7',null,4);
      g.restore();
    }
    g.rotate(step*0.09);
    g.translate(0,-1.8*Math.abs(step));
    path(g,'M-14 -3L11 -7L15 8L3 13L-12 9Z','#638d83',2.4);
    path(g,'M-16 -2L13 -5L11 6L-12 8Z',white,2.3);
    path(g,'M-16 -8L10 -12L16 -1L-11 4Z',paper,2.2);
    path(g,'M-13 -3L-19 -16L6 -21L15 -15L15 -2L1 2Z',paper,2.5);
    path(g,'M-17 -15L-2 -9L12 -16M5 -20L6 -13L14 -15',null,1.6);
    path(g,'M-12 -9L-4 -7Q-10 -1 -12 -9M2 -7L11 -12Q10 -3 2 -7',ink,1.5);
    if (e.reforms) {
      path(g,'M-3 -1L-2 10',null,3.1,'#976238');
      dot(g,-2,4,5,5);
      dot(g,-2,4,3.6,3.6,red);
      dot(g,-3,3,1,1,white);
    } else path(g,'M-6 0L-1 2L-5 4L2 7L0 11',null,2.3,red);
    g.restore();
  }

  function knightShield(g,face) {
    pose(g,0,0,face);
    path(g,'M5 -17L16 -13L22 0L16 13L5 17L10 6L10 -6Z','#d69a41',2.4);
    path(g,'M10 -12L15 -9L19 0L14 10L10 12L14 1Z','#fff0b8');
    path(g,'M11 0L16 -5L21 0L16 5Z',red,1.8);
    g.restore();
  }

  function knight(g,e) {
    const step = Math.sin(e.anim*8);
    // Zero is a valid vertical component when the shield points left or right.
    const dy = e.faceY ?? 1, dx = e.faceX ?? 0;
    const face = Math.atan2(dy,dx);
    pose(g,e.x,e.y);
    shadow(g,0,17,17);
    if (dy<0) knightShield(g,face);
    for (const s of [-1,1]) {
      pose(g,s*6,12+step*2*s);
      path(g,'M-4 -3L3 -3L6 4L-5 4Z','#716678',2.2);
      g.restore();
    }
    g.translate(0,-Math.abs(step)*1.6);
    path(g,'M-11 0L11 -2L13 11L1 14L-12 10Z','#334a5c',2.5);
    path(g,'M-10 3L0 9L10 3M0 10L0 14',null,1.8,'#deb066');
    pose(g,0,-15,step*0.16);
    path(g,'M-1 0Q-2 -13 15 -12L9 -7L13 -6L2 -1Z',red,2.2);
    g.restore();
    path(g,'M-14 -10L-2 -19L11 -14L15 -4L10 5L-1 7L-13 2Z',e.flash>0 ? white : '#658ca0',2.7);
    path(g,'M-12 -10L-2 -17L-4 -11L-9 -7Z','#bfe0dc');
    path(g,'M-1 -17L0 -8M-13 -8L-1 -5L13 -10L10 -1L0 3L-12 -2Z',ink,1.8);
    for (const s of [-1,1]) dot(g,s*4.7+2*dx,-3+dy,1.3,2.4,'#ffce70');
    path(g,'M-2 -7L1 -7L2 4L-1 6Z','#d5ab68',1.3);
    g.restore();
    if (dy>=0) {
      pose(g,e.x,e.y);
      knightShield(g,face);
      g.restore();
    }
  }

  // The sorting lens opens over the 0.75 s telegraph and stays fully lit
  // during emission. Its optic is centred on the actual beam origin.
  function vis(g,e) {
    const active = e.charging>0;
    const k = active ? clamp((1.35-e.charging)/0.75,0,1) : 0;
    const t = e.anim, casing = e.flash>0 ? white : '#9676b2';
    pose(g,e.x,e.y);
    shadow(g,1,17,18);
    for (const s of [-1,1]) {
      pose(g,s*8,7,s*(active ? 0.6 : Math.sin(t*5)*0.32));
      g.scale(s,1);
      path(g,'M-3 0L4 -2L10 11L1 8L-4 11Z',casing,2.3);
      g.restore();
    }
    if (!active) g.translate(0,Math.sin(t*5)*1.8);
    path(g,'M-16 0L-19 -13L-7 -10L0 -21L7 -10L20 -14L15 2L8 13L-7 14Z',casing,2.7);
    path(g,'M-16 -10L-8 -6L-13 -3ZM0 -16L-3 -10L3 -10ZM10 -6L16 -10L14 -3Z','#ffdf92');
    dot(g,0,0,14,14);
    dot(g,0,0,11.6,11.6,'#edb766');
    dot(g,0,0,9.4,9.4);
    dot(g,0,0,8.2,active ? 8.2 : 5.5,active ? '#bf81f5' : '#f4defa');
    dot(g,0,0,3+4*k,5+2*k,active ? '#693085' : ink);
    if (active) {
      dot(g,0,0,1+4*k,1+4*k,white);
      pose(g,0,0,t*3);
      for (let i=0; i<4; i++) {
        path(g,'M0 -19L-2 -14L0 -10L2 -14Z',white,1.5,'#743794');
        g.rotate(Math.PI/2);
      }
      g.restore();
    } else dot(g,-3,-3,1.7,1.7,white);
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
    if (t.reply) {
      // A folded plane marks both returned mail and redirected enemy shots.
      path(g,'M-15 -2L-10 -2M-12 2L-8 2',null,1.35,'#256779');
      path(g,'M-9 -7L10 0L-7 7L-4 0Z',white,1.9,'#183750');
      path(g,'M-4 0L8 0L-7 6Z','#71cee2',1.3,'#183750');
      path(g,'M-4 0L-2 6L1 3L7 0Z','#2e7996',1.2,'#183750');
    } else if (t.crit) {
      path(g,'M-14 0L-4 -2L-1 -7L2 -3L8 0L2 3L-1 7L-4 2Z','#ffc03c',1.9,'#492634');
      path(g,'M-7 0L-2 -1L-1 -4L0 -1L4 0L0 1L-1 4L-2 1Z',white);
    } else {
      path(g,'M-12 0C-4 -2 0 -10 5 -4C12 6 -3 9 -12 0Z',t.color || '#4bbac3',1.9,t.outline || '#213341');
      dot(g,1,-2,2,1.45,white);
    }
    g.restore();
  }
  function shot(g,s) {
    pose(g,s.x,s.y);
    shadow(g,0,11,s.r*0.72);
    dot(g,0,0,s.r+2,s.r+2,ink);
    dot(g,0,0,s.r+0.35,s.r+0.35,white);
    dot(g,0,0,s.r-1,s.r-1,s.du ? '#5361cf' : '#e93122');
    g.scale(s.r/6,s.r/6);
    path(g,'M-2 0L0 -3L2 0L0 3Z',white);
    g.restore();
  }

  return { path, dot, pose, shadow, snap, frog, moth, spitter, sentry, boomfly,
    globin, knight, vis, gluttono, tear, shot };
})();
