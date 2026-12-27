'use strict';

// 邮局只记虚构的镇志。结局另放在结算页，翻看往事不会泄露隐藏挑战。
const OPENING_LINES = [
  '蓝鲸城来接大家搬家了。',
  'dodo 发完所有船票，没找到自己的。',
  '他的名字，只出现在「寄出地」那一栏。',
  '一滴眼泪落下去，地下有人敲了两下。',
];
const POST_OFFICE = [
  ['dodo，到了写信。',
    'dodo 的笑，是别人替他画的。眼泪，是他自己长出来的。',
    '很多年前，dodo 镇的邮局漏雨。小满来寄信，等得无聊，',
    '就在一张退信单的背面画了个小人。圆脑袋，两条腿，',
    '头顶一根翘起来的毛。画到嘴巴的时候，邮局的钟响了，',
    '她手一抖，画出一道歪歪的笑。',
    '“喂，能替我把信送到吗？”',
    '纸上的小人挎起比自己还大的邮包，答了一声，“能。”'],
  ['嘟，嘟。',
    '他敲门总是轻轻两下。嘟，嘟。人们听见就知道，信到了。',
    '后来，镇上的人索性也管他叫 dodo。',
    'dodo 认得很奇怪的地址。“给每天把面包烤焦的那个人”，',
    '他知道该往哪儿走。“给上次借我一把伞、说不用还的人”，',
    '他也送到过。每到雨季，脸上的笑被淋淡了，收信的人就',
    '顺手拿笔给他描一描。几十年下来，那条线又黑又粗，',
    '还是歪的。'],
  ['蓝鲸城靠了岸',
    '有一年，海水涨过了邮局的第三层台阶。蓝鲸城靠了岸。',
    '它有一副很大的肚子，能装下整条街，给每扇窗都留一处',
    '能看见海的位置。搬家的那天，dodo 负责发船票。',
    '面包师有一张，小满有一张。连邮局门口那棵总把信箱顶歪',
    '的树，都有一张。发完最后一张，他才发现自己还站在岸上。',
    '他从头翻了一遍名册。找到了。第一页，最上面，',
    '端端正正写着他的名字。'],
  ['末班船离岸后，划去原址',
    '寄出地　dodo 镇　　　　　　　收件人　全镇居民',
    '他又往后翻了两遍。邮差的签名写满了每一页，',
    '乘客的名册上却找不到他。小满已经是个老太太了。',
    '她隔着船舷喊，“到了，记得给我写信啊！”',
    'dodo 照旧笑着，举起手来。等船上的人都挥完了手，',
    '他才小声问了一句。',
    '“可是，谁来接我呀？”'],
  ['查无此人',
    '一滴水落在退信单上。蓝墨水化开了，底下浮出一行',
    '歪歪扭扭的铅笔字。那是小满小时候写的。',
    '“给 dodo。谢谢你昨天冒雨来接我。”',
    '原来，这么多年，也有人给他写信。分信机每次读到',
    '“dodo”，就把这个名字抄进寄出地。剩下的收件人一栏',
    '空空的。每一封都盖上了同一枚蓝印。查无此人。',
    '脚下传来轻轻的两声。嘟，嘟。'],
  ['十二层退信',
    '他用袖子蹭了蹭脸。笑还在。',
    '那行“划去原址”倒是花了。',
    '他掀开地板上的投信口。底下是整整十二层退信。',
    '蓝墨水从信封上爬下来，长出牙齿，挡住了去路。',
    'dodo 挎好邮包，跳了下去。'],
];
const FLOOR_LETTERS = [
  '给 dodo。谢谢你昨天冒雨来接我。',
  '伞留在第三个花盆底下。下次别淋着了。',
  '你上回说想尝尝没烤焦的。今天成了，快来。',
  '别走桥，桥塌了。走远路吧，我等你。',
  '我家搬了。你怎么又是第一个找到我的？',
  '邮差先生，我已经会写你的名字啦。嘟、嘟。',
  '你脸上那条线淡了。下回来，我给你补上。',
  '听说要搬家了。你喜欢靠窗，还是靠门？',
  '给你留了靠门的。你老爱听外头的脚步声。',
  '今天试着自己去寄信，才知道那条坡有多长。',
  '我在新门上也装了铃。你敲两下试试。',
  '小满奶奶说，你总能找到我们。这回换我们来找你。',
];
const HANDWRITING = [
  ['收到。明天我还来。', '#c7dfeb', ''],
  ['查无此人？我就在这儿！', '#ffaf8a', 'bold '],
  ['把灯关了吧。我认得路。', '#c4bbe4', 'italic '],
  ['这一小角别撕掉。上面有我的名字。', '#f3ede0', ''],
  ['我押最后一枚硬币。明天还有人来信。', '#efd297', 'bold italic '],
];
const LAST_LETTER = [
  ['最后一班船',
    '地底最深处，历年被人描过的笑脸一张张叠起来，',
    '成了 MEGA dodo。它两只手撑着屋顶，',
    '两只手死死攥着门框。',
    '“只要邮局还开着，明天就会有人来。”',
    '“可他们已经给咱们留了门。”'],
  ['已送达',
    '大手松开了。dodo 在最后一封信的背面写下“我到了”，',
    '把自己折进信封。',
    '第二天清早，小满听见新门上响了两声。',
    '她打开门，一张湿漉漉的笑脸从信封里钻了出来。'],
];
const OLD_ADDRESS = [
  LAST_LETTER[0],
  ['此处仍有人收信',
    '蓝光劈开了 dodo 出生的那张退信单。小邮差没能走出去。',
    '纸片顺着水流，飘进了蓝鲸城的每一只信箱。',
    '第二天，小满在自家新门牌下面，添了三个小字。',
    '面包师也添了。整条街都添了。',
    '新址　蓝鲸城 · 第七街　　　旧址　dodo 镇',
    '投递状态　仍可投递'],
  ['多年以后',
    '一个小孩在信封上只写了一个名字。分信机咔嗒响了一声，',
    '第一次把这封信送对了地方。',
    '“dodo？”',
    '整条街的门铃都响了两下。'],
];

const POST_BOX = { x: 24, y: 20, w: 184, h: 54 };
const REREAD_BOX = { x: 126, y: 78, w: 210, h: 56 };
const MAIL_BUTTONS = {
  prev: { x: 146, y: 440, w: 184, h: 62 },
  close: { x: 356, y: 440, w: 248, h: 62 },
  next: { x: 630, y: 440, w: 184, h: 62 },
};

function drawMailButton(b, label, kind, gold = false) {
  const hot = G.hover.kind === kind;
  ctx.save();
  if (!hot && !gold) {
    Tidebook.panel(ctx,b.x,b.y,b.w,b.h);
  } else {
    ctx.fillStyle = hot ? '#fff2ba' : '#efcf87';
    ctx.strokeStyle = '#603c2a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(b.x, b.y, b.w, b.h, 7);
    else ctx.rect(b.x, b.y, b.w, b.h);
    ctx.fill(); ctx.stroke();
    ctx.setLineDash([6,4]);
    ctx.lineWidth=1;
    ctx.strokeRect(b.x+5,b.y+5,b.w-10,b.h-10);
    ctx.setLineDash([]);
  }
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = 'bold 17px ' + UI_SERIF;
  ctx.fillStyle = gold || hot ? '#33281f' : '#ffedcd';
  if (Array.isArray(label)) {
    ctx.font = 'bold 15px ' + UI_SERIF;
    ctx.fillText(label[0], b.x + b.w / 2, b.y + b.h / 2 - 12, b.w - 16);
    ctx.font = '13px ' + UI_SANS;
    ctx.fillText(label[1], b.x + b.w / 2, b.y + b.h / 2 + 11, b.w - 12);
  } else ctx.fillText(label, b.x + b.w / 2, b.y + b.h / 2, b.w - 16);
  ctx.restore();
}

function openMail(kind) {
  releaseInput();
  const pages = kind === 'intro' ? [['dodo，到了写信。', ...OPENING_LINES]]
    : kind === 'story' ? POST_OFFICE
    : kind === 'ending' ? (G.dumateWin ? OLD_ADDRESS : LAST_LETTER)
    : FLOOR_LETTERS.slice(0, G.floorNum).map((line, i) => ['第 ' + (i + 1) + ' 封退信', line]);
  G.mail = { kind, pages, index: kind === 'archive' ? pages.length - 1 : 0 };
}

function mailHit(x, y) {
  const m = G.mail;
  if (m.index > 0 && insideBox(x, y, MAIL_BUTTONS.prev)) return 'prev';
  if (m.index + 1 < m.pages.length && insideBox(x, y, MAIL_BUTTONS.next)) return 'next';
  if (insideBox(x, y, MAIL_BUTTONS.close)) return 'close';
  return null;
}

function turnMail(action) {
  const m = G.mail;
  if (action === 'prev') m.index = Math.max(0, m.index - 1);
  if (action === 'next') m.index = Math.min(m.pages.length - 1, m.index + 1);
  if (action !== 'close') return;
  G.mail = null;
  releaseInput();
  if (m.kind === 'intro') {
    META.introSeen = true;
    metaSave();
    startRun();
  }
}

function renderMail() {
  const { kind, pages, index } = G.mail;
  const [title, ...lines] = pages[index];
  ctx.save();
  ctx.fillStyle = 'rgba(9,7,5,0.88)'; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#f1e6cb'; ctx.fillRect(94, 34, W - 188, H - 68);
  ctx.strokeStyle = '#8e6040'; ctx.lineWidth = 2;
  ctx.strokeRect(107, 47, W - 214, H - 94);
  ctx.fillStyle = '#925034'; ctx.font = 'bold 16px ' + UI_SANS;
  ctx.textAlign = 'left';
  ctx.fillText(kind === 'archive' ? '退信簿' : 'dodo 镇 · 旧邮局', 142, 86);
  ctx.textAlign = 'right'; ctx.fillText((index + 1) + ' / ' + pages.length, W - 142, 86);
  ctx.textAlign = 'center';
  ctx.font = 'bold 28px ' + UI_SERIF; ctx.fillStyle = '#452c20';
  ctx.fillText(title, W / 2, 138);
  const short = kind === 'archive' || kind === 'intro';
  const gap = short ? 50 : 35;
  const y = 288 - (lines.length - 1) * gap / 2;
  ctx.font = (short ? HANDWRITING[index % 5][2] + '22px ' : '18px ') + UI_SERIF;
  ctx.textAlign = short ? 'center' : 'left';
  lines.forEach((line, i) => {
    const yy = y + i * gap;
    ctx.fillStyle = '#d8c7a8'; ctx.fillRect(143, yy + 9, W - 286, 1);
    ctx.fillStyle = short ? '#304e65' : '#44372e';
    ctx.fillText(line, short ? W / 2 : 147, yy, W - 294);
  });
  if (index) drawMailButton(MAIL_BUTTONS.prev, '← 上一页', 'prev');
  if (index + 1 < pages.length) drawMailButton(MAIL_BUTTONS.next, '下一页 →', 'next');
  const label = kind === 'intro' ? (IS_TOUCH ? '跳过 · 开始投递' : 'Enter 跳过 · 开始投递')
    : kind === 'archive' ? '返回暂停页' : kind === 'story' ? '返回标题' : '返回结算';
  drawMailButton(MAIL_BUTTONS.close, label, 'close', true);
  ctx.restore();
}

// 普通房只在第一次进门时尝试摆一封信，避开门道、障碍、敌人和玩家。
function placeLetter(room) {
  G.letter = null;
  if (room.kind !== 'normal' || room.cleared || room.letterPlaced) return;
  room.letterPlaced = true;
  G.letter = findLetterSpot(G, room);
}

function findLetterSpot(G, room) {
  const spots = [];
  for (let cy = 1; cy < ROWS - 1; cy++) for (let cx = 2; cx < COLS - 2; cx++) {
    const x = FLOOR_X + (cx + 0.5) * TILE, y = FLOOR_Y + (cy + 0.5) * TILE;
    if (dist(x, y, G.player.x, G.player.y) < 130 ||
        Object.values(DOOR_POS).some(d => dist(x, y, d.x, d.y) < 150) ||
        G.enemies.some(e => dist(x, y, e.x, e.y) < e.r + 60) ||
        room.rocks.some(r => Math.hypot(r.cx - cx, r.cy - cy) < 1.4)) continue;
    spots.push({ x, y });
  }
  if (!spots.length) return null;
  return withRng(floorSeed(G.runSeed, G.floorNum, room.seed ^ 0x5e41), () => pick(spots));
}

// Each full boss may send one urgent letter at half health. It belongs to
// this fight only, even in the consecutive final encounters.
function sendUrgentLetter(G, boss) {
  if (boss.miniboss || boss.sentLetter || G.room.kind !== 'boss') return;
  boss.sentLetter = true;
  const spot = findLetterSpot(G, G.room);
  if (spot) G.letter = { ...spot, urgent: true };
}

function stampLetter(G, x, y, a, len, radius) {
  const l = G.letter;
  if (!l || l.angle != null || !segCircleHit(x, y, a, len, l.x, l.y, 18 + radius)) return;
  l.angle = a;
  SFX.stamp();
  l.fromX = G.player.x; l.fromY = G.player.y;
  spawnSplash(G, l.x, l.y, '#8cc9eb');
}

function replyToLetter(G) {
  const l = G.letter, p = G.player;
  if (!l || l.angle == null || dist(l.fromX, l.fromY, p.x, p.y) < TILE) return;
  G.letter = null;
  G.fold = makeFold(l, p);
  SFX.fold();
  // 只复制这一轮的主弹外形和基础伤害，不调用主动、分裂、爆炸或再次盖章。
  const n = p.multishot;
  const damage = p.damage * rageDmgMul(p) * 0.5;
  for (let i = 0; i < n; i++) {
    const angle = l.angle + (i - (n - 1) / 2) * (p.laser ? 0.15 : 0.16);
    if (p.laser) {
      const len = Math.min(p.range + 220, beamWallHit(l.x, l.y, angle).t);
      const d = damage * 3.6 * (n > 1 ? 0.72 : 1) * (p.piercing ? 1.12 : 1) * (p.spectral ? 1.12 : 1);
      spawnBeam(G, l.x, l.y, angle, len, 4 + p.tearSize * 1.05 + p.damage * 0.85, true, d, { reply: true });
    } else {
      G.tears.push({
        x: l.x, y: l.y, vx: Math.cos(angle) * p.shotSpeed, vy: Math.sin(angle) * p.shotSpeed,
        r: p.tearSize, damage, traveled: 0, range: p.range, reply: true, color: '#afe2f9',
        piercing: p.piercing, spectral: p.spectral, hitSet: p.piercing ? new Set() : null,
        explosive: 0, selfHarm: false, split: 0, dead: false,
      });
    }
  }
  spawnSplash(G, l.x, l.y, '#efe2ab');
}

function drawLetter(g) {
  if (G.fold) drawFold(g, G.fold);
  const l = G.letter;
  if (!l) return;
  const stamped = l.angle != null;
  const ready = stamped && dist(l.fromX, l.fromY, G.player.x, G.player.y) >= TILE;
  if (stamped) drawPostRoute(g,l,G.player);
  g.save();
  g.translate(l.x, l.y);
  const {path, dot} = Sketch;
  g.lineJoin='round';
  Sketch.shadow(g,0,17,27);
  path(g,'M-24 -15L21 -17L24 15L-22 17Z',ready?'#fff8bd':'#f2ce8d',2.3);
  path(g,'M-21 15L-2 -3L22 14M-23 -14L1 5L21 -16Z','#fff1c5',1.8,'#835536');
  path(g,'M-19 11L-13 10M-18 8L-11 7M13 -11L18 -12',null,1.3,'#965955');
  if (l.urgent && !stamped) {
    path(g,'M-20 -16L-15 -16L-22 -8ZM-11 -16L-6 -16L-22 0L-22 -5ZM19 15L13 15L22 6ZM9 15L4 15L22 -3L22 2Z','#cc4430');
    path(g,'M-12 -28L-3 -22M0 -32L1 -24M13 -29L7 -23',null,2.6,'#a23321');
  }
  if(!stamped) {
    dot(g,1,3,5.3,5.5,'#713528');
    dot(g,1,2,4.2,4.5,'#db593a');
    path(g,'M-1 2L1 4L3 1',null,1.4,'#fff5d9');
  }
  if (stamped) {
    g.strokeStyle = '#275882'; g.lineWidth = 3;
    g.beginPath(); g.arc(0, 0, 12, 0, TAU); g.stroke();
    g.save(); g.rotate(l.angle); g.fillStyle = ready ? '#9be7fa' : '#548ec0';
    g.strokeStyle = '#102f45';
    g.beginPath(); g.moveTo(24, -5); g.lineTo(38, -5); g.lineTo(38, -12);
    g.lineTo(53, 0); g.lineTo(38, 12); g.lineTo(38, 5); g.lineTo(24, 5);
    g.closePath(); g.fill(); g.stroke(); g.restore();
  }
  if (G.floorNum === 1 && !l.urgent) {
    g.textAlign = 'center'; g.font = 'bold 13px ' + UI_SANS;
    g.strokeStyle = '#2a2118'; g.lineWidth = 4; g.fillStyle = '#fae7b0';
    const hint = ready ? '开火折纸 · 拦截敌弹' : stamped ? '移开一格 · 拉出折痕' : '射穿信封 → 移一格 → 开火';
    const crowded = G.enemies.some(e => Math.abs(e.x-l.x)<82 && Math.abs(e.y-l.y-40)<32);
    const y = crowded && l.y > 130 ? -43 : 46;
    g.strokeText(hint, 0, y); g.fillText(hint, 0, y);
  }
  g.restore();
}
