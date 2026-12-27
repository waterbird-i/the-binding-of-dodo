'use strict';

// A posted reply leaves a crease from the envelope to the point of release.
// It is a room effect, not an item or a second weapon with its own cooldown.
const FOLD_TIME = 1.2;
const FOLD_CAPACITY = 3;
const FOLD_RADIUS = 5;

function makeFold(l, p) {
  const dx = p.x - l.x, dy = p.y - l.y;
  const length = Math.hypot(dx, dy);
  const angle = length ? Math.atan2(dy, dx) : l.angle;
  return {
    x: l.x, y: l.y, ex: p.x, ey: p.y, angle, length,
    ux: Math.cos(angle), uy: Math.sin(angle),
    life: FOLD_TIME, left: FOLD_CAPACITY, hit: new Set(),
    damage: p.damage * rageDmgMul(p) * 0.75,
  };
}

// Sweep a moving projectile against a finite strip with round ends. Work in
// local coordinates so a diagonal crossing at 30 Hz cannot skip the crease.
// Returns the first point of contact, in seconds from the start of the frame.
function foldContact(f, s, dt) {
  const dx = s.x - f.x, dy = s.y - f.y;
  const x = dx*f.ux + dy*f.uy, y = dy*f.ux - dx*f.uy;
  const u = s.vx*f.ux + s.vy*f.uy, v = s.vy*f.ux - s.vx*f.uy;
  const r = FOLD_RADIUS + s.r;
  const gap = x - clamp(x, 0, f.length);
  if (gap*gap + y*y <= r*r) return 0;
  const speed2 = u*u + v*v;
  if (!speed2 || Math.abs(y) > r + Math.abs(v)*dt) return Infinity;
  if (v) {
    const t = (Math.sign(y)*r - y) / v;
    if (t >= 0 && t <= dt && x + u*t >= 0 && x + u*t <= f.length) return t;
  }
  function cap(a) {
    const b = a*u + y*v;
    const d = b*b - speed2*(a*a + y*y - r*r);
    if (b >= 0 || d < 0) return Infinity;
    const t = (-b - Math.sqrt(d)) / speed2;
    return t <= dt ? t : Infinity;
  }
  return Math.min(cap(x), cap(x-f.length));
}

function foldTarget(e) {
  return !e.dead && !(e.spawnT > 0 || e.z > 30 || e.pile > 0);
}

function returnAcrossFold(G, s, dt) {
  const f = G.fold;
  if (!f || !f.left || dt <= 0) return false;
  const t = foldContact(f, s, Math.min(dt, f.life));
  if (!Number.isFinite(t)) return false;
  const x = s.x + s.vx*t, y = s.y + s.vy*t;
  f.left--;
  s.dead = true;
  let target = null, best = Infinity;
  for (const e of G.enemies) {
    if (!foldTarget(e)) continue;
    const d = dist(x, y, e.x, e.y);
    if (d < best) { best = d; target = e; }
  }
  // No target in reach (for example during a jump): send it back along
  // its incoming direction. No weapon procs, further stamps or self damage.
  const a = target ? Math.atan2(target.y-y, target.x-x) : Math.atan2(-s.vy, -s.vx);
  G.tears.push({
    x, y, vx: Math.cos(a)*510, vy: Math.sin(a)*510, r: 7,
    damage: f.damage, range: 680, traveled: 0, spectral: true,
    reply: true, returned: true, color: '#57cbb4', dead: false,
    explosive: 0, split: 0, selfHarm: false,
  });
  spawnSplash(G, x, y, '#5fceb9', 0.75, true);
  SFX.returnShot();
  return true;
}

// Each monster can be cut once, even if it stays on the line or reforms.
// Interceptions are handled before this pass, while the crease is still live.
function updateFold(G, dt) {
  const f = G.fold;
  if (!f || dt <= 0) return;
  for (const e of G.enemies) {
    if (!foldTarget(e) || f.hit.has(e)) continue;
    if (!segCircleHit(f.x,f.y,f.angle,f.length,e.x,e.y,e.r+FOLD_RADIUS)) continue;
    f.hit.add(e);
    const side = (e.y-f.y)*f.ux - (e.x-f.x)*f.uy < 0 ? -1 : 1;
    damageEnemy(G, e, f.damage, -f.uy*side, f.ux*side, true);
    if (G.fold !== f) return; // a boss just died
  }
  f.life -= dt;
  if (f.life < 1e-8) G.fold = null;
}

// Dashed guide before release, solid folded paper after. The three wax marks
// count remaining interceptions. Keep the drawing below actors and shots.
function drawPostRoute(g, l, p) {
  const ready = dist(l.fromX, l.fromY, p.x, p.y) >= TILE;
  const length = dist(l.x,l.y,p.x,p.y);
  Sketch.pose(g,l.x,l.y,Math.atan2(p.y-l.y,p.x-l.x));
  g.setLineDash([6,7]);
  g.lineWidth = 2.3;
  g.strokeStyle = ready ? '#126a70dc' : '#284e5b85';
  g.beginPath(); g.moveTo(0,0); g.lineTo(length,0); g.stroke();
  g.restore();
  const progress = Math.min(1,dist(l.fromX,l.fromY,p.x,p.y)/TILE);
  g.save();
  g.lineCap='round';
  g.beginPath(); g.arc(l.x,l.y,31,-Math.PI/2,-Math.PI/2+TAU*progress);
  g.lineWidth=5;g.strokeStyle='#243645';g.stroke();
  g.lineWidth=2.7;g.strokeStyle=ready?'#63f4ce':'#ffc55b';g.stroke();
  g.restore();
}

function drawFold(g, f) {
  const {pose, dot, path} = Sketch;
  const age = FOLD_TIME - f.life;
  const len = f.length, active = f.left > 0;
  const ink = active ? '#154e57' : '#6a514a';
  pose(g,f.x,f.y,f.angle);
  g.globalAlpha *= Math.min(1,f.life*7);
  // The width of the paper matches the cut radius, including round ends.
  g.beginPath();g.moveTo(0,0);g.lineTo(len,0);
  g.lineWidth=FOLD_RADIUS*2+2;g.strokeStyle=ink;g.stroke();
  g.lineWidth=FOLD_RADIUS*2;g.strokeStyle='#fff5d6';g.stroke();
  g.fillStyle=active?'#66cfb0':'#c99c78';
  g.fillRect(0,0,len,FOLD_RADIUS);
  g.setLineDash([7,5]);g.lineDashOffset=-age*48;
  g.strokeStyle=ink;g.lineWidth=1.4;g.stroke();g.setLineDash([]);
  pose(g,len,0,-f.angle);
  dot(g,0,0,8,8,ink);dot(g,0,0,5,5,'#fff0cb');
  path(g,'M-2 0L0 2L3 -2',null,1.7,ink);
  g.restore();
  if (age < 0.22) {
    const k = age / 0.22;
    for (let i=1;i<8;i++) {
      pose(g,len*i/8,(i%2 ? -1:1)*(6+19*k),k*i);
      g.globalAlpha *= 1-k;
      path(g,'M-4 -2L5 0L2 4Z',i%2?'#fff4cb':'#65c8bd',1,ink);
      g.restore();
    }
  }
  g.rotate(-f.angle);
  path(g,'M-22 -8L21 -9L20 8L-20 10Z',ink,1.6);
  for (let i=0;i<FOLD_CAPACITY;i++) {
    const x=(i-1)*12;
    dot(g,x,0,4.5,4.5,'#f8e8be');
    dot(g,x,0,3,3,i<f.left?'#31b99b':ink);
  }
  g.restore();
}

// Two small handbook leaves fit beside the stats on the offline pause screen.
// The diagrams use the same sprites as combat, without running the simulation.
function drawFoldGuide(g) {
  const {pose, path, dot} = Sketch;
  const ink = '#203844', sea = '#1a6967';
  for (let i=0; i<2; i++) {
    pose(g, i ? 824 : 136, 289, i ? 0.032 : -0.032);
    path(g,'M-100 -117L97 -121L102 106L91 119L-96 118Z','#f5dfae',2.4);
    path(g,'M-94 -110L91 -114L96 101L82 113L-90 112Z',null,1,'#c28f62');
    path(g,'M-41 -126L41 -129L37 -123L42 -113L-40 -111L-36 -117Z','#d7aa62d9');
    g.fillStyle=ink;g.textAlign='center';g.textBaseline='middle';
    g.font='bold 19px '+UI_SERIF;
    g.fillText(i ? '把敌弹寄回去' : '折痕回邮',0,-87,158);
    // Envelope, starting point and final position form a readable triangle.
    pose(g,55,-50,-0.08);
    path(g,'M-17 -11L16 -12L18 10L-16 11ZM-17 -11L1 3L16 -12','#fff6da',2);
    dot(g,1,2,4,4,'#cc4b34');
    g.restore();
    if (!i) {
      g.setLineDash([4,4]);
      path(g,'M-54 -50L35 -50M-54 -39L-54 -6',null,2,sea);
      g.setLineDash([]);
      path(g,'M-59 -12L-54 -5L-49 -12M29 -55L36 -50L29 -45',null,2,sea);
      dot(g,-54,-50,5,5,sea);
      drawTear(g,{x:-4,y:-50,vx:1,vy:0,r:7});
    } else {
      path(g,'M-53 16L55 -50',null,8,ink);
      path(g,'M-53 16L55 -50',null,5,'#74d8bf');
      drawEnemyShot(g,{x:-5,y:18,r:7});
      drawTear(g,{x:-5,y:-44,vx:0,vy:-1,r:9,reply:true});
      path(g,'M-12 -21L-8 -26L-6 -21L1 -20L-4 -16L-2 -11L-9 -13L-14 -8L-13 -16L-19 -18Z','#fff7da',1.4);
    }
    pose(g,-54,20);g.scale(0.54,0.54);
    drawDodo(g,0,0,{walk:0,moving:false,aimX:1,aimY:0});
    g.restore();
    g.font='bold 14px '+UI_SANS;
    const lines = i
      ? ['折痕留在原地 1.2 秒','切伤敌人，拦截三发','激光仍会穿过']
      : ['射穿信封盖章','移开一格，拉出虚线','再开火，折痕定形'];
    lines.forEach((line,j)=>{
      g.fillStyle=j===2 ? '#883927' : ink;
      g.fillText(line,0,52+j*22,166);
    });
    g.restore();
  }
}
