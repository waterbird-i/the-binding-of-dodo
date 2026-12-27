'use strict';
// A miniature at the foot of each letter. The drawing can be reflected,
// but keeps both the centre of the spread and the south door unpainted.
function drawPageMargin(g, r, room, depth, theme) {
  const {pose, path, dot} = Sketch;
  const {wall, wash, accent} = theme;
  const cream = '#fff4d3', pen = '#292436', gold = '#ffd27b';
  const boss = room.kind === 'boss';
  const night = depth === 6 || depth === 9 || depth === 12;
  pose(g,0,0);
  if (room.kind !== 'start' && r() < 0.5) { g.translate(W,0); g.scale(-1,1); }
  const sky = boss ? '#9e3644' : night ? wall : wash;
  // A second printing pass, slightly out of register.
  pose(g,250 + r()*104,57+r()*12, -0.08);
  const size = boss ? 51 : 32;
  dot(g,-1,2,size+1,size,cream);
  dot(g,1,0,size,size,boss ? '#c34031' : night ? gold : accent);
  if (night && !boss) dot(g,12,-8,27,27,theme.floor);
  path(g,'M-122 4Q-80 1 -62 -3Q-50 -14 -29 -3L59 4L-26 9L-64 6Z M-26 18L42 12L61 15L112 14L47 20Z',cream);
  path(g,'M-96 8L-25 7M-7 18L47 17M60 20L104 17',null,1,wall);
  g.restore();
  for (let i=0;i<15;i++) {
    pose(g,120+r()*744,27+r()*63,r()*0.3);
    if (depth===2) path(g,'M0 0L-6 13M4 -5L1 2',null,1.5,wash);
    else if (night || depth>=10) path(g,'M-5 0Q0 0 0 -7Q0 0 5 0Q0 0 0 7Q0 0 -5 0Z',i%2?cream:accent);
    else path(g,'M-9 -2Q-1 -2 0 2Q4 -4 11 -3',null,1.4,sky);
    g.restore();
  }

  const hills = [3,7,9,10,11].includes(depth);
  path(g,hills ? 'M0 451L81 470L144 448L260 515L351 553H581Q761 488 783 505L880 436L969 476V587H0Z'
    : 'M0 463Q79 523 121 494Q172 469 219 521L374 564H591L797 492Q848 524 886 484L969 446V586H0Z',wash,1.8,wall);
  // Distant row of windows and chimneys on the opposite shore.
  for(let i=0;i<10;i++){
    const x=30+i*25, y=465+r()*29+i*4;
    pose(g,x,y,(r()-.5)*.13);
    if(depth===5 || depth===8){
      path(g,'M-6 40Q-28 -56 5 -24Q20 -11 2 8L4 34ZM3 37Q-1 -6 19 2Q38 9 9 38Z',wall,1.6);
      path(g,'M0 25L-5 -13M4 24L19 9',null,1.3,cream);
    } else {
      path(g,'M-15 66L-14 -2L1 -20L16 -3L14 69Z',wall,1.8);
      path(g,'M-20 0L1 -21L19 1L8 -4L1 -11L-11 -1Z', i%3?wash:accent,1.4);
      path(g,'M-8 5L-3 4L-3 13H-8ZM4 4H9L8 13L4 12Z',i%3?cream:gold);
    }
    g.restore();
  }
  pose(g,796 + r()*29,532, (r()-.5)*.09);
  // Each motif has a separate silhouette. Everything here is baked, never
  // regenerated during animation or while replaying the combat simulation.
  switch(depth) {
    case 2: // Windblown umbrella and pier
      path(g,'M-116 -7L77 -28L86 -17L-110 1ZM-88 -24L-77 -26L-73 17H-85ZM45 -40L55 -44L63 12H49Z',wall,2);
      pose(g,-18,-74,-.35);
      path(g,'M0 -52L1 38Q0 53 -12 50Q-20 48 -16 40',null,5,pen);
      path(g,'M-75 9Q-55 -47 0 -45Q57 -42 78 8Q62 -3 45 11Q25 1 6 13Q-19 2 -35 10Q-53 0 -75 9Z',accent,3);
      path(g,'M-35 10Q-30 -31 0 -45Q-8 -20 6 13Q-19 2 -35 10M45 11Q31 -32 0 -45Q57 -42 78 8Q62 -3 45 11',cream,1.7);
      path(g,'M-50 -4L-43 -11M-58 -2L-51 -9M27 -7L36 -1',null,1.5);
      g.restore();
      break;
    case 3:
      path(g,'M-112 0Q-123 -52 -64 -46T-20 -88M-52 -51L-63 -66L-69 -47L-47 -32Z',accent,2);
      path(g,'M-23 -127L21 -98L-13 -43L-54 -91Z',cream,2.8);
      path(g,'M-23 -127L-13 -43L-54 -91L21 -98Z',accent,1.6);
      path(g,'M-8 -59L29 -71L59 -42L23 -8Z',gold,2.3);
      path(g,'M-8 -59L59 -42L23 -8L29 -71Z',wall,1.4);
      break;
    case 4:
      path(g,'M-151 -32L-50 -65L-59 -46L-40 -47L-47 -37Q-126 -28 -115 14H-148ZM92 -63L-1 -64L9 -58L-7 -48L15 -43Q73 -39 65 10H96Z',wall,2.3);
      path(g,'M-115 -48V-99M64 -70V-119M-143 -56Q-114 -120 -50 -78L-44 -73M9 -76L64 -110L102 -93',null,3);
      path(g,'M-76 -52L-94 -6M47 -57L42 -49M62 -55L54 -44M-37 -42L-21 -35L-14 -33',null,2.4,cream);
      path(g,'M65 -119Q92 -131 104 -118L89 -111L96 -104L66 -109Z',accent,2);
      break;
    case 5:
      pose(g,-25,-54,.58);
      path(g,'M-34 42Q-47 -17 -16 -26L-16 -61H16L15 -25Q48 -19 36 43Q-4 53 -34 42Z','#85beb1',3.1);
      path(g,'M-19 -65L17 -66L17 -55H-18ZM-13 -67L-14 -78L12 -77L11 -66',gold,2);
      path(g,'M-18 -14L22 -14L19 29L-20 31Z',cream,1.9);
      path(g,'M-18 -14L2 9L22 -14M-27 -8Q-34 17 -28 24',null,2,wall);
      dot(g,2,5,6,6,accent);
      g.restore();
      break;
    case 6:
      path(g,'M-24 -89L-265 -136L-216 -44Z', '#fff2a780');
      path(g,'M-43 7L-27 -78H3L22 3ZM-39 -77L-32 -86H7L15 -76Z',cream,2.6);
      path(g,'M-35 -34L7 -58L10 -42L-38 -13ZM-29 -63L-5 -79H2L6 -69L-33 -47Z',accent,1.5);
      path(g,'M-29 -84V-107H4L5 -84Z',gold,2.7);
      path(g,'M-43 -106L-13 -132L17 -105ZM-22 -1V-25Q-9 -34 -6 -22V-1Z',wall,2);
      path(g,'M-21 -105V-86M-4 -106V-86M-13 -131V-142',null,2.2);
      break;
    case 7:
      path(g,'M-96 3V-74L-16 -124L65 -72V3Z','#a5bc94',3);
      path(g,'M-96 -74L65 -72M-16 -124V5M-65 -73L-16 -124L33 -73M-65 -73V2M33 -73V2M-94 -39H62',null,3.4,wall);
      for(let i=0;i<5;i++){
        pose(g,-77+i*31,-6-r()*29,i*.27-.5);
        path(g,'M0 54V0Q-23 4 -23 -22Q-7 -27 0 -13Q12 -30 25 -18Q21 -2 0 0', i%2?cream:accent,1.9);
        g.restore();
      }
      break;
    case 8:
      path(g,'M-49 6C-146 -37 -83 -104 -143 -104Q-134 -134 -99 -107C-71 -84 -91 -31 -41 -41C-104 -140 41 -167 13 -45C73 -103 106 -14 49 2Q43 -26 32 -7Z',wall,2.8);
      path(g,'M-52 -61Q-68 -110 -32 -117M-133 -110Q-101 -117 -97 -72M-93 -65Q-81 -39 -63 -35',null,2.5,wash);
      for(let i=0;i<6;i++)dot(g,-90+i*6,-48+i*7,3,4,cream);
      path(g,'M-24 -56L21 -66L28 -31L-16 -21ZM-24 -56L2 -42L21 -66',cream,2);
      dot(g,2,-41,5,5,accent);
      break;
    case 9:
      path(g,'M-130 -9V-56L-54 -58V-81H-35L-41 -56L-3 -56V-96H50V-14Z',wall,2.5);
      path(g,'M-14 -93V-102H58V-93ZM8 -80H39V-59H8ZM-65 -35H-17V-22H-65Z',gold,2.3);
      for(let i=0;i<4;i++){dot(g,18-i*40,-12,15,15,pen);dot(g,18-i*40,-12,9,9,wash);}
      path(g,'M-41 -87C-50 -117 -105 -91 -95 -129Q-81 -111 -70 -136Q-65 -116 -43 -121Q-27 -110 -41 -87Z',accent,2);
      break;
    case 10:
      for (const s of [-1,1]) {
        pose(g,-15,-61);g.scale(s,1);
        path(g,'M3 0Q59 -13 90 -67Q89 -10 60 -10L79 -15Q55 24 28 12L42 17Q30 34 6 17Z',cream,2.2,wall);
        path(g,'M26 2Q52 -4 70 -24M34 6L53 2',null,1.5,wash);
        g.restore();
      }
      path(g,'M-53 -71L18 -80L26 -28L-45 -22ZM-53 -71L-10 -48L18 -80',gold,2.5);
      dot(g,-10,-48,8,8,accent);
      break;
    case 11:
      path(g,'M-55 4L-54 -84L-9 -140L29 -84L36 4Z',wall,3);
      path(g,'M-65 -81L-9 -145L41 -81L-11 -98ZM-61 -10H39V0H-61Z',wash,2.4);
      dot(g,-11,-55,32,32,gold);dot(g,-11,-55,26,26,cream);
      for(let i=0;i<12;i++)dot(g,-11+Math.sin(i*Math.PI/6)*22,-55+Math.cos(i*Math.PI/6)*22,1.8,1.8,wall);
      path(g,'M-10 -73L-11 -55L2 -46M-9 -142V-154',null,3.5);
      break;
    case 12:
      path(g,'M-141 -45C-122 -100 -5 -102 32 -61Q78 -41 93 -103Q60 -110 57 -137Q87 -134 98 -117Q110 -142 132 -144Q131 -116 105 -106C100 -11 28 7 -80 -4Q-151 -5 -141 -45Z',wall,2.7);
      path(g,'M-140 -36Q-119 -15 -39 -24Q-56 3 -121 -9Z',cream,1.8);
      dot(g,-97,-45,6,6,cream);dot(g,-97,-44,4,4,pen);
      for(let i=0;i<5;i++){
        pose(g,-103+i*25,-79-(i%3)*7);
        path(g,'M-12 7V-11L1 -27L13 -12V5Z',wash,1.8);
        path(g,'M-6 -8H4V-1H-6Z',gold);
        g.restore();
      }
      path(g,'M-48 -50Q-5 -46 -3 -23Q-38 -25 -48 -50',wash,1.8);
      break;
  }
  g.restore();
  path(g,'M-4 486Q31 510 106 508L166 531L199 526Q277 559 425 548L554 546L707 535Q754 515 819 520L878 490L884 503L970 469V588H-6Z',boss?'#582738':wall,2);
  path(g,'M40 514L128 525L156 538M110 534L163 547M196 539Q273 558 349 553M632 551L733 537M810 533Q854 511 874 510L931 501M884 517L922 507',null,2,cream);
  for(let i=0;i<46;i++){
    const x=r()*W, y=546+r()*15;
    dot(g,x,y,1+r()*7,.9,i%3?wash:gold,-.12);
  }
  g.restore();
}
