{
const $ = id => document.getElementById(id), app = $('app'), KEY = 'aetheria-duel';
const wait = ms => new Promise(r => setTimeout(r, ms));
const tally = a => a.reduce((o, id) => (o[id] = (o[id] || 0) + 1, o), {});
const calm = matchMedia('(prefers-reduced-motion: reduce)');
let S, last, view = 'map', sel = null, ask = null, busy = false, quit = false, q = '', kind = '', note = '', seen = null;

const foeBy = id => FOES.find(f => f.id === id);
const fresh = () => ({ level: 0, own: {}, deck: [], wins: [], lp: 4000, use: 'mine', G: null, foe: null, result: null });
// Nhận cả tiến trình của bản cũ: đổi mã lá trùng tên, trùm cũ 'god' nay là 'bo6', mỗi lá tối đa 3 bản
function load(d) {
  const s = { ...fresh(), ...d }, now = id => ALIAS[id] || id, boss = x => x === 'god' ? 'bo6' : x, own = {}, n = {};
  for (const [id, k] of Object.entries(s.own)) if (C[now(id)]) own[now(id)] = Math.min(3, (own[now(id)] || 0) + k);
  s.own = own; s.deck = s.deck.map(now).filter(id => C[id] && (n[id] = (n[id] || 0) + 1) <= (own[id] || 0));
  s.wins = [...new Set(s.wins.map(boss))]; s.use = boss(s.use); s.foe = boss(s.foe); if (!foeBy(s.foe)?.levels?.[s.level]) s.level = 0;
  if (s.G) s.G = JSON.parse(JSON.stringify(s.G).replace(/"((?:DK\d|GOD)-\w+)"/g, (_, id) => `"${now(id)}"`));
  return s;
}
const save = () => { last = JSON.stringify(S); try { localStorage.setItem(KEY, last); } catch {} };
const foe = () => foeBy(S.foe), foeDeck = () => foe().levels?.[S.level]?.deck || foe().deck;
const rank = id => C[id].rar * 10000 + (C[id].god ? 9000 : C[id].atk || 0);
const byRank = a => [...new Set(a)].sort((x, y) => rank(y) - rank(x));
const MIN = 40, MAX = 60;
const mainOf = d => d.filter(id => !C[id].extra).length;
const legal = () => mainOf(S.deck) >= MIN && mainOf(S.deck) <= MAX;
const safe = s => s.replace(/[&"<>]/g, x => `&#${x.charCodeAt(0)};`);
const btn = (a, t, cls = '', off = false, more = '') => `<button data-a="${a}" class="${cls}" ${off ? 'disabled' : ''} ${more}>${t}</button>`;

const ANTE = false; // tạm tắt phạt mất bài khi thua; đổi thành true để bật lại (nhớ sửa mục Luật cược trong index.html)
// Chia thưởng/phạt cược đúng một lần khi trận kết thúc
function settle() {
  const G = S.G; if (!G || G.over === null || S.result) return;
  const gain = id => { S.own[id] = (S.own[id] || 0) + 1; return C[id].name; }, space = id => (S.own[id] || 0) < 3;
  if (G.over === 0) {
    const f = foe(), ante = byRank(foeDeck()).find(space), got = [];
    if (ante) got.push(gain(ante));
    for (const id of shuffle([...foeDeck(), ...RAW.filter(c => c.reserve && c.deck === f.id).map(c => c.id)])) if (got.length < 4 && !C[id].god && space(id)) got.push(gain(id));
    const first = !S.wins.includes(f.id); if (first) S.wins.push(f.id);
    S.result = { win: true, text: (got.length ? `Bạn nhận: ${got.join(', ')}. ` : 'Bạn đã có đủ bài của người này. ') + (first ? `Giờ bạn dùng được cả bộ bài của ${f.name}.` : '') };
  } else if (!ANTE) S.result = { win: false, text: 'Bộ bài của bạn vẫn giữ nguyên.' };
  else if (!S.deck.length) S.result = { win: false, text: 'Bộ của bạn đang trống nên không mất lá nào.' };
  else {
    const lost = byRank(S.deck)[0];
    S.deck.splice(S.deck.indexOf(lost), 1); if (!--S.own[lost]) delete S.own[lost];
    const sub = shuffle(Object.keys(C).filter(id => C[id].rar <= 2 && !C[id].token && !C[id].extra && space(id) && id !== lost))[0];
    if (sub) { gain(sub); if (mainOf(S.deck) < MAX) S.deck.push(sub); }
    S.result = { win: false, text: `Bạn mất ${C[lost].name}.` + (sub ? ` Được bù ${C[sub].name}.` : '') };
  }
}

// --- màn hình ngoài trận
function startView() {
  return `<header><h1>Aetheria Duel</h1><p>Chọn bộ bài đầu tiên. Bốn bộ còn lại phải thắng mới dùng được.</p></header><main class="foes">${FOES.filter(f => !f.boss).map(f => {
    const d = DECKS.find(x => x.id === f.id);
    return `<article class="foe"><div class="pic">${art(C[f.lead])}</div><div class="in"><h2>${d.name.replace(/^Bộ \d+: /, '')}</h2><p>${d.desc}</p>${btn('begin:' + f.id, 'Chọn bộ này', 'go')}</div></article>`;
  }).join('')}</main>`;
}
function mapView() {
  const won = S.wins.filter(x => x !== 'bo6').length, ok = S.use !== 'mine' || legal(), n = mainOf(S.deck);
  return `<header class="row sp"><div><h1>Aetheria Duel</h1><p>Thắng đủ năm bộ bài để đối mặt Tam Thần.</p></div>
  <div class="row">${btn('build', 'Xây bộ bài')}${btn('art', 'Ảnh của tôi')}${btn('rules', 'Luật chơi')}</div></header>
  <div class="row"><span>LP khởi đầu</span><span class="seg row">${[4000, 8000].map(x => btn('lp:' + x, x, '', false, `aria-pressed="${S.lp === x}"`)).join('')}</span>
  <label class="row">Bộ bài dùng <select id="use"><option value="mine">Bộ của tôi (${n} lá)</option>${FOES.filter(f => S.wins.includes(f.id)).map(f => `<option value="${f.id}" ${S.use === f.id ? 'selected' : ''}>Bộ của ${f.name}</option>`).join('')}</select></label></div>
  <p style="margin-top:10px">${ok ? ANTE && S.deck.length ? `Lá bạn đang đặt cược: <b>${C[byRank(S.deck)[0]].name}</b>` : '' : `Bộ bài chính cần ${MIN}–${MAX} lá, đang có ${n}. Hãy vào Xây bộ bài.`}</p>
  <main class="foes">${FOES.map(f => {
    const lock = f.boss && won < FOES.length - 1, done = S.wins.includes(f.id);
    return `<article class="foe ${f.boss ? 'boss' : ''}"><div class="pic">${art(C[f.lead])}${done ? '<span class="seal">Đã thắng</span>' : ''}</div>
    <div class="in"><h2>${f.name}</h2><p>${f.say}</p><small>${DECKS.find(d => d.id === f.id).desc}</small>${f.levels ? `<label class="row">Độ khó <select id="level">${f.levels.map((l, i) => `<option value="${i}" ${i === S.level ? 'selected' : ''}>${l.name}${['', ' (1 Thần)', ' (3 Thần)', ' (3 Thần, dồn dập)'][i]}</option>`).join('')}</select></label>` : ''}${btn('duel:' + f.id, lock ? `Cần thắng 5 bộ, đang có ${won}` : done ? 'Đấu lại' : 'Thách đấu', 'go', lock || !ok)}</div></article>`;
  }).join('')}</main>`;
}
function listView() {
  const inDeck = tally(S.deck), n = mainOf(S.deck);
  const ids = byRank(Object.keys(S.own)).filter(id => (!kind || (kind === 'extra' ? C[id].extra : C[id].k === kind && !C[id].extra)) && (C[id].name + ' ' + C[id].desc).toLowerCase().includes(q.toLowerCase()));
  return ids.map(id => {
    const c = C[id], k = inDeck[id] || 0;
    return `<article class="it ${k ? 'in' : ''}">${btn('look:' + id, art(c), 'look', false, `aria-label="Xem ${safe(c.name)}"`)}<div><b>${c.name}</b><br>${c.type || c.subLabel}${c.k === 'mon' ? `<br>Cấp ${c.lv}, ATK ${c.atk ?? '?'}, DEF ${c.def ?? '?'}` : ''}<br>${c.desc}
    <div class="row">${btn('rem:' + id, '−', '', !k, `aria-label="Bớt ${safe(c.name)}"`)}<b>${k} / ${S.own[id]}</b>${btn('add:' + id, '+', '', k >= S.own[id] || (!c.extra && n >= MAX), `aria-label="Thêm ${safe(c.name)}"`)}</div></div></article>`;
  }).join('') || '<p>Không có lá nào khớp.</p>';
}
function buildView() {
  const n = mainOf(S.deck);
  return `<header class="row sp"><div><h1>Xây bộ bài</h1><p id="count">Bộ chính ${n} lá (cần ${MIN}–${MAX}), bộ phụ ${S.deck.length - n} lá. Tối đa 3 lá giống nhau.</p></div>${btn('map', 'Về bản đồ')}</header>
  <div class="row"><input id="q" placeholder="Tìm tên hoặc hiệu ứng" aria-label="Tìm tên hoặc hiệu ứng" value="${safe(q)}">
  <select id="kind" aria-label="Loại bài">${[['', 'Mọi loại'], ['mon', 'Quái thú'], ['spell', 'Phép'], ['trap', 'Bẫy'], ['extra', 'Dung hợp, Nghi thức']].map(([v, t]) => `<option value="${v}" ${v === kind ? 'selected' : ''}>${t}</option>`).join('')}</select>
  ${btn('fill', 'Tự lấp đủ 40', 'go', n >= MIN)}${btn('clear', 'Bỏ hết', '', !S.deck.length)}</div><main class="build" id="list">${listView()}</main>`;
}
const pickFile = (id, t, cls = '', many = '') => `<label class="file ${cls}">${t}<input type="file" id="${id}" accept="image/*" ${many}></label>`;
function artView() {
  return `<header class="row sp"><div><h1>Ảnh của tôi</h1><p>Đã thay ${SLOTS.filter(s => MINE[s.key]).length}/${SLOTS.length} tranh.</p></div>${btn('map', 'Về bản đồ')}</header>
  <p>Đặt tên file theo mã lá, ví dụ <b>DK1-001.png</b>, rồi chọn tất cả một lần. Ảnh vuông là vừa khung.</p>
  <div class="row" style="margin-top:12px">${pickFile('artAll', 'Chọn nhiều ảnh', 'go', 'multiple')}${btn('names', 'Chép danh sách tên file')}</div><p id="note" role="status">${safe(note)}</p>
  <main class="build">${SLOTS.map(s => `<article class="it ${MINE[s.key] ? 'in' : ''}"><div>${s.draw()}</div><div><b>${s.name}</b><br>Mã: ${s.key}<div class="row">${pickFile('art-' + s.key, 'Chọn ảnh')}${MINE[s.key] ? btn('unart:' + s.key, 'Bỏ ảnh', 'wide') : ''}</div></div></article>`).join('')}</main>`;
}

// --- bàn đấu
const SIGIL = ATTR_SVG.divine;
const FRAME = { normal: 'Thường', effect: 'Hiệu ứng', ritual: 'Nghi thức', fusion: 'Dung hợp', divine: 'Thần', token: 'Token' };
const SUB = { spell_normal: 'Phép thường', spell_quick: 'Phép nhanh', spell_equip: 'Trang bị', spell_field: 'Môi trường', spell_ritual: 'Nghi thức', trap_normal: 'Bẫy thường', trap_counter: 'Phản công', spell_continuous: 'Liên tục', trap_continuous: 'Bẫy liên tục' };
const optAt = (z, s, i) => ask ? ask.opts.findIndex(r => r.z === z && r.s === s && r.i === i) : -1;
function mini(id, a, { cls = '', foot = '', tone = '', name = true, label = '' } = {}) {
  const c = C[id];
  return `<button class="mc c-${c.frame} ${cls}" data-a="${a}" aria-label="${safe(c.name)} ${label || (c.k === 'mon' ? `cấp ${c.lv}, ${FRAME[c.frame]}` : SUB[c.subIcon])}">${name ? `<b>${c.name}</b><span class="lv">${c.k === 'mon' ? `<span class="orb" style="background:${ATTRS[c.attr]}">${ATTR_SVG[c.attr]}</span><span>${c.lv}</span><span class="pip">${STAR}</span>` : `<span class="orb">${ST_SVG[c.subIcon]}</span>`}</span>` : ''}${art(c)}${name ? `<em>${c.k === 'mon' ? FRAME[c.frame] : SUB[c.subIcon]}</em>` : ''}<i class="${tone}">${foot}</i></button>`;
}
const foot = c => c.k === 'mon' ? `${c.atk ?? '?'}/${c.def ?? '?'}` : c.k === 'spell' ? 'Phép' : 'Bẫy';
function mark(z, s, i, usable) {
  const o = optAt(z, s, i); if (o >= 0) return ask.got.includes(o) ? 'on' : 'hit';
  return sel?.z === z && sel.s === s && sel.i === i ? 'on' : usable ? 'ok' : '';
}
const mine = () => !busy && S.G.turn === 0 && S.G.over === null;
const todo = () => mine() ? acts(S.G, 0) : [];
const backCard = (a, cls, label) => `<button class="mc back ${cls}" data-a="${a}" aria-label="${label}">${SIGIL}</button>`;
// Đang ở lượt chiến đấu và đã chọn quái thú còn đánh được: trả về ô của nó, không thì -1
const attacker = () => mine() && !ask && sel?.z === 'mon' && !sel.s && canAttack(S.G, 0, sel.i) ? sel.i : -1;
const aims = () => attacker() < 0 ? [] : targets(S.G, 0, attacker());
// Nhãn ngắn đặt trên mục tiêu
function tag(i, j) {
  const d = S.G.p[1].mon[j]; if (!d.up) return ['?', ''];
  const [x, y] = clash(S.G, 0, i, j), atkPos = d.pos === 'atk';
  if (x > y) return [atkPos || MON[S.G.p[0].mon[i].id]?.pierce ? `<s>Phá </s>−${x - y}` : 'Phá', 'win'];
  return x < y ? [`<s>Bạn </s>−${y - x}`, 'lose'] : [atkPos && x ? 'Hoà' : '0', ''];
}
const stack = (n, a, label, face = '', cls = '') => `<button class="mc back stack ${cls}" data-a="${a}" aria-label="${label}: ${n} lá" style="--h:${Math.min(5, Math.ceil(n / 10))}px" ${n ? '' : 'data-empty'}>${n ? face || SIGIL : ''}<i>${label} ${n}</i></button>`;
function pileSlot(p, z) {
  const s = S.G.p[p], top = s.grave[s.grave.length - 1];
  return `<div class="slot side">${z === 'grave' ? stack(s.grave.length, `pile:grave:${p}`, 'Mộ', top && art(C[top]), !p && todo().some(a => a.z === 'grave') ? 'ok' : '')
    : z === 'extra' ? stack(s.extra.length, `pile:extra:${p}`, 'Phụ') : z === 'deck' ? stack(s.deck.length, `pile:deck:${p}`, 'Bài')
    : s.field ? mini(s.field.id, `sel:field:${p}:0`, { cls: mark('field', p, 0), name: false, foot: 'Sân' }) : '<small>Sân</small>'}</div>`;
}
// Hai bên đối xứng nhau: bên này để trái thì bên kia để phải
const flank = (p, l, r, mid) => `${pileSlot(p, p ? r : l)}${mid}${pileSlot(p, p ? l : r)}`;
function monZone(p, list) {
  const G = S.G, s = G.p[p];
  return `<div class="zone mon">${flank(p, 'field', 'grave', s.mon.map((m, i) => {
    if (!m) return `<div class="slot" data-s="${p}-${i}"></div>`;
    const aim = p && aims().includes(i), t = aim && tag(attacker(), i), cls = (aim ? 'hit ' : '') + mark('mon', p, i, !p && !busy && (canAttack(G, 0, i) || list.some(a => a.z === 'mon' && a.i === i && a.kind === 'fx'))), a = aim ? `hit:${i}` : `sel:mon:${p}:${i}`, c = C[m.id], v = stat(G, p, m), d = m.pos === 'atk' ? 0 : 1, b = c[d ? 'def' : 'atk'] ?? v[d];
    return `<div class="slot ${m.pos === 'def' ? 'def' : ''}" data-s="${p}-${i}">${!m.up && p ? backCard(a, cls, aim ? forecast(attacker(), i) : 'Quái thú úp của đối thủ') : mini(m.id, a, { cls: cls + (m.up ? '' : ' dim'), name: false, foot: m.up ? (d ? '<s>Thủ </s>' : '') + v[d] : 'Úp', tone: v[d] > b ? 'up' : v[d] < b ? 'dn' : '', label: aim ? forecast(attacker(), i) : `${d ? 'thế thủ' : 'thế công'} ${v[d]}` })}${aim ? `<u class="${t[1]}">${t[0]}</u>` : ''}</div>`;
  }).join(''))}</div>`;
}
function stZone(p, list) {
  const s = S.G.p[p];
  return `<div class="zone st">${flank(p, 'extra', 'deck', s.st.map((x, i) => {
    if (!x) return '<div class="slot"></div>';
    const a = `sel:st:${p}:${i}`, cls = mark('st', p, i, list.some(y => y.z === 'st' && y.i === i));
    return `<div class="slot">${p && !x.up ? backCard(a, cls, 'Phép hoặc bẫy úp của đối thủ') : mini(x.id, a, { cls: cls + (x.up ? '' : ' dim'), name: false, foot: x.eq ? 'Gắn' : x.up ? 'Mở' : 'Úp' })}</div>`;
  }).join(''))}</div>`;
}
function who(p) {
  const G = S.G, s = G.p[p];
  return `<div class="who">${p ? art(C[foe().lead]) : ''}<div><div class="row sp"><b>${G.names[p]}</b><span class="num" data-lp="${p}">${s.lp}</span></div><div class="bar"><i style="width:${Math.min(100, s.lp / G.lp * 100)}%"></i></div>
  </div></div>${p ? foeHand() : ''}`;
}
// Bài trên tay đối thủ: lá úp thật, và là chỗ chạm để đánh thẳng
function foeHand() {
  const n = S.G.p[1].hand.length, i = attacker(), can = aims().includes(-1), cards = `<span class="fan" style="--n:${n}">${`<span class="mc back">${SIGIL}</span>`.repeat(n)}</span>`;
  return can ? `<button class="foehand hit" data-a="hit:-1" aria-label="${forecast(i, -1)}">${cards}<u class="win">Đánh thẳng −${atk(S.G, 0, S.G.p[0].mon[i])}</u></button>` : `<div class="foehand" role="img" aria-label="Đối thủ còn ${n} lá trên tay">${cards}</div>`;
}
// Báo trước kết quả một đòn đánh, chưa tính hiệu ứng đáp trả
function forecast(i, j) {
  const G = S.G, a = G.p[0].mon[i]; if (j < 0) return `Đánh thẳng, đối thủ mất ${atk(G, 0, a)}`;
  const d = G.p[1].mon[j]; if (!d.up) return `${atk(G, 0, a)} ATK đánh vào lá úp, chưa biết DEF`;
  const [x, y] = clash(G, 0, i, j), n = C[d.id].name;
  if (d.pos === 'atk') return x > y ? `Phá ${n}, đối thủ mất ${x - y}` : x < y ? `Đánh ${n}: bạn mất quái thú và ${y - x} LP` : `Đổi mạng với ${n}`;
  return x > y ? `Phá ${n}` + (MON[a.id]?.pierce ? `, đối thủ mất ${x - y}` : '') : x < y ? `Đánh ${n}: không phá được, bạn mất ${y - x} LP` : `Đánh ${n}: không bên nào bị phá`;
}
function hint(list) {
  const G = S.G;
  if (!mine()) return `${foe().name} đang tính nước đi…`;
  if (G.phase === 'battle') return G.p[0].mon.some((_, i) => canAttack(G, 0, i)) ? attacker() >= 0 ? aims().includes(-1) ? 'Chạm vào bài trên tay đối thủ để đánh thẳng' + (aims().length > 1 ? ', hoặc chạm quái thú viền xanh.' : '.') : 'Chạm quái thú viền xanh của đối thủ để tấn công.' : 'Chọn quái thú viền vàng của bạn để tấn công.' : 'Không còn ai đánh được. Sang Chính 2 để dùng thêm bài, hoặc hết lượt.';
  if (list.some(a => a.kind === 'summon')) return 'Bạn còn một lần triệu hồi. Chọn một lá viền vàng trên tay.';
  if (canBattle(G) && G.p[0].mon.some(m => m?.up && m.pos === 'atk')) return 'Quái thú đã sẵn sàng. Vào chiến đấu khi bạn muốn.';
  return G.n === 1 ? 'Lượt đầu không được tấn công. Úp bẫy nếu có, rồi kết thúc lượt.' : 'Úp bẫy hoặc dùng phép nếu cần, rồi kết thúc lượt.';
}
const WHERE = { hand: 'Trên tay', deck: 'Bộ bài', grave: 'Mộ', extra: 'Bộ phụ', mon: 'Trên sân', st: 'Trên sân', field: 'Môi trường' };
function askView() {
  if (ask.menu) return `<p class="hint" role="status">${ask.text}</p>${ask.menu.map((t, i) => btn('menu:' + i, t, 'go')).join('')}`;
  if (ask.max) return `<p class="hint">Trả bao nhiêu LP? Mỗi LP đổi lấy 1 ATK.</p><label>LP trả: <b id="amtv">${ask.v}</b><br><input type="range" id="amt" min="100" max="${ask.max}" step="100" value="${ask.v}" style="width:100%"></label><div class="row">${btn('amount', 'Xác nhận', 'go')}${btn('skip', 'Thôi')}</div>`;
  const one = ask.opts.length === 1 && known(ask.opts[0]), r = ask.opts[ask.got[ask.got.length - 1]];
  if (onBoard()) return `<div class="hint" role="status"><span>${ask.text}</span>${popAt() ? '' : askButtons()}</div><div class="info">${r && known(r) ? full(r.id) : ''}</div>`;
  return `<p class="hint" role="status">${ask.text}</p>${one ? full(ask.opts[0].id) : `<div class="opts">${ask.opts.map((r, i) => `<div>${known(r) ? mini(r.id, 'opt:' + i, { cls: ask.got.includes(i) ? 'on' : 'hit', foot: foot(C[r.id]) }) : backCard('opt:' + i, ask.got.includes(i) ? 'on' : 'hit', 'Lá úp')}<small>${r.s ? 'Đối thủ' : WHERE[r.z]}</small></div>`).join('')}</div>`}<div class="row acts">${one && !ask.got.length ? btn('opt:0', 'Chọn', 'go') : ''}${askButtons()}</div>`;
}
const known = r => r.up || r.s === 0 || r.z === 'grave';
// Mọi lựa chọn đều nằm trên bàn hoặc trên tay: chạm thẳng vào lá, không cần danh sách riêng
const onBoard = () => !!ask && ask.opts.length > 0 && ask.opts.every(r => ['mon', 'st', 'field'].includes(r.z) || (r.z === 'hand' && !r.s));
const askButtons = () => {
  const rs = ask.got.map(i => ask.opts[i]);
  return (ask.done(rs) ? btn('done', rs.length === 1 && ask.opt ? rs[0].s ? 'Chọn' : 'Dùng' : 'Xác nhận', 'go') : '') + (ask.opt ? btn('skip', 'Không dùng') : '');
};
// Lá đang có cụm nút đi kèm
const popAt = () => ask ? ask.opt && onBoard() ? ask.opts[ask.got[ask.got.length - 1]] : null : sel;
function popView(list) {
  const r = popAt(); if (!r) return '';
  const acts = ask ? askButtons() : list.map((a, k) => [a, k]).filter(([a]) => a.z === r.z && a.i === r.i && !r.s).map(([a, k]) => btn('act:' + k, a.label, a.kind === 'fx' || a.kind === 'summon' ? 'go' : '')).join('');
  const look = !ask || known(r) ? btn(`peek:${r.z}:${r.s}:${r.i}`, 'Xem lá', 'peek') : '';
  return `<div id="pop" role="group" aria-label="Dùng lá này" ${acts ? '' : 'class="bare"'}>${acts}${look}</div>`;
}
function placePop() {
  const r = popAt(), pop = $('pop'), card = r && app.querySelector(`[data-a="sel:${r.z}:${r.s}:${r.i}"]`); if (!pop || !card) return;
  const b = app.querySelector('.board').getBoundingClientRect(), c = card.getBoundingClientRect(), w = pop.offsetWidth, h = pop.offsetHeight;
  const under = attacker() >= 0 || c.top - b.top < h + 8; // đang chọn mục tiêu thì không che quái thú đối thủ
  pop.style.left = Math.max(4, Math.min(b.width - w - 6, c.left - b.left + c.width / 2 - w / 2)) + 'px';
  pop.style.top = (under ? c.bottom - b.top + 6 : c.top - b.top - h - 8) + 'px';
}
const cardAt = (z, s, i) => z === 'field' ? S.G.p[s].field : S.G.p[s][z][i];
function peek(z, s, i) {
  const x = cardAt(z, s, i); if (!x || (s && !x.up)) return;
  $('viewBody').innerHTML = full(x.id || x, z === 'mon' && stat(S.G, s, x)); $('view').showModal();
}
function selView() {
  if (!sel) return '';
  const { z, s, i } = sel, x = cardAt(z, s, i); if (!x) return '';
  if (s && !x.up) return '<p>Lá đang úp. Chưa biết là lá nào.</p>';
  const fc = attacker() >= 0 ? `<ul class="fc">${targets(S.G, 0, i).map(j => `<li>${forecast(i, j)}</li>`).join('')}</ul>` : '';
  return fc + full(x.id || x, z === 'mon' && stat(S.G, s, x));
}
function panel(list) {
  if (S.result) return `<h2>${S.result.win ? 'Bạn thắng!' : 'Bạn thua'}</h2><p>${S.result.text}</p><div class="row">${btn('leave', 'Về bản đồ', 'go')}${btn('again', 'Đấu lại', '', S.use === 'mine' && !legal())}</div>`;
  if (ask) return askView();
  const g = list.map((a, k) => [a, k]).filter(([a]) => a.z === 'grave').map(([a, k]) => btn('act:' + k, a.label));
  return `<p class="hint" role="status">${hint(list)}</p><div class="info">${selView()}</div>${g.length ? `<div class="row">${g.join('')}</div>` : ''}`;
}
// Thanh lượt: bước hiện tại sáng lên, bước đi tiếp được thì bấm được
function phases(can) {
  const G = S.G, on = k => G.phase === k ? 'aria-current="step"' : '', next = canBattle(G) ? 'battle' : G.phase === 'battle' ? 'main2' : 'end';
  const b = (a, t, ok) => btn(a, t, can && ok && next === a ? 'go' : '', !can || !ok, on(a));
  return `<div class="phases" role="group" aria-label="Các bước trong lượt của ${G.names[G.turn]}">${b('main', 'Chính 1', false)}${b('battle', 'Chiến đấu', canBattle(G))}${b('main2', 'Chính 2', G.phase === 'battle')}${b('end', 'Hết lượt', true)}</div>`;
}
const half = (p, inner) => `<div class="half">${S.G.p[p].field ? art(C[S.G.p[p].field.id]) : ''}${inner}</div>`;
function duelView() {
  const G = S.G, list = todo(), can = mine();
  return `<div class="duel"><section class="board" aria-label="Bàn đấu">${who(1)}${half(1, stZone(1, []) + monZone(1, []))}${phases(can)}${half(0, monZone(0, list) + stZone(0, list))}${who(0)}
  <div class="hand" id="hand">${G.p[0].hand.map((id, h) => mini(id, `sel:hand:0:${h}`, { foot: foot(C[id]), cls: mark('hand', 0, h, list.some(a => a.z === 'hand' && a.i === h)) })).join('')}</div>
  <div class="row">${btn('rules', 'Luật')}${btn('quit', quit ? 'Bấm lại để chịu thua' : 'Bỏ cuộc', '', !can)}</div>${popView(list)}</section>
  <aside class="panel ${S.result || (ask && !onBoard()) ? 'sheet' : ''}" id="panel">${panel(list)}<div class="log" aria-label="Diễn biến">${G.log.slice(-14).reverse().map(x => `<div>${x}</div>`).join('')}</div></aside></div>`;
}

// So với lần vẽ trước để biết cái gì vừa đổi mà chạy hoạt ảnh
function motion() {
  const G = S.G; if (!G) { seen = null; return; }
  const now = { mon: G.p.map(s => s.mon.map(m => m && m.uid)), lp: G.p.map(s => s.lp), hand: G.p[0].hand.length }, old = seen; seen = now;
  if (!old || calm.matches) return;
  for (const p of [0, 1]) {
    now.mon[p].forEach((k, i) => {
      if (k === old.mon[p][i]) return;
      const m = G.p[p].mon[i]; app.querySelector(`[data-s="${p}-${i}"]`).classList.add(k ? 'enter' : 'burst');
      if (k && m.up && C[m.id].rar >= 4 && !old.mon.flat().includes(k)) reveal(`<div>${art(C[m.id])}<h2>${C[m.id].name}</h2></div>`, 1500);
    });
    const d = now.lp[p] - old.lp[p]; if (!d) continue;
    const el = app.querySelector(`[data-lp="${p}"]`); el.dataset.d = (d > 0 ? '+' : '') + d; el.classList.add(d > 0 ? 'up' : 'down');
    if (d < 0) app.querySelector('.board').animate([0, -7, 6, -4, 0].map(x => ({ transform: `translateX(${x}px)` })), 320);
  }
  [...app.querySelectorAll('#hand .mc')].slice(old.hand).forEach((e, i) => e.animate([{ transform: 'translate(120px,-60px) rotate(14deg)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 380, delay: i * 70, fill: 'backwards', easing: 'ease-out' }));
}
function reveal(html, ms) {
  const d = document.createElement('div'); d.className = 'reveal' + (ms < 1500 ? ' fast' : ''); d.setAttribute('aria-hidden', 'true');
  d.innerHTML = html; document.body.append(d); setTimeout(() => d.remove(), ms);
}
const small = matchMedia('(max-width:899px)');
addEventListener('resize', () => S.G && placePop());
function render() {
  const key = document.activeElement?.dataset?.a, x = $('hand')?.scrollLeft;
  app.innerHTML = S.G ? duelView() : view === 'art' ? artView() : !Object.keys(S.own).length ? startView() : view === 'build' ? buildView() : mapView();
  motion();
  if (x) $('hand')?.scrollTo(x, 0);
  if (key) [...app.querySelectorAll('[data-a]')].find(e => e.dataset.a === key)?.focus({ preventScroll: true });
  if (!S.G) return;
  const r = popAt() || (onBoard() && ask.opts[0]);
  if (small.matches && attacker() >= 0) app.querySelector('.board').scrollIntoView({ block: 'start' });
  else if (r) app.querySelector(`[data-a="sel:${r.z}:${r.s}:${r.i}"]`)?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  else if (small.matches && busy && !ask) scrollTo(0, 0);
  placePop(); $('hand').onscroll = placePop;
}

H.tick = async () => { render(); await wait(S.G.turn ? 700 : 420); };
H.show = async (id, p) => { render(); if (!calm.matches) reveal(`<div>${full(id)}</div>`, 1000); await wait(p ? 1050 : 650); };
H.pick = (opts, o) => new Promise(r => { sel = null; ask = { opts, ...o, got: o.opt && opts.length === 1 && o.done([opts[0]]) ? [0] : [], r }; render(); });
H.menu = (text, menu) => new Promise(r => { sel = null; ask = { text, menu, opts: [], got: [], r }; render(); });
H.amount = max => new Promise(r => { sel = null; ask = { max, v: Math.min(500, max), opts: [], got: [], r }; render(); });
H.strike = async (p, i, j) => {
  render();
  const a = app.querySelector(`[data-s="${p}-${i}"]`), t = app.querySelector(j < 0 ? `[data-lp="${1 - p}"]` : `[data-s="${1 - p}-${j}"]`);
  if (calm.matches || !a || !t) return wait(300);
  const x = a.getBoundingClientRect(), y = t.getBoundingClientRect(), to = `translate(${y.left + y.width / 2 - x.left - x.width / 2}px,${y.top + y.height / 2 - x.top - x.height / 2}px)`;
  a.style.zIndex = 5; app.querySelectorAll('.half').forEach(h => h.style.overflow = 'visible');
  await a.animate([{ transform: 'none' }, { transform: `translateY(${p ? -14 : 14}px) scale(1.08)`, offset: .35 }, { transform: to + ' scale(.9)', offset: .7 }, { transform: 'none' }], { duration: 560, easing: 'ease-in' }).finished.catch(() => {});
};
async function act(fn) {
  if (busy) return;
  busy = true; sel = null; quit = false; render();
  await fn();
  while (S.G.over === null && S.G.turn === 1) { await H.tick(); await ai(S.G, 1); }
  busy = false; settle(); save(); render();
}
function start(id) {
  S.foe = id; S.result = null; sel = null; quit = false; seen = null;
  S.G = newGame(S.use === 'mine' ? S.deck : foeBy(S.use).deck, foeDeck(), S.lp, ['Bạn', foe().name + (S.level && foe().levels ? ` (${foe().levels[S.level].name})` : '')]);
  save(); scrollTo(0, 0); act(() => startTurn(S.G));
}
function answer(v) { const { r } = ask; ask = null; render(); r(v); }
function showCards(title, ids, under = () => '') { $('viewBody').innerHTML = `<h2>${title}</h2><div class="opts">${ids.map((id, k) => `<div>${mini(id, 'look:' + id, { foot: foot(C[id]) })}${under(k)}</div>`).join('') || '<p>Trống.</p>'}</div>`; if (!$('view').open) $('view').showModal(); }
const DO = {
  rules: () => $('rules').showModal(),
  begin: id => { const d = foeBy(id).deck; S.own = tally(d); S.deck = [...d]; save(); render(); scrollTo(0, 0); $('rules').showModal(); },
  build: () => { view = 'build'; render(); }, map: () => { view = 'map'; render(); }, art: () => { view = 'art'; note = ''; render(); },
  look: id => { $('viewBody').innerHTML = full(id); if (!$('view').open) $('view').showModal(); },
  pile: (z, p) => {
    const s = S.G.p[p], who = +p ? 'của đối thủ' : 'của bạn';
    if (z === 'grave') return showCards(`Mộ ${who}`, [...s.grave].reverse(), k => todo().map((a, n) => !+p && a.z === 'grave' && a.i === s.grave.length - 1 - k ? btn('act:' + n, 'Dùng', 'go') : '').join(''));
    if (z === 'extra' && !+p) return showCards('Bộ bài phụ của bạn', s.extra);
    $('viewBody').innerHTML = `<h2>${z === 'deck' ? 'Bộ bài' : 'Bộ bài phụ'} ${who}</h2><p>Còn ${s[z].length} lá, đang úp.</p>`; $('view').showModal();
  },
  names: async () => {
    try { await navigator.clipboard.writeText(SLOTS.map(s => `${s.key}.png\t${s.name}`).join('\n')); note = 'Đã chép danh sách.'; } catch { note = 'Trình duyệt không cho chép. Mã nằm ngay dưới tên từng lá.'; }
    render();
  },
  unart: async k => { try { await dropArt(k); note = 'Đã bỏ ảnh.'; } catch { note = 'Không xóa được ảnh, hãy thử lại.'; } render(); },
  lp: n => { S.lp = +n; save(); render(); },
  duel: start, again: () => start(S.foe),
  leave: () => { S.G = S.result = null; view = 'map'; save(); render(); scrollTo(0, 0); },
  add: id => { S.deck.push(id); save(); render(); },
  rem: id => { S.deck.splice(S.deck.indexOf(id), 1); save(); render(); },
  clear: () => { S.deck = []; save(); render(); },
  fill: () => {
    const n = tally(S.deck), left = shuffle(Object.keys(S.own).flatMap(id => Array(Math.max(0, S.own[id] - (n[id] || 0))).fill(id)));
    S.deck.push(...left.filter(id => C[id].extra));
    // giữ khoảng 24 quái thú, tối đa 7 lá cần vật tế
    const main = left.filter(id => !C[id].extra).sort((a, b) => rank(b) - rank(a)), is = f => S.deck.filter(f).length;
    while (mainOf(S.deck) < MIN && main.length) {
      const wantMon = is(id => C[id].k === 'mon' && !C[id].extra) < 24, heavy = is(id => !C[id].extra && C[id].lv > 4) >= 7;
      let i = main.findIndex(id => (C[id].k === 'mon') === wantMon && !(heavy && C[id].lv > 4)); if (i < 0) i = 0;
      S.deck.push(main.splice(i, 1)[0]);
    }
    save(); render();
  },
  opt: i => {
    i = +i; const k = ask.got.indexOf(i); k >= 0 ? ask.got.splice(k, 1) : ask.got.push(i);
    const rs = ask.got.map(x => ask.opts[x]);
    // chọn đủ thì xong luôn; đáp trả bẫy thì chờ xác nhận để tránh lỡ tay
    if (ask.done(rs) && !(ask.opt && rs.length === 1)) return answer(rs);
    render();
  },
  menu: i => answer(+i),
  done: () => answer(ask.got.map(i => ask.opts[i])), skip: () => answer(null), amount: () => answer(ask.v),
  sel: (z, s, i) => {
    s = +s; i = +i;
    if (ask) { const o = optAt(z, s, i); return o >= 0 ? DO.opt(o) : peek(z, s, i); }
    // điện thoại: lá không có gì để dùng thì mở thông tin luôn
    if (small.matches && !todo().some(a => !s && a.z === z && a.i === i) && !(z === 'mon' && !s && mine() && canAttack(S.G, 0, i))) { if (sel) { sel = null; render(); } return peek(z, s, i); }
    sel = sel?.z === z && sel.s === s && sel.i === i ? null : { z, s, i }; render();
  },
  peek: (z, s, i) => peek(z, +s, +i),
  act: k => { $('view').close(); const a = todo()[k]; if (a) act(a.run); },
  hit: j => { const { i } = sel; act(() => attack(S.G, 0, i, +j)); },
  battle: () => { S.G.phase = 'battle'; sel = null; save(); render(); },
  main2: () => { S.G.phase = 'main2'; sel = null; save(); render(); },
  end: () => act(() => endTurn(S.G)),
  quit: () => { if (!quit) { quit = true; return render(); } act(async () => win(S.G, 1, 'Bạn bỏ cuộc.')); },
};
document.addEventListener('click', e => {
  const b = e.target.closest('[data-a]');
  if (!b && sel && !ask && e.target.closest('.board') && !e.target.closest('#pop')) { sel = null; return render(); }
  if (!b || b.disabled) return;
  const [a, ...r] = b.dataset.a.split(':'); DO[a](...r);
});
app.addEventListener('change', async e => {
  if (e.target.type !== 'file' || !e.target.files.length) return;
  const files = [...e.target.files], key = e.target.id === 'artAll' ? '' : e.target.id.slice(4);
  $('note').textContent = `Đang xử lý ${files.length} ảnh…`;
  const r = await importArt(files, key);
  note = [`Đã gắn ${r.ok} ảnh.`, r.unknown.length && `Không khớp tên: ${r.unknown.join(', ')}.`, r.bad.length && `Không đọc được: ${r.bad.join(', ')}.`, r.unsaved && 'Trình duyệt không lưu được, ảnh sẽ mất khi tải lại trang.'].filter(Boolean).join(' ');
  render();
});
app.addEventListener('input', e => {
  if (e.target.id === 'q') { q = e.target.value; $('list').innerHTML = listView(); }
  if (e.target.id === 'kind') { kind = e.target.value; $('list').innerHTML = listView(); }
  if (e.target.id === 'use') { S.use = e.target.value; save(); render(); }
  if (e.target.id === 'level') { S.level = +e.target.value; save(); }
  if (e.target.id === 'amt') { ask.v = +e.target.value; $('amtv').textContent = ask.v; }
});
// Chỉ lưu khi tới lượt bạn: tải lại giữa lượt máy sẽ quay về lúc bạn vừa ra lệnh
const boot = d => {
  let s = d?.save; try { s = localStorage.getItem(KEY) || s; } catch {}
  try { S = load(JSON.parse(s || '{}')); } catch { S = fresh(); }
  save(); render();
  // trận mới chưa kịp bắt đầu lượt đầu khi trang bị tải lại
  if (S.G && !S.G.n) act(() => startTurn(S.G));
  loadArt().then(() => { if (Object.keys(MINE).length && !busy) render(); }, () => {});
  for (const x of DECKS) { const t = document.createElement('script'); t.src = `art-${x.id}.js`; document.body.append(t); }
};
const hot = window.claude?.hot;
hot?.snapshot?.(() => ({ save: last }));
hot?.ready ? hot.ready(boot) : boot(hot?.data);
}
