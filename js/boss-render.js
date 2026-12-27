'use strict';
// ================= boss rendering =================
function drawBossByDef(g, e) {
  // --- telegraphs, drawn on the floor in world space ---
  const marks = (e.mark ? [e.mark] : []).concat(e.marks || []);
  if (e.casts) for (const c of e.casts) {
    if (c.done) continue;
    if (c.ctx.mark) marks.push(c.ctx.mark);
    if (c.ctx.marks) marks.push(...c.ctx.marks);
  }
  if (marks.length) {
    g.save();
    // dumate 的预警圈同样用本体蓝，其余 Boss 保持警戒红
    g.strokeStyle = e.def.dumate ? 'rgba(126,140,242,0.9)' : 'rgba(201,35,26,0.85)';
    g.lineWidth = 3.5;
    for (const m of marks) {
      const slam = e.atk === 'slam' && m === e.mark && e.def.id === 'gluttono';
      g.setLineDash(m.locked ? [] : [9, 7]);
      g.beginPath(); g.arc(m.x, m.y, m.r, 0, TAU);
      if (slam) {
        g.fillStyle = 'rgba(199,46,28,0.13)';
        g.fill();
      }
      g.stroke();
      if (slam && !m.locked) {
        g.setLineDash([]);
        g.beginPath(); g.moveTo(m.x - 7, m.y); g.lineTo(m.x + 7, m.y);
        g.moveTo(m.x, m.y - 7); g.lineTo(m.x, m.y + 7); g.stroke();
      }
    }
    g.setLineDash([]);
    g.restore();
  }
  if (e.aimLine != null) {
    g.save();
    if (e.atk === 'laser') drawLaserLane(g, e.x, e.y, e.aimLine, 900, e.data.beamWidth, false);
    g.setLineDash([14, 10]);
    g.strokeStyle = 'rgba(168,92,235,0.75)';
    g.lineWidth = 4;
    g.beginPath();
    g.moveTo(e.x, e.y);
    g.lineTo(e.x + Math.cos(e.aimLine) * 900, e.y + Math.sin(e.aimLine) * 900);
    g.stroke();
    g.setLineDash([]);
    g.restore();
  }

  const air = e.z || 0;
  g.save();
  g.globalAlpha *= clamp(e.fade == null ? 1 : e.fade, 0, 1);
  g.translate(e.x, e.y);
  // 受击缩放只作用在本体，地面的预警保持世界坐标。
  const pop = 1 + 0.07 * clamp((e.hitPop || 0) / 0.12, 0, 1);
  g.scale(pop, pop);
  // shadow shrinks as it rises
  const shScale = 1 - clamp(air / 260, 0, 0.78);
  Sketch.shadow(g, 0, e.r * 0.85, e.r * 1.05 * shScale);
  g.translate(0, -air);
  const squash = e.squash || 0;
  g.scale(1 + squash * 0.25, 1 - squash * 0.22);
  g.lineCap = 'round';
  g.lineJoin = 'round';

  // enrage aura below 50% hp
  if (e.rage) {
    g.save();
    g.globalAlpha *= 0.28 + Math.sin(e.anim * 8) * 0.08;
    g.fillStyle = '#c9231a';
    g.beginPath(); g.ellipse(0, 0, e.r * 1.25, e.r * 1.2, 0, 0, TAU); g.fill();
    g.restore();
  }

  BOSS_FORMS[e.def.form](g, e);
  g.restore();
}
