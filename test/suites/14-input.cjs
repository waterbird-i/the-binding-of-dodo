'use strict';
const { section, ok, INDEX_URL } = require('../helpers.cjs');

module.exports = async ({ context }) => {
  section('移动、射击节奏与短按预输入');
  const sandbox = await context.browser().newContext({ hasTouch: true, viewport: { width: 960, height: 576 } });
  try {
    const page = await sandbox.newPage();
    await page.goto(INDEX_URL);
    const results = await page.evaluate(() => {
      const out = {};
      G.pendingSeedStr = 'INPUT';
      startRun();
      const reset = (props = {}) => {
        releaseInput();
        G.tears = [];
        G.player = Object.assign(makePlayer(), props);
        return G.player;
      };
      const key = (type, code, target = window) =>
        target.dispatchEvent(new KeyboardEvent(type, { code, bubbles:true, cancelable:true }));
      const tap = code => { key('keydown', code); key('keyup', code); };
      const pad = dir => document.querySelector('.fire-btn[data-dir="' + dir + '"]');
      const finger = (type, dir, identifier) => {
        const target = pad(dir);
        const t = new Touch({ identifier, target, clientX: 20, clientY: 20 });
        target.dispatchEvent(new TouchEvent(type, {
          changedTouches:[t], touches:type === 'touchstart' ? [t] : [],
          bubbles:true, cancelable:type !== 'touchcancel',
        }));
      };
      const step = (count, hz = 60) => { for (let i=0; i<count; i++) updatePlay(1/hz); };
      const rates = [30,60,120,144];
      const samples = rates.map(hz => {
        const p = reset();
        keys.KeyD = true;
        step(hz/3, hz);
        const x = p.x;
        keys.KeyD = false;
        keys.KeyA = true;
        step(hz/6, hz);
        const reversed = p.x;
        keys.KeyA = false;
        step(hz/3, hz);
        return [x, reversed, p.x, p.vx];
      });
      out.motion = samples.every(row => row.every((v,i) => Math.abs(v - samples[0][i]) < 0.01));
      out.stop = samples.every(([x, reversed, end, speed]) =>
        x > W/2 + 70 && reversed < x - 20 && reversed > end && reversed-end < 9 && speed === 0);
      const slow = reset();
      touch.moveX = 0.35;
      step(20);
      const drift = slow.x-W/2;
      const fast = reset();
      keys.KeyD = true;
      step(20);
      out.analog = Math.abs(drift/(fast.x-W/2)-0.35) < 1e-6;
      const wall = reset({x:FLOOR_X+13, y:152});
      keys.KeyA = true;
      key('keydown','ArrowDown');
      step(3);
      out.wall = wall.vx === 0 && !wall.moving && Math.abs(G.tears[0].vx) < 1e-8;
      const edge = tileRect(6,3);
      const p = reset({moveSpeed:560, x:edge.x+6-13, y:edge.y+32, vx:560});
      G.room.rocks.push({cx:6,cy:3});
      keys.KeyD = true;
      step(2,30);
      out.rock = Math.abs(p.x-(edge.x+6-13)) < 1e-6 && Math.abs(p.vx) < 1e-6;
      keys.KeyW = true;
      step(1,30);
      out.slide = p.vy < 0 && p.y < edge.y+32 && Math.abs(p.vx) < 1e-6;
      p.flight = true;
      step(2,30);
      out.flight = p.x > edge.x;
      G.room.rocks.pop();

      const counts = (delay, rage = false) => rates.map(hz => {
        reset({fireDelay:delay, ...(rage ? {charId:'rage',rageMeter:1,rageCombatT:5} : {})});
        key('keydown','ArrowRight');
        let count = 0;
        for (let i=0; i<hz*2; i++) {
          updatePlay(1/hz);
          count += G.tears.length;
          G.tears.length = 0;
        }
        return count;
      });
      out.normal = counts(0.42).every(n => n === 5);
      out.fast = counts(0.08).every(n => n === 25);
      out.rage = counts(0.08,true).every(n => n === 50);
      // Every release must land in the first frame containing its scheduled
      // time. Equal totals alone can conceal drift of several hundred ms.
      out.beamTiming = rates.every(hz => {
        const p = reset({laser:true});
        G.beams = [];
        key('keydown','ArrowRight');
        const charge = laserChargeTime(p), period = charge + p.fireDelay * 1.8;
        let fired = 0;
        for (let frame = 1; frame <= 30*hz; frame++) {
          updatePlay(1/hz);
          if (!G.beams.length) continue;
          const expected = charge + fired++ * period;
          if (frame !== Math.ceil(expected * hz - 1e-8)) return false;
          G.beams.length = 0;
        }
        return fired === Math.floor((30-charge)/period) + 1;
      });
      reset({fireCd:0.1});
      tap('ArrowLeft');
      step(5);
      const early = G.tears.length;
      step(6);
      out.tap = early === 0 && G.tears.length === 1 && G.tears[0].vx < 0;
      reset({fireCd:0.12});
      tap('ArrowLeft');
      step(10);
      out.expired = !G.tears.length;
      reset({fireCd:0.07});
      tap('ArrowUp'); tap('ArrowDown');
      step(8);
      out.latest = G.tears.length === 1 && G.tears[0].vy > 0;
      reset({fireCd:0.05});
      finger('touchstart','left',1); finger('touchend','left',1);
      step(8);
      out.touch = G.tears.length === 1 && G.tears[0].vx < 0 && !touch.fire;
      reset({fireCd:0.05});
      finger('touchstart','left',1); finger('touchcancel','left',1);
      step(8);
      out.cancel = !G.tears.length && !touch.fire;
      reset();
      finger('touchstart','left',1); finger('touchstart','right',2);
      finger('touchcancel','right',2);
      step(1);
      finger('touchend','left',1);
      out.multi = G.tears.length === 1 && G.tears[0].vx < 0 && !touch.fire;
      reset();
      key('keydown','Enter',pad('up'));
      pad('up').dispatchEvent(new Event('blur'));
      step(2);
      out.focus = !touch.fire && !G.tears.length;
      const laser = reset({laser:true});
      tap('ArrowUp');
      step(3);
      out.laser = !laser.laserCharge && !G.tears.length && !G.beams.length;
      key('keydown','ArrowRight');
      step(10);
      const charging = laser.laserCharge > 0;
      key('keyup','ArrowRight');
      step(4);
      out.cancelLaser = charging && !laser.laserCharge && !G.beams.length;
      reset({fireCd:0.04});
      tap('ArrowUp');
      setPaused(true); setPaused(false);
      step(5);
      out.pause = !G.tears.length;
      reset({fireCd:0.04});
      tap('ArrowUp');
      enterRoom(G.floor.rooms.find(r => r.kind === 'normal'), 'E');
      step(5);
      out.room = !G.tears.length;
      return out;
    });
    const labels = {
      motion:'30、60、120、144 Hz 起步、反向与刹停位置一致',
      stop:'反向后可快速改变位移，松手保留短惯性并归零',
      analog:'摇杆三成半行程保留相应速度',
      wall:'贴墙时没有横向残速传给竖直子弹',
      rock:'满速 30 Hz 不穿岩石且法向速度清零',
      slide:'贴岩石可沿边滑动', flight:'飞行仍能越过岩石',
      normal:'四种帧率下基础射速两秒五轮', fast:'极限射速两秒二十五轮',
      rage:'暴走极限射速两秒五十轮',
      beamTiming:'四种帧率连续蓄力 30 秒，每束激光均在到点首帧释放',
      tap:'冷却最后 100 毫秒短按只补发一次且不提前',
      expired:'过早按下再释放不会偷存一枪', latest:'短按多次只保留最后一次方向',
      touch:'触屏短按也能预输入', cancel:'触屏取消会同时撤销预输入',
      multi:'双指射击取消后一指可继续控制', focus:'外接键盘按钮失焦后不会卡住连射',
      laser:'瞬间点按不会积攒激光蓄力', cancelLaser:'按住才蓄力，提前松开继续衰减',
      pause:'暂停和恢复后不补发', room:'切换房间后不补发',
    };
    for (const [key, label] of Object.entries(labels)) ok(label, results[key]);
  } finally {
    await sandbox.close();
  }
};
