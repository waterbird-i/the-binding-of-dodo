'use strict';
// A waterlogged sketchbook. The book, hand-inked cartoons
// and dry brush marks are baked once per room, using only its private RNG.
const Tidebook = (() => {
  const {path, dot, pose, shadow} = Sketch;
  const ink = '#26232b', blue = '#243b46', wash = '#578985', sea = '#346567';
  const ivory = '#fff4d7', rouge = '#c4432e';
  let tooth;
  function paperTooth(g) {
    if (!tooth) {
      const r = mulberry32(709);
      tooth = document.createElement('canvas');
      tooth.width = 311; tooth.height = 307;
      const c = tooth.getContext('2d');
      const data = c.createImageData(tooth.width,tooth.height);
      for (let i=0; i<data.data.length; i+=4) {
        const fleck = r() < 0.018;
        const v = r() < 0.48 ? 20 : 255;
        data.data.set([v,v,v, r() * (fleck ? 66 : 19)],i);
      }
      c.putImageData(data,0,0);
      for (let i=0;i<730;i++) {
        const x = r()*311, y = r()*307;
        c.strokeStyle = i % 3 ? '#51322021' : '#fffbe164';
        c.lineWidth = r()*0.85;
        c.beginPath(); c.moveTo(x,y); c.lineTo(x+r()*5-2,y+r()*4-2); c.stroke();
      }
    }
    g.fillStyle = g.createPattern(tooth,'repeat');
    g.fillRect(0,0,W,H);
  }

  // A torn edge: short fibres, occasional longer triangular notches.
  function deckle(g,r,points,ragged) {
    g.beginPath();
    for (let i=0;i<points.length;i++) {
      const [x,y] = points[i], [u,v] = points[(i+1)%points.length];
      const count = Math.ceil(Math.hypot(u-x,v-y)/3);
      if (!i) g.moveTo(x,y);
      for (let j=1;j<=count;j++) {
        const k = j/count;
        const chip = (r()-0.45)*ragged*(r()<0.045 ? 5 : 1);
        g.lineTo(x+(u-x)*k+(v-y)/count*chip, y+(v-y)*k-(u-x)/count*chip);
      }
    }
    g.closePath();
  }
  function hatch(g,r,x,y,w,h,n,color) {
    g.strokeStyle = color; g.lineWidth = 0.85;
    g.beginPath();
    for (let i=0;i<n;i++) {
      const u=x+w*r(), v=y+h*r(), len = r()*7 + 1;
      g.moveTo(u,v); g.lineTo(u+len,v-len*0.68);
    }
    g.stroke();
  }
  function stain(g,r,x,y,rx,ry,tint) {
    g.beginPath();
    for(let i=0;i<64;i++) {
      const a = i*TAU/64, k = 0.85+0.08*Math.sin(5*a)+0.12*r();
      g.lineTo(x + Math.cos(a)*rx*k, y + Math.sin(a)*ry*k);
    }
    g.closePath(); g.fillStyle=tint; g.fill();
    g.strokeStyle=tint; g.lineWidth=1.3; g.stroke();
  }
  function splash(g,r,x,y,w,h,col,n) {
    for (let i=0;i<n;i++) {
      const u = r()*TAU, d = r(), size = (1-d)*r()*3 + 0.38;
      dot(g,x+w*d*Math.sin(u),y+h*d*Math.cos(u),size,size*0.8,col,u);
    }
  }
  function bird(g,x,y,s,angle) {
    pose(g,x,y,angle); g.scale(s,s);
    path(g,'M-17 -5Q-8 -6 0 2Q5 -6 17 -8Q5 -3 0 7Q-7 -3 -17 -5Z',blue);
    g.restore();
  }
  function boat(g,x,y,s,angle) {
    pose(g,x,y,angle); g.scale(s,s);
    path(g,'M-29 -9L-4 -2L8 -19L17 -6L32 -10L13 6L-16 5Z',ivory,2);
    path(g,'M-25 -8L-2 0L-16 4ZM8 -18L5 -1L17 -6Z','#cf9b66');
    path(g,'M-29 -9L0 0L31 -9M-4 -2L8 -18L5 -1M1 0L-1 5',null,1.5);
    path(g,'M-16 4L-11 1M-12 5L-7 2M13 3L20 -4',null,0.75,rouge);
    g.restore();
  }
  function lighthouse(g,x,y,lean) {
    pose(g,x,y,lean);
    // A boarded-up lantern room. One crooked board and a rag still hanging.
    path(g,'M-16 0L-8 -58L8 -57L17 1Z',ivory,2.6);
    path(g,'M-13 -18L12 -35L10 -47L-11 -30ZM-15 -3L14 -21L15 -12L-3 0Z',rouge);
    path(g,'M6 -54L8 -9L-2 1H17L8 -53Z','#38202b44');
    path(g,'M-13 -55L-14 -60L13 -61L11 -56ZM-13 -75L0 -86L12 -76L8 -74Z',blue,2);
    path(g,'M-8 -75L8 -75L9 -61L-9 -61Z','#ffc85c',2);
    path(g,'M-4 -74L-4 -61M5 -74L4 -61M-13 -60L-14 -66H14V-61M0 -86L0 -98',null,1.5);
    path(g,'M0 -98Q-10 -104 -16 -99L-28 -103L-20 -96L-25 -91Q-12 -96 0 -90Z',rouge,1.3);
    path(g,'M-2 -7L-2 -16Q1 -21 4 -16L5 -7ZM0 -40v-7h4v7Z',blue);
    path(g,'M-14 -39l6 -4M-15 -36l7 -5M9 -18l6 -4',null,1);
    g.restore();
  }
  function breaker(g,x,y,scale,flip) {
    pose(g,x,y); g.scale(flip*scale,scale);
    // Irregular fingers of foam and a second, broken pen pass following the curl.
    path(g,'M-35 63L-30 20Q-3 18 23 -14C41 -38 88 -64 111 -28Q92 -37 84 -23Q101 -24 92 -15C74 -13 73 6 100 9C132 12 135 -8 162 -5Q150 8 176 12L235 21L271 39L293 60Z',sea,2.6,blue);
    path(g,'M-24 32Q23 12 39 -17Q64 -48 95 -34Q67 -32 59 -8Q45 20 16 30L-12 38Z',wash);
    path(g,'M-4 24C37 14 47 -32 76 -30C52 -21 63 18 103 14C80 15 64 27 72 32C95 15 119 29 149 9Q134 24 179 22Q207 20 243 36L252 57L-18 64Z',blue);
    path(g,'M-10 14Q10 14 24 -16C48 -48 89 -61 111 -29Q101 -33 100 -26Q95 -24 93 -28L86 -22Q101 -21 91 -13Q84 -9 83 -3Q73 -11 80 -19C71 -22 64 -13 61 -6Q58 -15 66 -22Q58 -24 49 -11L46 -19Q39 -7 29 -5L31 -11Q13 15 -10 14Z',ivory,1.55,blue);
    path(g,'M2 24Q23 14 41 -6M11 26Q31 21 49 -7M30 24Q53 17 55 -1M67 4Q72 15 91 15M100 17Q118 14 127 7M154 3Q166 16 200 15',null,1.45,ivory);
    path(g,'M19 39Q50 19 48 12M24 40Q45 29 58 13M31 41Q51 32 60 21M57 6Q69 1 67 -11M71 -16Q61 9 88 13M115 32Q141 13 184 26M129 31Q158 21 201 32',null,1.35,'#72a698');
    path(g,'M8 8C27 -4 29 -31 57 -40M61 -43Q85 -54 99 -40M70 -31Q83 -42 94 -35M112 9Q145 -11 160 -7M180 11Q192 13 205 18',null,0.95,blue);
    for(const [u,v,s] of [[29,-33,2.2],[39,-43,1.6],[106,-43,2],[123,-23,3],[117,-15,1.5],[71,-55,2.2],[86,1,1.4]]) {
      dot(g,u,v,s,s*1.4,blue,-0.35); dot(g,u,v,s*0.6,s*0.9,ivory,-0.35);
    }
    g.restore();
  }
  function drift(g,r,room) {
    const boss = room.kind === 'boss';
    const flip = !boss && room.kind !== 'start' && r()<0.5;
    pose(g,flip ? W : 0,0); if (flip) g.scale(-1,1);
    // Letterpress sun slightly out of register, with long low streaks of cloud.
    const sx = boss ? 315 + r()*34 : (flip ? 564 : 610) + r()*66, sy = boss ? 78 : 54;
    const sr = boss ? 64 : 34;
    dot(g,sx,sy,sr,sr*0.97,boss ? '#b63726b0' : '#dc5834bc');
    hatch(g,r,sx-sr,sy-sr,2*sr,2*sr,42,'#fce0b373');
    pose(g,sx,sy);
    path(g,'M-184 11Q-113 9 -99 5Q-76 -6 -45 4Q-5 5 39 10Q-8 9 -61 14L-85 11Z M-50 25L72 21L89 18L115 22L147 23Z','#fff2cbcd');
    path(g,'M-152 16L-84 11M-76 12L-6 9M-34 27L33 25M54 23L151 22',null,0.9,'#765434a1');
    g.restore();
    for(let i=0;i<5;i++) bird(g,sx-90+r()*141,sy+8+r()*48,0.31+r()*0.4,-0.46+r()*0.69);

    // A second little story is visible in the bottom margin of each page.
    const rise = room.kind==='start' ? 0 : r()*18;
    path(g,'M-2 502Q18 469 44 489L71 462L97 492L170 536L281 552Q380 549 485 555Q659 564 759 524L825 533L893 492L966 483V586H-2Z',wash,1.6,blue);
    if (!boss) {
      const view = room.kind === 'start' ? 0 : room.seed % 3;
      if (view === 0) lighthouse(g,812+r()*46,532,0.08+r()*0.22);
      if (view === 1) wreck(g,822,533);
      if (view === 2) tail(g,819,534);
      path(g,'M742 549L801 523L810 526L823 515L859 523L880 501L918 511L958 476V575H730Z',blue,2);
      path(g,'M772 543L823 515L856 523M876 516L890 506L905 511M845 537L862 528M864 524L867 522',null,1.6,'#c1b893');
    }
    breaker(g,14,507-rise,1.03,1);
    breaker(g,966,539,0.95,-1);
    path(g,'M-14 544Q37 548 63 519Q52 545 147 537Q191 534 213 518Q204 543 291 545Q317 549 371 536Q350 548 438 548L552 548Q598 552 644 536Q640 552 729 538Q775 535 797 525Q772 549 856 533L980 520L966 587H-20Z',blue,2,ink);
    path(g,'M110 547Q168 547 196 538M219 538Q243 547 268 548M606 554Q617 553 628 547M641 541Q655 556 729 544M745 541L761 536M771 549Q820 541 839 542M157 556L178 552',null,1.5,'#8abcd0');
    hatch(g,r,40,534,312,19,62,'#95b7a386');
    hatch(g,r,688,542,212,18,37,'#9ccec285');
    const bx = 193+r()*87;
    boat(g,bx,534,0.85,-0.13);
    bird(g,bx+7,489,0.63,-0.2); bird(g,bx-17,476,0.4,-0.02);
    if (boss) {
      // A hungry scrawl in the margin, looking back at its author.
      pose(g,790,519,-0.08);
      path(g,'M-83 14Q-38 -25 -79 -58C-24 -52 -41 -77 0 -81Q-18 -53 41 -63Q30 -36 80 -14L107 35H-93Z',ink);
      path(g,'M-49 -41L-20 -33Q-26 -17 -49 -41M-4 -34L15 -47Q13 -26 -4 -34',ivory);
      path(g,'M-61 5L-32 -7L-27 4L-11 -9L-6 6L14 -7L16 3L31 -11L40 1L60 -5',null,3.2,'#ed9c69');
      g.restore();
      splash(g,r,742,480,82,51,'#221d26c9',46);
    }
    g.restore();
  }

  function bake(g,r,room) {
    const boss = room.kind === 'boss';
    const first = THEME_DEPTH === 1;
    const page = FLOOR_THEMES[THEME_DEPTH - 1];
    g.save();
    g.lineJoin=g.lineCap='round';
    g.fillStyle='#24242b';g.fillRect(0,0,W,H);
    // Staggered loose sheets on a linen cover.
    for (let i=0;i<3;i++) {
      deckle(g,r,[[9+i*5,6+i*4],[951-i*6,10+i*3],[955-i*4,566-i*5],[8+i*6,573-i*6]],0.54);
      g.fillStyle=['#856345','#c0a17e','#f6d499'][i];g.fill();
      g.lineWidth=1.7;g.strokeStyle=ink;g.stroke();
    }
    deckle(g,r,[[27,18],[218,23],[236,31],[243,23],[569,21],[748,28],[924,23],
      [937,144],[919,158],[936,154],[934,414],[928,421],[935,434],[932,537],
      [897,553],[312,557],[144,549],[52,560],[29,526],[32,182],[25,170]],0.83);
    g.fillStyle='#e5c798'; g.fill();
    g.strokeStyle='#5b392a'; g.lineWidth=1.5; g.stroke();
    g.save(); g.clip();
    const paper = g.createRadialGradient(447,264,84,460,292,531);
    paper.addColorStop(0,first ? (boss ? '#e4c29c' : '#f2e3bf') : page.floor);
    paper.addColorStop(0.64,page.floor);
    paper.addColorStop(1,first ? (boss ? '#a7664b' : '#b6865d') : page.wash);
    g.fillStyle=paper;g.fillRect(0,0,W,H);
    if (!first || boss) {
      g.fillStyle=boss ? '#c8573529' : '#fff9dd30';
      g.fillRect(0,0,W,H);
    }
    // Old flood line, foxing, pencil ruling and two nearly erased folds.
    for(let i=0;i<34;i++) {
      const x = r()*W, y = r()*H;
      stain(g,r,x,y,25+r()*153,18+r()*74,i%3 ? '#93552408' : '#fffff21b');
    }
    for(let i=0;i<9;i++){
      const x = r()*W, y = i%2 ? 17 : 562;
      stain(g,r,x,y,48+r()*127,44+r()*64,'#8b471c10');
      splash(g,r,x,y,114,93,'#7e402933',26);
    }
    const spacing = 33;
    for(let y=52; y<536; y+=spacing) {
      g.strokeStyle='#3c716d23'; g.lineWidth=0.83;
      g.beginPath();g.moveTo(38,y+1);g.quadraticCurveTo(310,y-2,936,y+r()*4);g.stroke();
    }
    path(g,'M72 7Q70 278 78 567M75 7L81 584',null,1.2,'#aa3c2f55');
    path(g,'M46 128L367 235L476 275L922 445M338 14L343 551',null,1.4,'#7d4c361b');
    path(g,'M86 143L375 239L456 270M347 475L342 53',null,1.5,'#fff8d968');
    path(g,'M66 77L64 176M68 351L70 492L152 505M887 452L893 287M894 96L894 161M842 66L880 61M615 68L670 63',null,1.15,'#72513b59');
    const cx= r()<0.5 ? 178 : 778;
    pose(g,cx,120+r()*52, r()*2);
    g.beginPath();g.ellipse(0,0,53,48,0,0.1,4.9);
    g.strokeStyle='#91501c21'; g.lineWidth=3.7;g.stroke();
    g.beginPath();g.arc(3,-1,52,2,4.3);
    g.strokeStyle='#86522940';g.lineWidth=1.3;g.stroke();
    splash(g,r,0,45,82,36,'#a7602c33',17);
    g.restore();
    for(let i=0;i<78;i++) {
      const x=r()*W,y=r()*H;
      dot(g,x,y,0.7+r()*1.2,0.6+r(),'#764a3348');
    }
    // Top left storm-cloud drawing with an unfinished pencil outline.
    const storm = boss ? '#632a30' : page.wall;
    path(g,'M-6 194Q43 201 48 143C70 158 108 127 98 105Q152 123 174 72C234 88 237 40 264 51Q296 60 306 13L-12 8Z',storm);
    path(g,'M38 159Q60 143 55 119Q87 140 102 82C126 100 155 79 151 60Q186 68 202 34Q220 44 264 18L20 15Z',boss ? '#873530' : first ? sea : page.wash);
    path(g,'M55 150Q93 149 98 105Q102 116 131 111M149 104Q176 92 173 71Q191 77 214 68M200 76Q217 76 234 57M228 42Q246 29 253 45M260 51Q295 62 309 19',null,1.7,ink);
    hatch(g,r,51,38,162,36,65,'#fff3d53a');
    hatch(g,r,140,74,29,19,23,'#efe4c258');
    for (let i=0;i<22;i++) {
      const u=96+r()*138, v=78+r()*46-(u-95)*0.32;
      g.beginPath();g.moveTo(u,v);g.lineTo(u-4,v+5+r()*12);
      g.lineWidth=0.6+r();g.strokeStyle='#30546784';g.stroke();
    }
    path(g,'M213 40L190 81L205 76L182 118L227 67L211 70L239 41Z','#ecc253',1.4);
    // Wash creeping in from one ripped margin.
    const edge = boss ? '#48142665' : '#24586642';
    stain(g,r,940,404,61,120,edge);
    splash(g,r,923,388,56,147,edge,48);
    splash(g,r,50,400,39,117,'#4f392854',28);
    path(g,'M25 374L62 391L45 394L82 408L40 400L33 407L13 398ZM947 153L900 163L885 176L914 164L935 165Z','#66433396');
    if (first) drift(g,r,room);
    else drawPageMargin(g,r,room,THEME_DEPTH,page);
    if (room.kind === 'start' && first) glider(g);
    g.restore();
    // Worn notebook sewing, with a missed stitch and light catching the thread.
    for(let y=53; y<540; y+=39) {
      if(Math.abs(y-H/2)<61 || y===170)continue;
      pose(g,38+r()*3,y+r()*3,r()*0.17-0.07);
      dot(g,0,0,5,5,ink);dot(g,-24,2,4.7,5,ink);
      path(g,'M-24 3Q-14 -6 0 0',null,5.3,ink);
      path(g,'M-24 2Q-14 -5 0 0',null,2.5,'#c89565');
      path(g,'M-20 -1L-14 -2',null,1.2,ivory);
      g.restore();
    }
    // A folded-over corner and a strip of failing masking tape.
    path(g,'M861 32L928 82L931 16Z','#36233153');
    path(g,'M861 23L932 82L929 17Z','#f1d2a1',1.2);
    path(g,'M860 23L876 67L932 82Z',ivory,1.25);
    pose(g,341,24,-0.1);
    path(g,'M-37 -8L38 -9L35 -5L39 -2L36 4L39 9L-35 8L-32 5L-39 2L-35 -2Z','#deb467ba',0.6,'#533c2c75');
    hatch(g,r,-31,-6,60,11,18,'#fff7c555');
    g.restore();
    paperTooth(g);
    g.restore();
  }

  function rock(g,cx,cy,seed) {
    const t=tileRect(cx,cy);
    const r=mulberry32(seed+31*cx+137*cy);
    pose(g,t.x+32,t.y+32,(r()-0.5)*0.16);
    shadow(g,0,23,32);
    // Discarded bundles of failed drawings. Slightly different covers & knots.
    path(g,'M-27 -14L23 -20L29 -5L26 23L-21 27L-30 17Z','#987556',3);
    path(g,'M-27 -1L24 -9L26 20L-18 24L-26 19Z','#e5bf83',2.4);
    path(g,'M-19 14L23 10M-18 19L-3 18M2 15L24 13M-27 9L-19 14M-22 18L-26 15',null,1.2,'#674334');
    path(g,'M-29 -14L16 -22L29 1L-17 11Z',r()<0.5 ? PAL.wash : PAL.wall,2.6);
    path(g,'M-26 -21L16 -27L27 -4L-19 5L-27 -3Z','#e0c493',2.4);
    path(g,'M-27 -20L15 -28L27 -9L-16 -1Z','#fae4b5',1.9);
    path(g,'M-14 -1L-19 4L-25 -3M13 -24L20 -14M-19 -16L-6 -19M-15 -13L-6 -15M6 -19L13 -14',null,1.1,'#7c614b');
    path(g,'M-4 -25L4 -5L5 24M-26 -11L21 -18L26 -9',null,4.1,ink);
    path(g,'M-4 -25L4 -5L5 24M-26 -11L21 -18L26 -9',null,1.8,'#c58950');
    dot(g,0,-15,6.7,5.6); dot(g,0,-15,5.2,4.1,PAL.accent);dot(g,-2,-16,1.7,1,'#ffa16b');
    g.restore();
  }

  function door(g,side,state,kind) {
    const p = DOOR_POS[side];
    pose(g,p.x,p.y,p.rot);
    const color = {boss:rouge,treasure:'#f7b52a',shop:'#e69c3e',challenge:'#9db5c4',
      curse:'#ae2f47',devil:'#9b2742',sacrifice:'#ad3540',secret:'#a07b5b'}[kind] || PAL.wash;
    // The edge of the page rips outwards. These tabs stay anchored when open.
    path(g,'M-52 8L-41 -4L-51 -24L-43 -29L-49 -49L-34 -46L-37 -62L40 -64L36 -51L51 -54L44 -31L53 -27L40 -8L50 6L36 -1L31 5L-31 3L-35 -1Z','#7151387d');
    path(g,'M-39 2L-45 -25L-38 -23L-41 -50L-27 -48L-26 -64L31 -64L30 -52L46 -49L39 -21L47 -23L36 2Z','#201d29',2.9);
    for(const s of [-1,1]){
      pose(g,0,0);g.scale(s,1);
      path(g,'M33 4L34 -24L31 -46L48 -56L43 -33L51 -31L42 -13L49 4Z',ivory,2.4);
      path(g,'M33 4L33 -27L42 -14Z',color);
      path(g,'M34 -23L48 -54M37 -6L41 -3M36 -11L40 -7',null,1.2);
      g.restore();
    }
    if(state==='closed'){
      path(g,'M-34 -50H33L31 0L-32 -1Z','#7d5944',1.8);
      path(g,'M-34 -39L30 -9M-30 -7L33 -41',null,13,ink);
      path(g,'M-34 -39L30 -9M-30 -7L33 -41',null,9.5,'#d3b181');
      dot(g,0,-23,10,10,ink);dot(g,0,-23,8,8,rouge);
      path(g,'M-3 -26L3 -20M3 -26L-3 -20',null,2,ivory);
    } else {
      path(g,'M-34 1L-29 -34L-23 -35L-27 -8L25 -9L22 -34L30 -37L33 0Z',blue);
      path(g,'M-28 -6L26 -7M-23 -14L20 -15M-16 -22L13 -23',null,1.5,wash);
      path(g,'M-7 -21L0 -26L6 -21M-7 -15L0 -20L6 -15',null,2.3,ivory);
    }
    if(kind!=='normal'){
      // A bookmark with a pictogram, always upright on the four edges.
      pose(g,0,-46,-p.rot);
      dot(g,0,0,15.5,15,ink);dot(g,0,0,13,13,color);
      if(kind==='treasure') {traceStar(g,0,0,10);g.fillStyle=ivory;g.fill();g.strokeStyle=ink;g.lineWidth=1.3;g.stroke();}
      else if(kind==='shop') {
        dot(g,0,0,9,9,ink);dot(g,0,0,7.4,7.4,'#ffdf73');
        path(g,'M0 -4L0 4',null,2.5);
      } else if(kind==='boss'||kind==='devil') {
        path(g,'M-5 8V5Q-14 -8 0 -9Q14 -8 5 5V8Z',ivory,1.7);
        dot(g,-3,-1,2.2,2.8);dot(g,3,-1,2.2,2.8);
        path(g,'M-2 5V8M2 5V8',null,1);
      } else drawRoomGlyph(g,{kind},0,0,1.65);
      g.restore();
    }
    if(kind==='curse'){
      for(let x=-27;x<31;x+=13){
        pose(g,x,0);path(g,'M-6 -4L1 9L6 -4Z',ivory,2);g.restore();
      }
    }
    g.restore();
  }

  // Hand-lettered cover. Cache the linen, screen-printed waves and sun just
  // like a room. The selector and its hit areas are still owned by the menu.
  let cover;
  function frontispiece(ctx) {
    if (!cover) {
      cover = document.createElement('canvas');
      cover.width = W; cover.height = H;
      const g=cover.getContext('2d'), r=mulberry32(321);
      g.fillStyle='#1b2027'; g.fillRect(0,0,W,H);
      pose(g,0,0);
      deckle(g,r,[[13,10],[944,13],[947,562],[11,565]],0.6);
      g.fillStyle='#eacc93';g.fill();g.clip();
      const grad=g.createLinearGradient(0,0,0,331);
      grad.addColorStop(0,'#dbb57e');grad.addColorStop(1,'#f5eac6');
      g.fillStyle=grad;g.fillRect(0,0,W,H);
      for(let i=0;i<40;i++) stain(g,r,r()*W,r()*340,r()*145,15+r()*47,'#9566340a');
      dot(g,672,128,74,72,'#df5c39');
      path(g,'M504 153Q592 149 626 140L710 144L795 151L684 150L612 157Z M615 174L709 169L807 174Z M86 114L160 107Q198 93 242 104L315 108L187 111Z',ivory);
      path(g,'M530 162L634 156M678 153L791 152M730 179L834 176M65 119L231 111',null,1.2,'#956343');
      bird(g,177,143,0.92,-0.2);bird(g,236,127,0.55,0.1);bird(g,698,112,0.93,0.11);bird(g,748,87,0.64,-0.19);
      // Foreground shelf of ink under the five cast members.
      path(g,'M0 235L110 242Q212 270 295 253Q418 241 512 253Q676 265 778 232L960 211V576H0Z',sea);
      path(g,'M0 279Q198 222 282 268Q356 289 465 267Q585 246 700 279L960 225V580H0Z',blue);
      path(g,'M0 323Q190 264 397 316Q486 332 646 303Q852 278 960 308V576H0Z','#1c303b');
      path(g,'M316 264Q379 280 474 259M442 279Q551 253 610 268M354 301Q406 307 422 305M708 302Q822 287 879 308',null,1.8,'#81a69c');
      lighthouse(g,221,253,-0.16);
      path(g,'M180 258L195 245L206 247L215 238L244 242L259 252L274 249L276 260Z',blue);
      breaker(g,-2,246,1.65,1);breaker(g,961,229,1.75,-1);
      breaker(g,910,285,1.13,-1);
      boat(g,711,237,1.65,0.15);boat(g,189,278,0.85,-0.08);
      for(let i=0;i<86;i++){
        const x=r()*W,y=270+r()*275;
        if(x>145 && x<807 && y>385)continue;
        g.strokeStyle='#b2cdc035';g.lineWidth=0.5+r();
        g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+9,y-3,x+7+r()*41,y-1);g.stroke();
      }
      hatch(g,r,19,15,84,50,42,'#814c335c');
      hatch(g,r,830,514,117,38,50,'#789f9c56');
      // Deliberately uneven bowls and ascenders, offset like a second colour pass.
      pose(g,338,69,-0.035);
      for(const pass of [0,1]){
        pose(g,pass ? 0 : 3,pass ? 0 : 4);
        const textInk = pass ? ink : '#ca5132';
        path(g,'M51 -16L48 86M46 29C-1 -3 -14 90 22 82Q41 80 47 56M95 24C58 31 68 92 103 81C132 74 131 15 94 24M193 -9L186 85M187 32C142 -8 130 84 159 83Q177 83 187 53M241 18C207 19 206 83 243 79C278 78 278 15 241 18',null,16,textInk);
        g.restore();
      }
      path(g,'M-3 96Q102 105 264 91Q252 97 173 99Q23 102 -3 96Z',ink);
      g.restore();
      g.font='bold 22px '+UI_SERIF;g.textAlign='center';g.fillStyle=ink;
      g.fillText('到了写信。',478,42);
      path(g,'M354 34L377 36M565 35L584 32M309 76l-15 -7M308 84l-21 3M619 75l15 -10',null,2,ink);
      g.restore();
      paperTooth(g);
    }
    ctx.drawImage(cover,0,0);
  }

  function inkMap(g,b,hot) {
    pose(g,b.x,b.y);
    path(g,'M-4 1L59 -2L68 2L111 -1L113 79L108 115L116 132L80 130L62 133L-4 130L0 102L-3 42Z',hot ? '#152c34' : '#223640ea',1.6,ink);
    path(g,'M-12 21L9 -6L16 -2L-2 25ZM94 127L112 109L119 118L104 136Z','#caae78',0.7);
    path(g,'M13 110L93 109',null,1,'#f9eaca60');
    g.restore();
  }

  function mapOpacity(b) {
    const near = a => a.x > b.x - 55 && a.y < b.y + b.h + 70;
    return near(G.player) || G.enemies.some(near) || G.eshots.some(near) ? 0.22 : 0.96;
  }
  function hudOpacity(p) {
    const width = p.charId === 'rage' || p.charId === 'dark' ? 212 : 98;
    const hearts = (Math.ceil(p.maxHp/2) + Math.ceil(p.soulHp/2))*30+20;
    const near = a => {
      const y = a.y - G.hudTop, r = (a.r || 0)+12;
      return y+r>12 && ((a.x-r<hearts && y-r<46) || (a.x-r<width && y-r<100));
    };
    return near(p) || G.enemies.some(near) || G.eshots.some(near) ? 0.28 : 1;
  }
  function hud(g,p) {
    pose(g,0,0);
    const hearts=Math.ceil(p.maxHp/2)+Math.ceil(p.soulHp/2);
    if (hearts>4 || G.hudTop) {
      g.fillStyle='#233340d9';
      g.fillRect(19,14,Math.max(100,hearts*30),30);
    }
    path(g,'M19 50L85 46L81 67L88 88L78 99L19 97L21 82L16 72Z','#243844e8');
    if(p.charId==='dark'||p.charId==='rage')path(g,'M77 66L205 64L197 96L75 95Z','#243844ed');
    g.restore();
  }

  const bossTitles = {
    gluttono:'饕餮之书', duodeno:'卷尺蠹虫', larvato:'邮票夜蛾', chubbler:'独眼信箱',
    osseo:'漂流骸骨', mortuum:'灯塔守夜人', utero:'折纸心脏', sanguino:'三眼墨章',
    infernus:'焚信炉', seraphim:'白羽信使', auricus:'金印国王', umbra:'无名鲸影',
    mega_dodo:'邮差之王', dumate:'蓝色回执',
  };
  function bossMeter(g,boss) {
    pose(g,W/2,H-36);
    const ratio=clamp(boss.hp/boss.maxHpRef,0,1);
    path(g,'M-168 -7L-110 -5L-83 -26L-21 -24L57 -28L84 -25L97 -6L157 -9L171 8L94 11L-164 10Z',ink,2);
    path(g,'M-153 7L155 6M-151 -4L154 -5',null,1,'#bd9674');
    g.fillStyle='#533734';g.fillRect(-150,-2,300,7);
    g.fillStyle=ivory;g.fillRect(-150,-2,300*(boss.hpLag ?? ratio),7);
    g.fillStyle=boss.rage ? '#fc8140' : '#e34e38';g.fillRect(-150,-2,300*ratio,7);
    path(g,'M-3 -3L0 1L3 -3Z',ivory);
    g.fillStyle=ivory;g.font='bold 14px '+UI_SERIF;
    const title = bossTitles[boss.def.id] || boss.name;
    const label = (boss.miniboss ? '小 · ' : '') + title + (boss.rage ? ' · 狂暴' : '  ' + boss.def.name);
    g.textAlign='center';g.fillText(label,0,-10,148);
    g.restore();
  }

  function wreck(g,x,y) {
    pose(g,x,y,-0.24);
    path(g,'M-58 -17L22 -13L55 -22L34 9L-38 16Z',blue,2);
    path(g,'M-18 -11L-10 -78M-38 -62L21 -53M18 -10L21 -44',null,3.3);
    path(g,'M-36 -61Q-24 -49 -48 -31L-36 -34L-33 -26L-23 -32L-19 -23L-12 -28L6 -22Q19 -40 20 -53Z',ivory,1.8);
    path(g,'M-8 -76Q-25 -86 -37 -80L-34 -77L-42 -73L-8 -68Z',rouge,1.7);
    path(g,'M-29 -59L6 -26M-7 -56L-31 -33M-47 -10L-20 -8M2 -7L27 -10',null,1.7,sea);
    g.restore();
  }
  function tail(g,x,y) {
    pose(g,x,y,0.34);
    path(g,'M-18 2Q1 -35 -19 -50Q-44 -56 -54 -83Q-15 -82 -5 -65Q-3 -96 36 -105Q38 -62 3 -51Q13 -23 40 -7Z',blue,2.4);
    path(g,'M-46 -78Q-28 -58 -18 -59M-44 -72L-30 -65M31 -96Q32 -74 6 -60M-7 -45L-3 -22M-3 -43Q-2 -30 4 -22',null,1.6,wash);
    path(g,'M-28 -6Q-36 -21 -42 -15Q-41 -32 -21 -20Q-20 -34 -7 -40Q-11 -28 0 -15Q6 -26 14 -27Q8 -20 22 -8L44 5Z',ivory,2,blue);
    dot(g,-34,-38,2.1,5,sea,-0.45);dot(g,17,-45,2.5,4,sea,0.65);
    g.restore();
  }

  function glider(g) {
    pose(g,475,237,-0.06);
    g.setLineDash([4,6]);
    path(g,'M-237 5C-108 41 -131 -62 -76 -39C-25 -15 -125 29 -100 -10Q-91 -26 -42 -16',null,1.6,'#4c64638c');
    g.setLineDash([]);
    path(g,'M-38 -21L26 -37L-13 -2L-17 -12L-26 -5L-25 -16Z',ivory,1.7,blue);
    path(g,'M-26 -6L-25 -15L22 -35L-17 -12Z',wash,1.3,blue);
    path(g,'M-10 -8L3 -19M-12 -11L-6 -15',null,1.3,rouge);
    g.restore();
  }


  // The folded frame fits both small tooltips and the pause inventory.
  // Trace the variable-size contour directly to keep the Path2D cache bounded.
  function panel(g,x,y,w,h) {
    g.save(); g.lineJoin='round';
    g.beginPath();
    g.moveTo(x+1,y+4);g.lineTo(x+12,y-1);g.lineTo(x+w-20,y+1);g.lineTo(x+w,y-2);
    g.lineTo(x+w-1,y+h-12);g.lineTo(x+w-10,y+h+1);g.lineTo(x+17,y+h-1);g.lineTo(x,y+h+1);
    g.closePath();
    g.fillStyle='#1a3340f7';g.fill();
    g.lineWidth=2;g.strokeStyle='#191928';g.stroke();
    g.setLineDash([7,4]);g.strokeStyle='#cfb68bc4';g.lineWidth=1;
    g.strokeRect(x+5,y+5,w-10,h-10);g.setLineDash([]);
    g.translate(x+w,y+h);
    path(g,'M-16 1L0 -16L-1 -1Z','#deb879',1.5);
    g.restore();
  }

  function hatchDoor(g,td,hard) {
    pose(g,td.x,td.y);
    shadow(g,0,15,35);
    path(g,'M-32 -10L-19 -21L21 -19L33 -8L26 17L-22 19L-32 10Z',hard?'#aa3027':PAL.wall,2.7);
    path(g,'M-25 -7L-19 -14L21 -14L26 -5L19 12L-17 13Z','#161627',1.4);
    path(g,'M-19 -7H19M-15 -2H16M-12 3H12',null,1.6,hard?'#ec815b':PAL.wash);
    const dy = 2 * Math.sin(performance.now()/220);
    pose(g,0,dy);
    path(g,'M-7 -5L0 0L7 -5M-6 2L0 7L6 2',null,2.6,ivory);
    g.restore();
    if (hard) {
      for (let i=0;i<10;i++) {
        const a=i*TAU/10;
        pose(g,29*Math.cos(a),18*Math.sin(a),a);
        path(g,'M-4 -5L8 0L-4 5Z','#ffb697',1.6);
        g.restore();
      }
    }
    g.restore();
  }

  function intro(g,alpha,fi) {
    pose(g,W/2,151,-0.025);
    g.globalAlpha = alpha;
    path(g,'M-124 -11Q-16 -24 119 -14L109 0L129 18L-123 22L-111 4Z',PAL.wall,2.4);
    path(g,'M-81 26Q-10 21 85 22M-70 29L-16 26',null,1.7,rouge);
    g.fillStyle=ivory;g.textAlign='center';g.textBaseline='middle';
    g.font='bold 20px '+UI_SERIF;
    const num = ['一','二','三','四','五','六','七','八','九','十','十一','十二'][fi.num-1];
    g.fillText('第'+num+'页　'+FLOOR_NAMES[fi.num-1],0,3,208);
    const pen = HANDWRITING[(fi.num-1)%HANDWRITING.length];
    g.font = pen[2] + '18px ' + UI_SERIF;
    g.lineWidth = 5; g.strokeStyle = PAL.wall;
    g.strokeText(FLOOR_LETTERS[fi.num-1],0,48,500);
    g.fillStyle = ivory;
    g.fillText(FLOOR_LETTERS[fi.num-1],0,48,500);
    g.font = 'bold 16px ' + UI_SANS;
    if (fi.hard) {
      g.strokeStyle='#722c29';
      g.strokeText('危险之路　·　敌人更强　宝物翻倍',0,80,420);
      g.fillText('危险之路　·　敌人更强　宝物翻倍',0,80,420);
    }
    if (fi.curse) {
      const curse = FLOOR_CURSES[fi.curse];
      const text = curse.name+'　·　'+curse.desc;
      g.strokeStyle='#48315a';
      g.strokeText(text,0,fi.hard?110:80,540);
      g.fillText(text,0,fi.hard?110:80,540);
    }
    g.restore();
  }
  return { panel, hatchDoor, bake, rock, door, intro, frontispiece, hudOpacity, hud, inkMap, bossMeter, mapOpacity };
})();
