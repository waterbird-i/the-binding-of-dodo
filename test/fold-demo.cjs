'use strict';
// A staged encounter for visual review. Only the starting layout, actors and
// their firing phases are arranged. The game performs all movement and hits.
const {loadPlaywright, findChromium, INDEX_URL, ROOT} = require('./helpers.cjs');
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');

async function run() {
  const browser = await loadPlaywright().chromium.launch({executablePath:findChromium() || undefined});
  try {
    const page = await browser.newPage({viewport:{width:960,height:576}});
    const errors = [];
    page.on('pageerror',e=>errors.push(e.message));
    await page.goto(INDEX_URL);
    const {frames,events} = await page.evaluate(() => {
      G.pendingSeedStr='DODO00002';
      setDifficulty('normal');
      startRun();
      enterRoom(G.floor.start.doors.W,'E');
      G.toast=G.floorIntro=null;
      G.fadeT=0;
      G.room.rocks=[];
      const p=G.player;
      Object.assign(p,{x:240,y:298});
      G.letter={x:544,y:288};
      const sentry = (x,y,delay) => Object.assign(makeEnemy('sentry',x,y,1),{
        spawnT:0, anim:0, shootCd:delay, spin:-(delay+0.7)*0.6,
      });
      G.enemies=[sentry(384,157,0.35),sentry(490,170,0.83),
        Object.assign(makeEnemy('gaper',740,289,1),{spawnT:0,anim:0,speed:82,awake:true})];
      const key=(code,down)=>window.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code}));
      const frames=[], events={};
      for(let i=0;i<240;i++) {
        if(i===5 || i===10) key('ArrowRight',i===5);
        if(i===50 || i===84) key('KeyS',i===50);
        if(i===92 || i===97) key('ArrowLeft',i===92);
        if(i===104 || i===125) key('KeyA',i===104);
        updatePlay(1/60);
        if(G.letter?.angle!=null) events.stamp ??= i;
        if(G.letter?.angle!=null && dist(G.letter.fromX,G.letter.fromY,p.x,p.y)>=TILE) events.ready ??= i;
        if(G.fold) {
          events.fold ??= i;
          events.returns=FOLD_CAPACITY-G.fold.left;
          if(events.returns) events.firstReturn ??= i;
        }
        if(i%3===0) {
          render();
          frames.push(canvas.toDataURL('image/webp',0.72).split(',')[1]);
        }
      }
      return {frames,events};
    });
    assert.deepEqual(errors,[]);
    console.log('At 60 Hz:',events);
    assert.ok(events.stamp<events.ready && events.ready<events.fold && events.fold<events.firstReturn);
    assert.ok(events.returns>=2);
    const dir=path.join(ROOT,'.playtest','fold-demo');
    fs.mkdirSync(dir,{recursive:true});
    frames.forEach((s,i)=>fs.writeFileSync(path.join(dir,i+'.webp'),Buffer.from(s,'base64')));
    console.log(frames.length+' frames at 20 fps in '+dir);
  } finally {await browser.close();}
}
run().catch(e=>{console.error(e);process.exitCode=1;});
