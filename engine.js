// Luật đấu của Aetheria Duel. G là dữ liệu thuần (lưu được); H là các móc giao diện.
if (typeof require !== 'undefined') Object.assign(globalThis, require('./cards.js'));
const H = { pick: null, amount: null, tick: async () => {}, strike: async () => {}, show: async () => {} };
const WIZ = 'phù thuỷ', DRA = 'rồng', WAR = 'chiến binh', JES = 'hề';
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0;[a[i], a[j]] = [a[j], a[i]]; } return a; };
const say = (G, s) => { G.log.push(s); if (G.log.length > 80) G.log.shift(); };
const free = a => a.indexOf(null);
const count = a => a.filter(Boolean).length;
const nm = (G, p) => G.names[p];
const KNIGHTS = ['DK5-003', 'DK5-004', 'DK5-005', 'DK5-006', 'DK5-007', 'DK5-008', 'DK5-013'];
const isArthur = id => id === 'DK5-001' || id === 'DK5-EX1';
const isGil = id => id === 'DK3-001';
const EGGS = ['DK2-002', 'DK2-003', 'DK2-004'];
const race = r => id => C[id].race === r;

// --- tham chiếu lá bài: { z: vùng, s: bên, i: ô, id }
const refs = (G, s, z, f = () => true) => z === 'field' ? (G.p[s].field && f(G.p[s].field.id, G.p[s].field) ? [{ z, s, i: 0, id: G.p[s].field.id, up: true }] : [])
  : G.p[s][z].flatMap((x, i) => { if (!x) return []; const id = x.id || x; return f(id, x, i) ? [{ z, s, i, id, up: x.id ? !!x.up : true }] : []; });
const mons = (G, s, f = () => true) => refs(G, s, 'mon', (id, m, i) => m.up && f(id, m, i));
const has = (G, s, f) => mons(G, s, f).length > 0;
const uniq = a => a.filter((r, i) => a.findIndex(q => q.id === r.id && q.z === r.z) === i);
const from = (G, p, zones, f) => zones.flatMap(z => uniq(refs(G, p, z, f)));
const find = (G, uid) => { for (const s of [0, 1]) { const i = G.p[s].mon.findIndex(m => m?.uid === uid); if (i >= 0) return { s, i, m: G.p[s].mon[i] }; } return null; };
const at = (G, r) => G.p[r.s].mon[r.i];

// --- chỉ số
function stat(G, s, m, foe) {
  const c = C[m.id], me = G.p[s], op = G.p[1 - s];
  let a = m.base ? m.base[0] : c.atk ?? 0, d = m.base ? m.base[1] : c.def ?? 0;
  if (m.id === 'GOD-002') { a = Math.min(3800, Math.max(1000, 200 * (me.grave.length + op.grave.length))); d = 4800 - a; }
  if (!m.up) return [a, d];
  a += m.mod + m.tmp;
  const f = me.field?.id, knight = isArthur(m.id) || KNIGHTS.includes(m.id);
  if (f === 'DK1-S08' && c.race === WIZ) { a += 400; d += 300; }
  if (f === 'DK2-S05' && c.race === DRA) a += 300;
  if (f === 'DK3-S02' && c.race === WAR) { a += 200; d += 200; }
  if (f === 'DK4-S05' && c.race === JES) a += 200;
  if (f === 'DK5-S03' && knight) { a += 200; d += 200; }
  a -= 200 * mons(G, 1 - s, id => id === 'DK3-009').length;
  if (isGil(m.id)) a += 100 * me.grave.filter(id => id === 'DK3-003').length;
  if (isArthur(m.id)) a += 300 * new Set(mons(G, s, id => KNIGHTS.includes(id)).map(r => r.id)).size;
  if (m.id === 'DK5-004' && has(G, s, isArthur)) a += 500;
  for (const p of G.p) for (const e of p.st) if (e?.eq === m.uid) {
    a += e.id === 'DK5-S01' ? 500 : 600;
    if (e.id === 'DK5-S01' && isArthur(m.id)) a += 300 + (foe && C[foe.id].lv >= 8 ? 1000 : 0);
  }
  return [Math.max(0, a), Math.max(0, d)];
}
const atk = (G, s, m) => stat(G, s, m)[0];
const score = (G, r) => r.z === 'mon' ? (r.up ? atk(G, r.s, at(G, r)) : 1450) : C[r.id].atk ?? 1400 + C[r.id].rar * 60;

// Chọn lá: người chơi qua giao diện, máy chọn theo điểm. Trả về mảng, hoặc null nếu bỏ qua
async function pick(G, p, opts, { text = '', n = 1, opt = false, want = 'max', done = s => s.length === n } = {}) {
  if (!opts.length || G.over !== null) return null;
  if (p === 0 && H.pick) { if (!opt && n === 1 && opts.length === 1 && done(opts)) return opts; return H.pick(opts, { text, opt, done }); }
  const sorted = [...opts].sort((a, b) => (score(G, b) - score(G, a)) * (want === 'max' ? 1 : -1)), out = [];
  for (const r of sorted) { if (done(out)) break; out.push(r); }
  return done(out) ? out : null;
}
const one = async (...a) => (await pick(...a))?.[0] ?? null;

// --- thao tác cơ bản
function win(G, p, why) { if (G.over === null) { G.over = p; say(G, why); } }
function draw(G, p, n) { for (; n > 0 && G.over === null; n--) G.p[p].deck.length ? G.p[p].hand.push(G.p[p].deck.pop()) : win(G, 1 - p, `${nm(G, p)} hết bài để rút.`); }
function damage(G, p, n) {
  if (n <= 0 || G.over !== null) return;
  G.p[p].lp = Math.max(0, G.p[p].lp - n); say(G, `${nm(G, p)} mất ${n} LP.`);
  if (!G.p[p].lp) win(G, 1 - p, `${nm(G, p)} cạn LP.`);
}
const pay = (G, p, n) => { G.p[p].lp -= n; say(G, `${nm(G, p)} trả ${n} LP.`); };
const heal = (G, p, n) => { G.p[p].lp += n; say(G, `${nm(G, p)} hồi ${n} LP.`); };
const pull = (G, r) => G.p[r.s][r.z].splice(r.i, 1)[0];
const pullAll = (G, rs) => [...rs].sort((a, b) => b.i - a.i).map(r => pull(G, r));
const toGrave = (G, s, id) => G.p[s].grave.push(id);
async function discard(G, p, f, text = 'Chọn 1 lá để bỏ') { const r = await one(G, p, refs(G, p, 'hand', f), { text, want: 'min' }); if (r) toGrave(G, p, pull(G, r)); return r; }
async function search(G, p, zones, f, text) {
  const r = await one(G, p, from(G, p, zones, f), { text }); if (!r) return;
  G.p[p].hand.push(pull(G, r)); if (r.z === 'deck') shuffle(G.p[p].deck); say(G, `${nm(G, p)} lấy ${C[r.id].name} lên tay.`);
}
function randomFromHand(G, p) { const h = G.p[p].hand; return h.length ? h.splice(Math.random() * h.length | 0, 1)[0] : null; }
function steal(G, p) { const id = randomFromHand(G, 1 - p); if (id) { G.p[p].hand.push(id); say(G, `${nm(G, p)} lấy 1 lá trên tay đối thủ.`); } }

function put(G, p, id, o = {}) {
  const i = free(G.p[p].mon); if (i < 0) return null;
  const c = C[id], m = { uid: ++G.uid, id, owner: p, up: true, pos: 'atk', mod: 0, tmp: 0, turn: G.n, moved: false, attacked: false, ...o };
  if (!o.pos && !c.god && (c.def ?? 0) > (c.atk ?? 0)) m.pos = 'def';
  G.p[p].mon[i] = m; return m;
}
// Triệu hồi đặc biệt từ tay, bộ bài, mộ hoặc bộ bài phụ
async function special(G, p, r, o) {
  if (!r || G.over !== null || free(G.p[p].mon) < 0) return null;
  const id = pull(G, r); if (r.z === 'deck') shuffle(G.p[r.s].deck);
  const m = put(G, p, id, o); say(G, `${nm(G, p)} triệu hồi đặc biệt ${C[id].name}.`);
  await H.tick(); await arrived(G, p, m.uid, 'special'); return m.uid;
}
const callOne = async (G, p, zones, f, text, opt = false) => free(G.p[p].mon) < 0 ? null : special(G, p, await one(G, p, from(G, p, zones, f), { text, opt }));
async function arrived(G, p, uid, how) {
  const id = find(G, uid).m.id;
  await respond(G, 1 - p, 'summon', { uid });
  if (G.over === null) await MON[id]?.summon?.(G, p, uid, how);
}
async function dropST(G, s, z, i) {
  const side = G.p[s], x = z === 'field' ? side.field : side.st[i]; if (!x) return;
  if (z === 'field') side.field = null; else side.st[i] = null;
  toGrave(G, s, x.id); if (x.id === 'DK3-S03' && x.up) draw(G, s, 1);
}
async function breakST(G, r) {
  const side = G.p[r.s], x = r.z === 'field' ? side.field : side.st[r.i]; if (!x) return false;
  if (side.field?.id === 'DK3-S02' && r.z !== 'field' && side.guard !== G.n) { side.guard = G.n; say(G, `Cổng Ishtar bảo vệ một lá của ${nm(G, r.s)}.`); return false; }
  say(G, `${C[x.id].name} bị phá huỷ.`); await dropST(G, r.s, r.z, r.i); return true;
}
// Rời sân xuống mộ. why: destroy | cost
async function leave(G, s, i, why) {
  const m = G.p[s].mon[i]; if (!m) return;
  G.p[s].mon[i] = null; await unequip(G, m.uid); toGrave(G, m.owner, m.id); say(G, `${C[m.id].name} ${why === 'destroy' ? 'bị phá huỷ' : 'xuống mộ'}.`);
  if (G.over !== null) return;
  await MON[m.id]?.leave?.(G, m.owner);
  if (why === 'destroy') { await MON[m.id]?.destroyed?.(G, m.owner); await respond(G, s, 'dead', { id: m.id }); }
}
async function unequip(G, uid) { for (const s of [0, 1]) for (let i = 0; i < 5; i++) if (G.p[s].st[i]?.eq === uid) await dropST(G, s, 'st', i); }
async function bounce(G, r) {
  const m = at(G, r); G.p[r.s].mon[r.i] = null; await unequip(G, m.uid);
  G.p[m.owner][C[m.id].extra ? 'extra' : 'hand'].push(m.id); say(G, `${C[m.id].name} bị trả về.`);
}
async function destroy(G, uid) {
  const f = find(G, uid); if (!f || G.over !== null) return false;
  const { s, m } = f, me = G.p[s], subs = [];
  if (isGil(m.id) && m.up && m.saved !== G.n) subs.push(...from(G, s, ['grave'], id => C[id].race === WAR));
  if (C[m.id].race === WAR) subs.push(...from(G, s, ['grave'], id => id === 'DK3-010'));
  if (isArthur(m.id)) subs.push(...from(G, s, ['grave'], id => id === 'DK5-013'));
  if (C[m.id].race === WIZ) subs.push(...mons(G, s, (id, x) => id === 'DK1-011' && x.uid !== uid));
  const r = await one(G, s, uniq(subs), { text: `${C[m.id].name} sắp bị phá huỷ. Chọn lá chịu thay?`, opt: true, want: 'min' });
  if (r?.z === 'mon') { await destroy(G, at(G, r).uid); return false; }
  if (r) {
    if (isGil(m.id) && !['DK3-010'].includes(r.id)) m.saved = G.n;
    me.ban.push(pull(G, r)); say(G, `${C[r.id].name} bị loại khỏi mộ để cứu ${C[m.id].name}.`); return false;
  }
  await leave(G, s, find(G, uid).i, 'destroy'); return true;
}
async function wipe(G, list) { let n = 0; for (const uid of list) if (await destroy(G, uid)) n++; return n; }
const uids = (G, s, f = () => true) => G.p[s].mon.filter(m => m && f(m)).map(m => m.uid);

// Mục tiêu hợp lệ: Thần miễn chọn; Tư Tế Ziggurat che các Chiến binh khác khỏi Phép/Bẫy
const canAim = (G, s, m, st) => !C[m.id].god && !(st && m.up && C[m.id].race === WAR && has(G, s, (id, x) => id === 'DK3-007' && x.uid !== m.uid));
const foes = (G, p, st, f = () => true) => refs(G, 1 - p, 'mon', (id, m) => canAim(G, 1 - p, m, st) && f(id, m));
const foeST = (G, p) => [...refs(G, 1 - p, 'st'), ...refs(G, 1 - p, 'field')];
async function killOne(G, p, opts) { const r = await one(G, p, opts, { text: 'Chọn quái thú để phá huỷ' }); if (r) await destroy(G, at(G, r).uid); }
async function killST(G, p) { const r = await one(G, p, foeST(G, p), { text: 'Chọn Phép/Bẫy để phá huỷ' }); if (r) await breakST(G, r); }
async function seize(G, p, opts) {
  if (free(G.p[p].mon) < 0) return;
  const r = await one(G, p, opts, { text: 'Chọn quái thú để giành quyền điều khiển' }); if (!r) return;
  const m = at(G, r); G.p[r.s].mon[r.i] = null; G.p[p].mon[free(G.p[p].mon)] = m;
  Object.assign(m, { up: true, pos: 'atk', attacked: false, moved: false, home: m.home ?? r.s }); say(G, `${nm(G, p)} điều khiển ${C[m.id].name} đến hết lượt.`);
}
const onceKey = (G, p, k) => G.p[p].once[k] !== G.n;
const useOnce = (G, p, k) => { G.p[p].once[k] = G.n; };

// --- dung hợp và nghi thức
const RECIPE = {
  'DK1-EX1': [id => id === 'DK1-001', id => C[id].race === WAR], 'DK2-EX2': [id => id === 'DK2-001', id => C[id].race === DRA && C[id].lv >= 5],
  'DK3-EX1': [isGil, id => id === 'DK3-002'], 'DK5-EX1': [id => id === 'DK5-001', id => id === 'DK5-002'],
};
const stock = (G, p, f) => [...refs(G, p, 'hand', id => C[id].k === 'mon' && !C[id].god && f(id)), ...refs(G, p, 'mon', id => !C[id].god && f(id))];
const same = (a, b) => a.z === b.z && a.i === b.i;
const fuse = (G, p, id) => { const [f, g] = RECIPE[id] || []; if (!f) return []; const B = stock(G, p, g); return stock(G, p, f).filter(a => B.some(b => !same(a, b) && (free(G.p[p].mon) >= 0 || a.z === 'mon' || b.z === 'mon'))); };
const fusable = (G, p) => uniq(refs(G, p, 'extra', id => fuse(G, p, id).length > 0));
async function spend(G, p, rs) {
  for (const id of pullAll(G, rs.filter(r => r.z === 'hand'))) toGrave(G, p, id);
  for (const r of rs) if (r.z === 'mon') await leave(G, p, r.i, 'cost');
}
async function fusion(G, p) {
  const t = await one(G, p, fusable(G, p), { text: 'Chọn quái thú Dung hợp' }); if (!t) return;
  const a = await one(G, p, fuse(G, p, t.id), { text: 'Chọn nguyên liệu thứ nhất', want: 'min' });
  const b = await one(G, p, stock(G, p, RECIPE[t.id][1]).filter(x => !same(x, a) && (free(G.p[p].mon) >= 0 || a.z === 'mon' || x.z === 'mon')), { text: 'Chọn nguyên liệu thứ hai', want: 'min' });
  await spend(G, p, [a, b]); await special(G, p, refs(G, p, 'extra', id => id === t.id)[0]);
}
const ritualOK = (G, p) => s => s.reduce((n, r) => n + C[r.id].lv, 0) >= 8 && (free(G.p[p].mon) >= 0 || s.some(r => r.z === 'mon'));
const RITE = id => ({
  can: (G, p) => refs(G, p, 'extra', x => x === id).length > 0 && ritualOK(G, p)(stock(G, p, () => true)),
  ai: (G, p) => stock(G, p, () => true).filter(r => C[r.id].atk < 2400).reduce((n, r) => n + C[r.id].lv, 0) >= 8,
  run: async (G, p) => { const m = await pick(G, p, stock(G, p, () => true), { text: 'Hiến tế tổng cấp từ 8 trở lên', want: 'min', done: ritualOK(G, p) }); if (!m) return; await spend(G, p, m); await special(G, p, refs(G, p, 'extra', x => x === id)[0]); },
});

// --- hiệu ứng quái thú
const room = (G, p) => free(G.p[p].mon) >= 0;
const small = (r, not) => id => C[id].race === r && C[id].lv <= 4 && id !== not && !C[id].extra;
const MON = {
  'GOD-001': { main: [
    { key: 'god', label: 'Hiến tế 1 quái, tăng vĩnh viễn ATK', can: (G, p, u) => refs(G, p, 'mon', (id, m) => m.uid !== u).length > 0, ai: () => false,
      run: async (G, p, u) => { const r = await one(G, p, refs(G, p, 'mon', (id, m) => m.uid !== u), { text: 'Chọn quái thú để hiến tế' }), n = at(G, r).base?.[0] ?? C[r.id].atk ?? 0; await leave(G, p, r.i, 'cost'); const f = find(G, u); if (f) f.m.mod += n; } },
    { key: 'god', label: 'Trả LP, tăng ATK hết lượt', can: (G, p) => G.p[p].lp > 100 && !!H.amount && p === 0, ai: () => false,
      run: async (G, p, u) => { const n = await H.amount(Math.floor((G.p[p].lp - 1) / 100) * 100); if (n) { pay(G, p, n); find(G, u).m.tmp += n; } } },
    { key: 'god', label: 'Trả 1000 LP, phá 1 quái đối thủ', can: (G, p) => G.p[p].lp > 1000 && count(G.p[1 - p].mon) > 0, ai: (G, p) => G.p[p].lp > 1800,
      run: async (G, p) => { pay(G, p, 1000); await killOne(G, p, refs(G, 1 - p, 'mon')); } }] },
  'GOD-002': {
    summon: async G => { for (const s of G.p) s.grave.push(...s.deck.splice(-3)); say(G, 'Mỗi bên gửi 3 lá trên cùng xuống mộ.'); },
    main: [{ label: 'Đại Hồng Thuỷ', can: G => G.p[0].grave.length + G.p[1].grave.length >= 10, ai: (G, p) => count(G.p[1 - p].mon) > count(G.p[p].mon) - 1,
      run: async (G, p, u) => {
        for (const s of [0, 1]) for (let i = 0; i < 5; i++) { const m = G.p[s].mon[i]; if (m && m.uid !== u) { G.p[s].mon[i] = null; await unequip(G, m.uid); G.p[m.owner][C[m.id].extra ? 'extra' : 'deck'].push(m.id); } }
        for (const s of G.p) { for (const id of s.grave.splice(0)) s[C[id].extra ? 'extra' : 'deck'].push(id); shuffle(s.deck); }
        say(G, 'Đại Hồng Thuỷ cuốn mọi quái thú khác và hai mộ về bộ bài.');
      } }] },
  'GOD-003': {
    summon: async (G, p, u) => { const f = find(G, u); if (f) f.m.noatk = G.n; await quake(G); },
    main: [{ label: 'Địa Chấn: trả 1000 LP, phá mọi Phép/Bẫy', key: 'quake', can: (G, p) => G.p[p].lp > 1000 && [0, 1].some(s => foeST(G, s).length), ai: (G, p) => G.p[p].lp > 2000 && foeST(G, p).length >= 2 + foeST(G, 1 - p).length, run: async (G, p) => { pay(G, p, 1000); await quake(G); } },
      { label: 'Diệt Thổ: hiến tế 2 quái khác, quét sân', can: (G, p, u) => !find(G, u).m.spent && refs(G, p, 'mon', (id, m) => m.uid !== u).length >= 2, ai: (G, p) => count(G.p[1 - p].mon) >= 2,
        run: async (G, p, u) => {
          find(G, u).m.spent = true; const t = await pick(G, p, refs(G, p, 'mon', (id, m) => m.uid !== u), { n: 2, text: 'Chọn 2 quái thú để hiến tế', want: 'min' });
          for (const r of t) await leave(G, p, r.i, 'cost');
          const n = await wipe(G, [...uids(G, 1 - p), ...uids(G, p, m => m.uid !== u)]);
          for (const s of [0, 1]) if (G.p[s].field) await breakST(G, { z: 'field', s, i: 0 });
          damage(G, 1 - p, 300 * n);
        } }] },
  'DK1-002': { summon: (G, p) => search(G, p, ['deck'], small(WIZ, 'DK1-002'), 'Thêm 1 Phù thuỷ lên tay') },
  'DK1-003': { summon: async (G, p, u, how) => { if (how === 'normal') await callOne(G, p, ['hand', 'deck'], small(WIZ), 'Triệu hồi đặc biệt 1 Phù thuỷ cấp 4 trở xuống'); } },
  'DK1-004': { hand: { can: (G, p) => has(G, p, race(WIZ)) }, leave: async (G, p) => heal(G, p, 300) },
  'DK1-005': { main: [{ label: 'Bỏ 1 lá, lấy 1 Phép từ mộ', can: (G, p) => G.p[p].hand.length > 0 && G.p[p].grave.some(id => C[id].k === 'spell'), ai: (G, p) => G.p[p].hand.length > 2,
    run: async (G, p) => { const s = await one(G, p, from(G, p, ['grave'], id => C[id].k === 'spell'), { text: 'Chọn Phép trong mộ' }); pull(G, s); await discard(G, p); G.p[p].hand.push(s.id); } }] },
  'DK1-006': { leave: async (G, p) => draw(G, p, 1) },
  'DK1-007': { summon: killST }, 'DK3-006': { summon: killST }, 'DK5-008': { summon: killST },
  'DK1-008': { main: [{ label: 'Hiến tế cùng 1 Phù thuỷ khác, gọi Valdemar', can: (G, p, u) => from(G, p, ['hand', 'deck'], id => id === 'DK1-001').length > 0 && has(G, p, (id, m) => race(WIZ)(id) && m.uid !== u),
    ai: (G, p, u) => has(G, p, (id, m) => race(WIZ)(id) && m.uid !== u && C[id].atk < 2000),
    run: async (G, p, u) => { const r = await one(G, p, mons(G, p, (id, m) => race(WIZ)(id) && m.uid !== u), { text: 'Chọn Phù thuỷ để hiến tế', want: 'min' }); await leave(G, p, r.i, 'cost'); await leave(G, p, find(G, u).i, 'cost'); await callOne(G, p, ['hand', 'deck'], id => id === 'DK1-001', 'Gọi Valdemar'); } }] },
  'DK1-009': { summon: (G, p) => killOne(G, p, foes(G, p, false, (id, m) => m.up && atk(G, 1 - p, m) <= 1500)) },
  'DK1-EX1': { main: [{ label: 'Phá 1 Phép/Bẫy của đối thủ', can: (G, p) => foeST(G, p).length > 0, run: killST }] },
  'DK2-002': { start: async (G, p, u) => {
    if (!from(G, p, ['hand', 'deck'], id => id === 'DK2-001').length) return;
    await leave(G, p, find(G, u).i, 'cost'); await callOne(G, p, ['hand', 'deck'], id => id === 'DK2-001', 'Gọi Quang Long Sariel');
  } },
  'DK2-004': { leave: (G, p) => callOne(G, p, ['deck'], small(DRA, 'DK2-004'), 'Triệu hồi đặc biệt 1 Rồng cấp 4 trở xuống') },
  'DK2-010': { noNormal: true, hand: { label: 'Trả 1000 LP, loại 3 Rồng trong mộ để triệu hồi', can: (G, p) => G.p[p].lp > 1000 && G.p[p].grave.filter(race(DRA)).length >= 3 && G.p[p].grave.some(isSariel),
    ai: (G, p) => count(G.p[1 - p].mon) + count(G.p[1 - p].st) >= count(G.p[p].mon) + 1 && G.p[p].lp > 1500,
    run: async (G, p, h) => {
      const t = await pick(G, p, refs(G, p, 'grave', race(DRA)), { text: 'Loại 3 Rồng, trong đó có Sariel', opt: true, done: s => s.length === 3 && s.some(r => isSariel(r.id)) }) ??
        (p ? (() => { const all = refs(G, p, 'grave', race(DRA)), s = all.find(r => isSariel(r.id)); return [s, ...all.filter(r => r !== s).slice(0, 2)]; })() : null);
      if (!t) return false;
      pay(G, p, 1000); const base = [0, 1].map(k => Math.floor(t.reduce((n, r) => n + (C[r.id][k ? 'def' : 'atk'] ?? 0), 0) / 2));
      G.p[p].ban.push(...pullAll(G, t)); return special(G, p, { z: 'hand', s: p, i: h }, { base, pos: 'atk' });
    } },
    summon: async (G, p, u) => {
      let n = await wipe(G, [...uids(G, 1 - p), ...uids(G, p, m => m.uid !== u)]);
      for (const s of [1 - p, p]) for (const r of [...refs(G, s, 'st'), ...refs(G, s, 'field')]) if (await breakST(G, r)) n++;
      damage(G, 1 - p, 200 * n);
    } },
  'DK2-011': { summon: (G, p) => search(G, p, ['deck'], id => (C[id].race === DRA && C[id].lv <= 2) || id === 'DK2-S06', 'Thêm Rồng cấp 2 trở xuống hoặc Nghi Thức Long Kỵ') },
  'DK2-EX1': { pierce: true, slay: async (G, p) => damage(G, 1 - p, 300) }, 'DK2-EX2': { pierce: true }, 'DK2-009': { pierce: true },
  'DK3-002': { hand: { can: (G, p) => has(G, p, isGil) }, destroyed: (G, p) => callOne(G, p, ['hand', 'deck'], isGil, 'Gọi Gilgamesh') },
  'DK3-005': { summon: (G, p) => search(G, p, ['deck'], id => isGil(id) || id === 'DK3-002', 'Thêm Gilgamesh hoặc Enkidu') },
  'DK3-008': { destroyed: (G, p) => callOne(G, p, ['deck'], small(WAR, 'DK3-008'), 'Gọi 1 Chiến binh cấp 4 trở xuống') },
  'DK3-011': { grave: { label: 'Loại khỏi mộ: 1 Chiến binh +500 ATK', can: (G, p) => has(G, p, race(WAR)), ai: (G, p) => canBattle(G) && count(G.p[1 - p].mon) > 0,
    run: async (G, p, i) => { const r = await one(G, p, mons(G, p, race(WAR)), { text: 'Chọn Chiến binh nhận 500 ATK' }); G.p[p].ban.push(...G.p[p].grave.splice(i, 1)); at(G, r).tmp += 500; } } },
  'DK3-EX1': { destroyed: (G, p) => callOne(G, p, ['grave'], isGil, 'Gọi Gilgamesh từ mộ') },
  'DK4-001': { summon: (G, p) => seize(G, p, foes(G, p, false)) },
  'DK4-002': { hit: async (G, p) => steal(G, p) },
  'DK4-003': { destroyed: async (G, p) => damage(G, 1 - p, 400) },
  'DK4-004': { direct: true },
  'DK4-005': { main: [{ label: 'Đối thủ mất 200 LP', can: () => true, run: async (G, p) => damage(G, 1 - p, 200) }] },
  'DK4-006': { summon: async (G, p) => { const id = randomFromHand(G, 1 - p); if (id) { toGrave(G, 1 - p, id); say(G, `${nm(G, 1 - p)} bỏ ${C[id].name}.`); } } },
  'DK4-008': { flip: async (G, p) => { const r = await one(G, p, foes(G, p, false), { text: 'Chọn quái thú để trả về tay' }); if (r) await bounce(G, r); } },
  'DK4-009': { summon: async (G, p) => { const r = await one(G, p, refs(G, 1 - p, 'st', (id, x) => !x.up), { text: 'Chọn lá úp để lấy' }); if (r) { G.p[p].hand.push(r.id); G.p[r.s].st[r.i] = null; say(G, `${nm(G, p)} lấy 1 lá úp của đối thủ.`); } } },
  'DK4-EX1': { hit: async (G, p) => { damage(G, 1 - p, 300); steal(G, p); } },
  'DK5-001': { start: async (G, p, u) => crownUp(G, u) }, 'DK5-EX1': { start: async (G, p, u) => crownUp(G, u) },
  'DK5-002': { summon: (G, p) => callOne(G, p, ['hand', 'deck'], id => id === 'DK5-001', 'Gọi Vua Arthur') },
  'DK5-003': { hand: { can: (G, p) => has(G, p, isArthur) }, summon: (G, p) => killOne(G, p, foes(G, p, false)) },
  'DK5-005': { summon: async (G, p) => has(G, p, isArthur) ? draw(G, p, 1) : search(G, p, ['deck'], id => id === 'DK5-001', 'Thêm Vua Arthur') },
  'DK5-007': { leave: (G, p) => search(G, p, ['deck', 'grave'], id => id === 'DK5-S01', 'Thêm Excalibur') },
  'DK5-009': { summon: async (G, p) => {
    const k = await one(G, p, from(G, p, ['deck'], id => KNIGHTS.includes(id)), { text: 'Gửi 1 Hiệp sĩ từ bộ bài xuống mộ', want: 'min' }); if (k) { toGrave(G, p, pull(G, k)); shuffle(G.p[p].deck); }
    const r = await one(G, p, foes(G, p, false, (id, m) => m.up), { text: 'Chọn quái thú mất 500 ATK' }); if (r) at(G, r).mod -= 500;
  } },
  'DK5-010': { summon: (G, p) => search(G, p, ['deck'], id => id === 'DK5-S01' || id === 'DK5-002', 'Thêm Excalibur hoặc Merlin') },
  'DK5-011': { destroyed: (G, p) => callOne(G, p, ['deck'], id => KNIGHTS.includes(id) && C[id].lv <= 4, 'Gọi 1 Hiệp sĩ cấp 4 trở xuống') },
};
const isSariel = id => id === 'DK2-001' || id === 'DK2-EX2';
const TAUNT = ['DK1-010', 'DK3-004', 'DK4-010', 'DK5-006'];
function crownUp(G, u) { const { m } = find(G, u); if ((m.crown || 0) < 5) { m.crown = (m.crown || 0) + 1; m.mod += 200; } }
async function quake(G) { for (const s of [0, 1]) for (const r of [...refs(G, s, 'st'), ...refs(G, s, 'field')]) await breakST(G, r); }

// --- phép
const DRAW2 = { can: (G, p) => G.p[p].deck.length >= 2, ai: (G, p) => G.p[p].deck.length > 6, run: async (G, p) => { draw(G, p, 2); await discard(G, p); } };
const WIND = { can: (G, p) => foeST(G, p).length > 0, run: killST };
const FUSE = { can: (G, p) => fusable(G, p).length > 0, run: fusion };
const REVIVE = f => ({ can: (G, p) => room(G, p) && G.p[p].grave.some(id => C[id].k === 'mon' && !C[id].god && f(id)), ai: (G, p) => G.p[p].grave.some(id => f(id) && C[id].atk >= 1500), run: (G, p) => callOne(G, p, ['grave'], id => C[id].k === 'mon' && !C[id].god && f(id), 'Chọn quái thú trong mộ') });
const NUKE = need => ({ can: (G, p) => has(G, p, need) && foes(G, p, true).length > 0, run: (G, p) => killOne(G, p, foes(G, p, true)) });
const SWAP = (r, id) => ({ can: (G, p) => has(G, p, race(r)) && from(G, p, ['hand', 'deck'], x => x === id).length > 0, ai: (G, p) => has(G, p, x => race(r)(x) && C[x].atk < 2000),
  run: async (G, p) => { const t = await one(G, p, mons(G, p, race(r)), { text: 'Chọn quái thú để hiến tế', want: 'min' }); await leave(G, p, t.i, 'cost'); await callOne(G, p, ['hand', 'deck'], x => x === id, 'Triệu hồi đặc biệt'); } });
const EQUIP = f => ({ equip: (G, p) => mons(G, p, f), can: (G, p) => has(G, p, f) });
const SPELL = {
  'DK1-S01': SWAP(WIZ, 'DK1-001'), 'DK3-S05': SWAP(WAR, 'DK3-001'),
  'DK1-S02': DRAW2, 'DK5-S08': DRAW2,
  'DK1-S03': { can: (G, p) => has(G, p, id => id === 'DK1-001' || id === 'DK1-EX1') && count(G.p[1 - p].mon) > 0, run: (G, p) => wipe(G, uids(G, 1 - p)) },
  'DK1-S04': NUKE(race(WIZ)), 'DK3-S06': NUKE(race(WAR)),
  'DK1-S05': { can: (G, p) => onceKey(G, p, 'S05') && G.p[p].grave.some(id => C[id].k === 'spell' && id !== 'DK1-S05'), run: (G, p) => { useOnce(G, p, 'S05'); return search(G, p, ['grave'], id => C[id].k === 'spell' && id !== 'DK1-S05', 'Chọn Phép trong mộ'); } },
  'DK1-S06': EQUIP(race(WIZ)), 'DK3-S03': EQUIP(race(WAR)), 'DK5-S01': EQUIP(() => true),
  'DK1-S07': WIND, 'DK2-S09': WIND, 'DK3-S07': WIND, 'DK4-S08': WIND, 'DK5-S05': WIND,
  'DK1-S08': {}, 'DK2-S05': {}, 'DK3-S02': {}, 'DK4-S05': {}, 'DK5-S03': {},
  'DK1-S09': REVIVE(() => true), 'DK2-S07': REVIVE(id => race(DRA)(id) && id !== 'DK2-010'), 'DK3-S04': REVIVE(race(WAR)), 'DK4-S07': REVIVE(race(JES)), 'DK5-S04': REVIVE(id => isArthur(id) || KNIGHTS.includes(id)),
  'DK1-S10': FUSE, 'DK2-S10': FUSE, 'DK3-S08': FUSE, 'DK5-S06': FUSE,
  'DK2-S01': { can: (G, p) => room(G, p) && G.p[p].hand.includes('DK2-001'), run: (G, p) => callOne(G, p, ['hand'], id => id === 'DK2-001', 'Gọi Sariel') },
  'DK2-S02': { can: (G, p) => G.p[p].hand.some(race(DRA)) && G.p[p].deck.length >= 2, ai: (G, p) => G.p[p].deck.length > 6, run: async (G, p) => { if (await discard(G, p, race(DRA), 'Chọn 1 Rồng để bỏ')) draw(G, p, 2); } },
  'DK2-S03': { can: (G, p) => has(G, p, id => id === 'DK2-001') && count(G.p[1 - p].mon) > 0, ai: (G, p) => count(G.p[1 - p].mon) > 1 || !!foes(G, p, false, (id, m) => m.up && atk(G, 1 - p, m) >= 2800).length,
    run: async (G, p) => { for (const r of mons(G, p, id => id === 'DK2-001')) at(G, r).noatk = G.n; await wipe(G, uids(G, 1 - p)); } },
  'DK2-S04': { can: (G, p) => foeST(G, p).length > 0, ai: (G, p) => foeST(G, p).length > 1, run: async (G, p) => { for (const r of foeST(G, p)) await breakST(G, r); } },
  'DK2-S06': RITE('DK2-EX1'), 'DK4-S06': RITE('DK4-EX1'),
  'DK2-S08': { can: (G, p) => stock(G, p, id => EGGS.includes(id)).some(r => r.z === 'mon' || room(G, p)) && from(G, p, ['hand', 'deck'], id => id === 'DK2-001').length > 0,
    run: async (G, p) => { const r = await one(G, p, stock(G, p, id => EGGS.includes(id)).filter(x => x.z === 'mon' || room(G, p)), { text: 'Chọn Trứng Rồng', want: 'min' }); await spend(G, p, [r]); await callOne(G, p, ['hand', 'deck'], id => id === 'DK2-001', 'Gọi Sariel'); } },
  'DK3-S01': { can: (G, p) => G.p[p].deck.some(small(WAR)), run: (G, p) => search(G, p, ['deck'], small(WAR), 'Thêm 1 Chiến binh cấp 4 trở xuống') },
  'DK4-S01': { can: (G, p) => room(G, p) && foes(G, p, true).length > 0, run: (G, p) => seize(G, p, foes(G, p, true)) },
  'DK4-S02': { can: () => true, run: async (G, p) => damage(G, 1 - p, 500) },
  'DK4-S03': { can: (G, p) => G.p[p].deck.length >= 2, ai: (G, p) => G.p[p].deck.length > 6, run: async (G, p) => { draw(G, p, 2); draw(G, 1 - p, 1); } },
  'DK4-S04': { can: (G, p) => G.p[1 - p].hand.length > 0, run: async (G, p) => steal(G, p) },
  'DK5-S02': { can: (G, p) => room(G, p) && (count(G.p[1 - p].mon) > count(G.p[p].mon) || has(G, 1 - p, id => C[id].god)) && from(G, p, ['hand', 'deck'], id => id === 'DK5-001').length > 0,
    run: async (G, p) => { const god = has(G, 1 - p, id => C[id].god); await callOne(G, p, ['hand', 'deck'], id => id === 'DK5-001', 'Gọi Vua Arthur'); if (god) await search(G, p, ['deck'], id => id === 'DK5-S01', 'Thêm Excalibur'); } },
  'DK5-S07': { can: (G, p) => G.p[p].deck.length > 0, run: async (G, p) => { heal(G, p, 800); draw(G, p, 1); } },
};

// --- bẫy. on: attack | summon | act | dead. run trả về true nếu chặn được hành động gốc
const aimed = (G, p, x) => { const f = find(G, x.uid); return !!f && canAim(G, f.s, f.m, true); };
const big = (G, p, x) => { const f = find(G, x.uid); return !!f && f.m.up && atk(G, f.s, f.m) >= 1500; };
const END = { on: 'attack', run: async G => { G.phase = 'main2'; return true; } };
const SLAY = { on: 'attack', can: aimed, run: async (G, p, x) => { await destroy(G, x.uid); return true; } };
const PARRY = { on: 'attack', run: async (G, p, x) => { if (aimed(G, p, x)) await destroy(G, x.uid); return true; } };
const SWEEP = (can = () => true) => ({ on: 'attack', can, run: async (G, p) => { await wipe(G, uids(G, 1 - p, m => m.up && m.pos === 'atk')); return false; } });
const COUNTER = r => ({ on: 'act', can: (G, p) => has(G, p, race(r)), run: async () => 'neg' });
const TRAP = {
  'DK1-T01': PARRY, 'DK1-T02': END, 'DK2-T04': END, 'DK3-T02': END, 'DK4-T03': END, 'DK5-T03': END,
  'DK1-T03': COUNTER(WIZ), 'DK3-T01': COUNTER(WAR),
  'DK1-T04': { on: 'summon', can: (G, p, x) => big(G, p, x) && aimed(G, p, x), run: async (G, p, x) => { const { m } = find(G, x.uid); m.mod -= 1000; m.noatk = G.n; } },
  'DK1-T05': SWEEP((G, p) => has(G, p, id => race(WIZ)(id) && C[id].lv >= 6)), 'DK2-T02': SWEEP(), 'DK3-T05': SWEEP(),
  'DK2-T01': { on: 'attack', can: aimed, run: async (G, p, x) => { const { m } = find(G, x.uid), n = Math.floor((m.base?.[0] ?? C[m.id].atk) / 2); await destroy(G, x.uid); damage(G, 1 - p, n); return true; } },
  'DK2-T03': { on: 'summon', can: (G, p, x) => big(G, p, x) && aimed(G, p, x), run: async (G, p, x) => { await destroy(G, x.uid); } },
  'DK2-T05': { on: 'dead', can: (G, p, x) => race(DRA)(x.id) && room(G, p) && G.p[p].deck.some(small(DRA)), run: (G, p) => callOne(G, p, ['deck'], small(DRA), 'Gọi 1 Rồng cấp 4 trở xuống') },
  'DK3-T03': SLAY, 'DK4-T02': SLAY,
  'DK3-T04': { on: 'dead', can: (G, p, x) => race(WAR)(x.id) && room(G, p) && from(G, p, ['deck', 'grave'], id => race(WAR)(id) && C[id].lv <= C[x.id].lv && !C[id].extra).length > 0, run: (G, p, x) => callOne(G, p, ['deck', 'grave'], id => race(WAR)(id) && C[id].lv <= C[x.id].lv && !C[id].extra, 'Gọi 1 Chiến binh') },
  'DK4-T01': { on: 'attack', run: async (G, p, x) => { const f = find(G, x.uid); damage(G, 1 - p, Math.floor(atk(G, f.s, f.m) / 2)); return true; } },
  'DK4-T04': { on: 'act', can: (G, p, x) => C[x.id].k === 'spell', run: async () => 'steal' },
  'DK4-T05': { on: 'summon', can: big, run: async (G, p, x) => damage(G, 1 - p, C[find(G, x.uid).m.id].lv * 100) },
  'DK5-T01': { on: 'attack', run: async (G, p, x) => { if (aimed(G, p, x)) await destroy(G, x.uid); const a = await one(G, p, mons(G, p, isArthur), { text: 'Chọn Arthur nhận 300 ATK' }); if (a) at(G, a).mod += 300; return true; } },
  'DK5-T02': { on: 'act', can: (G, p) => has(G, p, id => isArthur(id) || id === 'DK5-002') || G.p[p].hand.length > 0, run: async (G, p) => { if (!has(G, p, id => isArthur(id) || id === 'DK5-002')) await discard(G, p); return 'neg'; } },
  'DK5-T04': { on: 'summon', can: (G, p, x) => big(G, p, x) && (C[find(G, x.uid).m.id].god || aimed(G, p, x)), run: async (G, p, x) => { if (C[find(G, x.uid).m.id].god) { for (const m of G.p[1 - p].mon) if (m) m.mod -= 1500; } else await destroy(G, x.uid); } },
  'DK5-T05': { on: 'dead', can: (G, p, x) => (isArthur(x.id) || KNIGHTS.includes(x.id)) && room(G, p) && from(G, p, ['hand', 'deck', 'grave'], id => id === 'DK5-001').length > 0, run: (G, p) => callOne(G, p, ['hand', 'deck', 'grave'], id => id === 'DK5-001', 'Gọi Vua Arthur') },
};

// Báo một Phép/Bẫy vừa kích hoạt; trả về 'neg' hoặc 'steal' nếu bị chặn
async function activate(G, p, id) {
  say(G, `${nm(G, p)} kích hoạt ${C[id].name}.`); await H.show(id, p);
  const r = await respond(G, 1 - p, 'act', { id }); if (r) say(G, `${C[id].name} bị vô hiệu.`); return r;
}
const EVENT = { summon: 'Đối thủ vừa triệu hồi', attack: 'Đối thủ đang tấn công', act: 'Đối thủ kích hoạt', dead: 'Quái thú của bạn vừa bị phá huỷ' };
async function respond(G, p, ev, x) {
  if (G.over !== null) return false;
  const me = G.p[p], quick = (id, c) => c.subIcon === 'spell_quick' && p === 0 && (ev === 'summon' || ev === 'attack') && G.turn !== p && SPELL[id].can(G, p);
  const opts = refs(G, p, 'st', (id, c) => !c.up && c.turn < G.n && (C[id].k === 'trap' ? !x.noTrap && TRAP[id].on === ev && (TRAP[id].can?.(G, p, x) ?? true) : quick(id, C[id])));
  if (ev === 'act' && me.hand.length > (p ? 1 : 0)) opts.push(...mons(G, p, (id, m) => id === 'DK5-002' && m.used?.neg !== G.n));
  if (ev === 'attack') opts.push(...from(G, p, ['grave'], id => id === 'DK5-006' || (id === 'DK5-T03' && !count(me.mon) && !x.noTrap)));
  const about = x.id || find(G, x.uid)?.m.id;
  const r = await one(G, p, opts, { opt: true, text: `${EVENT[ev]}: ${C[about].name}. Bạn có đáp trả không?` });
  if (!r) return false;
  if (r.z === 'mon') { (at(G, r).used ??= {}).neg = G.n; await discard(G, p); say(G, 'Merlin chặn đứng ma pháp.'); return 'neg'; }
  if (r.z === 'grave') { me.ban.push(pull(G, r)); say(G, `${nm(G, p)} loại ${C[r.id].name} khỏi mộ để chặn đòn.`); if (r.id === 'DK5-T03') G.phase = 'main2'; return true; }
  me.st[r.i] = null;
  const no = await activate(G, p, r.id);
  if (no) { no === 'steal' ? G.p[1 - p].hand.push(r.id) : toGrave(G, p, r.id); return false; }
  const out = C[r.id].k === 'trap' ? await TRAP[r.id].run(G, p, x) : (await SPELL[r.id].run(G, p), false);
  toGrave(G, p, r.id);
  return ev === 'act' ? out : ev === 'attack' ? !!out : false;
}

// --- lượt chơi
function newGame(d0, d1, lp, names, first = Math.random() * 2 | 0) {
  const side = d => ({ lp, deck: shuffle(d.filter(id => !C[id].extra)), extra: d.filter(id => C[id].extra), hand: [], mon: Array(5).fill(null), st: Array(5).fill(null), field: null, grave: [], ban: [], once: {}, summoned: false });
  const G = { p: [side(d0), side(d1)], names, lp, n: 0, uid: 0, turn: 1 - first, phase: 'main', over: null, log: [] };
  for (const p of [0, 1]) draw(G, p, 5);
  return G;
}
async function startTurn(G) {
  const p = G.turn = 1 - G.turn; G.n++; G.phase = 'main'; G.p[p].summoned = false;
  for (const m of G.p[p].mon) if (m) m.moved = m.attacked = false;
  say(G, `Lượt ${G.n}: ${nm(G, p)} rút bài.`); draw(G, p, 1); await H.tick();
  if (G.p[p].field?.id === 'DK4-S05') damage(G, 1 - p, 100);
  if (G.p[p].field?.id === 'DK5-S03' && new Set(mons(G, p, id => KNIGHTS.includes(id)).map(r => r.id)).size >= 2) draw(G, p, 1);
  for (const u of uids(G, p, m => m.up)) if (G.over === null && find(G, u)) await MON[find(G, u).m.id]?.start?.(G, p, u);
}
async function endTurn(G) {
  const p = G.turn, over = G.p[p].hand.length - 6;
  if (over > 0) for (const id of pullAll(G, await pick(G, p, refs(G, p, 'hand'), { n: over, text: `Tay quá 6 lá, chọn ${over} lá để bỏ`, want: 'min' }))) toGrave(G, p, id);
  for (const s of [0, 1]) for (let i = 0; i < 5; i++) {
    const m = G.p[s].mon[i]; if (!m) continue; m.tmp = 0;
    if (m.home === undefined) continue;
    const h = m.home; delete m.home; if (h === s) continue;
    const j = free(G.p[h].mon); if (j < 0) { await leave(G, s, i, 'cost'); continue; }
    G.p[s].mon[i] = null; G.p[h].mon[j] = m; say(G, `${C[m.id].name} trở về với ${nm(G, h)}.`);
  }
  if (G.over === null) await startTurn(G);
}
const mainPhase = G => G.over === null && G.phase !== 'battle';
const need = c => c.god ? 3 : c.lv >= 7 ? 2 : c.lv >= 5 ? 1 : 0;
const worth = (t, id) => (t === 'DK1-004' && C[id].race === WIZ) || (t === 'DK2-003' && C[id].race === DRA) || (t === 'DK5-012' && (id === 'DK5-001' || id === 'DK5-002')) ? 2 : 1;
const paid = (s, id) => s.reduce((n, r) => n + worth(r.id, id), 0) >= need(C[id]);
function canSummon(G, p, id) {
  const me = G.p[p], c = C[id];
  return mainPhase(G) && c.k === 'mon' && !MON[id]?.noNormal && !me.summoned && (need(c) ? paid(refs(G, p, 'mon'), id) : free(me.mon) >= 0);
}
async function summon(G, p, h, set = false) {
  const me = G.p[p], id = me.hand[h], c = C[id];
  if (!canSummon(G, p, id) || (set && c.god)) return false;
  let base;
  if (need(c)) {
    const t = await pick(G, p, refs(G, p, 'mon'), { text: `Chọn vật tế cho ${c.name}`, opt: true, want: 'min', done: s => paid(s, id) }); if (!t) return false;
    if (id === 'GOD-001') base = ['atk', 'def'].map((k, j) => t.reduce((n, r) => n + (at(G, r).base?.[j] ?? C[r.id][k] ?? 0), 0));
    me.hand.splice(h, 1); me.summoned = true;
    for (const r of t) await leave(G, p, r.i, 'cost');
    if (G.over !== null || !room(G, p)) { toGrave(G, p, id); return true; }
  } else { me.hand.splice(h, 1); me.summoned = true; }
  const m = put(G, p, id, { up: !set, pos: set ? 'def' : 'atk', moved: true, ...(base && { base }) });
  say(G, set ? `${nm(G, p)} úp một quái thú.` : `${nm(G, p)} triệu hồi ${c.name}.`); await H.tick();
  if (!set) await arrived(G, p, m.uid, 'normal');
  return true;
}
function setCard(G, p, h) {
  const me = G.p[p], i = free(me.st); if (!mainPhase(G) || i < 0) return false;
  me.st[i] = { id: me.hand.splice(h, 1)[0], turn: G.n, up: false }; say(G, `${nm(G, p)} úp một lá Phép/Bẫy.`); return true;
}
const canCast = (G, p, id, z) => mainPhase(G) && C[id].k === 'spell' && (SPELL[id].can?.(G, p) ?? true) && (!SPELL[id].equip || z === 'st' || free(G.p[p].st) >= 0);
async function cast(G, p, z, i) {
  const me = G.p[p], id = z === 'hand' ? me.hand[i] : me.st[i].id, s = SPELL[id];
  if (!canCast(G, p, id, z)) return false;
  z === 'hand' ? me.hand.splice(i, 1) : me.st[i] = null;
  const no = await activate(G, p, id);
  if (no) { no === 'steal' ? G.p[1 - p].hand.push(id) : toGrave(G, p, id); return true; }
  if (s.equip) {
    const t = await one(G, p, s.equip(G, p), { text: `Trang bị ${C[id].name} cho` }), j = free(me.st);
    if (t && j >= 0) me.st[j] = { id, turn: G.n, up: true, eq: at(G, t).uid }; else toGrave(G, p, id);
  } else if (C[id].frame === 'field') { if (me.field) toGrave(G, p, me.field.id); me.field = { id, up: true }; }
  else { await s.run(G, p); toGrave(G, p, id); }
  return true;
}
async function turnPos(G, p, i) {
  const m = G.p[p].mon[i]; if (!mainPhase(G) || !m || m.moved || m.attacked) return false;
  m.moved = true;
  if (m.up) m.pos = m.pos === 'atk' ? 'def' : 'atk';
  else { m.up = true; m.pos = 'atk'; say(G, `${nm(G, p)} lật ${C[m.id].name}.`); await H.tick(); await MON[m.id]?.flip?.(G, p); }
  return true;
}
// Mọi hành động hợp lệ trong Main Phase, dùng chung cho nút bấm và máy
function acts(G, p) {
  if (!mainPhase(G) || G.turn !== p) return [];
  const me = G.p[p], out = [], add = (z, i, kind, label, run, ai = () => true) => out.push({ z, i, kind, label, run, ai });
  me.hand.forEach((id, h) => {
    const c = C[id], e = MON[id]?.hand;
    if (c.k === 'mon') {
      if (e && e.can(G, p) && room(G, p)) add('hand', h, 'fx', e.label || 'Triệu hồi đặc biệt', () => e.run ? e.run(G, p, h) : special(G, p, { z: 'hand', s: p, i: h }), () => e.ai?.(G, p) ?? true);
      if (canSummon(G, p, id)) { add('hand', h, 'summon', need(c) ? `Triệu hồi (cần ${need(c)} vật tế)` : 'Triệu hồi thế công', () => summon(G, p, h)); if (!c.god) add('hand', h, 'set', 'Úp thế thủ', () => summon(G, p, h, true)); }
    } else {
      if (canCast(G, p, id, 'hand')) add('hand', h, 'fx', 'Dùng phép', () => cast(G, p, 'hand', h), () => (SPELL[id].ai?.(G, p) ?? true) && !(c.frame === 'field' && me.field));
      if (free(me.st) >= 0) add('hand', h, 'setst', 'Úp xuống', async () => setCard(G, p, h));
    }
  });
  me.st.forEach((x, i) => { if (x && !x.up && canCast(G, p, x.id, 'st')) add('st', i, 'fx', 'Dùng phép', () => cast(G, p, 'st', i), () => SPELL[x.id].ai?.(G, p) ?? true); });
  me.mon.forEach((m, i) => {
    if (!m) return;
    if (!m.moved && !m.attacked) add('mon', i, 'turn', !m.up ? 'Lật ngửa' : m.pos === 'atk' ? 'Đổi sang thế thủ' : 'Đổi sang thế công', () => turnPos(G, p, i));
    if (m.up) for (const [k, e] of (MON[m.id]?.main || []).entries()) {
      const key = e.key || k; if (m.used?.[key] === G.n || !e.can(G, p, m.uid)) continue;
      add('mon', i, 'fx', e.label, async () => { (m.used ??= {})[key] = G.n; say(G, `Hiệu ứng ${C[m.id].name}.`); await e.run(G, p, m.uid); }, () => e.ai?.(G, p, m.uid) ?? true);
    }
  });
  me.grave.forEach((id, i) => { const e = MON[id]?.grave; if (e?.can(G, p)) add('grave', i, 'fx', `${C[id].name}: ${e.label}`, () => e.run(G, p, i), () => e.ai(G, p)); });
  return out;
}
const canBattle = G => G.over === null && G.phase === 'main' && G.n > 1;
const canAttack = (G, p, i) => { const m = G.p[p].mon[i]; return G.over === null && G.phase === 'battle' && !!m && m.up && m.pos === 'atk' && !m.attacked && m.noatk !== G.n; };
// ô có thể đánh; -1 là đánh thẳng
function targets(G, p, i) {
  const foe = G.p[1 - p].mon, taunt = mons(G, 1 - p, id => TAUNT.includes(id)).map(r => r.i); if (taunt.length) return taunt;
  const all = foe.flatMap((m, j) => m ? [j] : []);
  return !all.length ? [-1] : MON[G.p[p].mon[i].id]?.direct ? [...all, -1] : all;
}
function clash(G, p, i, j) { const a = G.p[p].mon[i], d = G.p[1 - p].mon[j]; return [stat(G, p, a, d)[0], stat(G, 1 - p, d, a)[d.pos === 'atk' ? 0 : 1]]; }
async function attack(G, p, i, j) {
  const q = 1 - p, a = G.p[p].mon[i]; if (!canAttack(G, p, i) || !targets(G, p, i).includes(j)) return false;
  const d = j < 0 ? null : G.p[q].mon[j], fx = MON[a.id] || {};
  a.attacked = true; say(G, `${C[a.id].name} tấn công${d ? '' : ' trực tiếp'}!`);
  const stop = await respond(G, q, 'attack', { uid: a.uid, noTrap: a.id === 'DK3-012' });
  const f = find(G, a.uid); if (stop || G.over !== null || !f || f.s !== p) return true;
  if (d && !find(G, d.uid)) return true;
  await H.strike(p, f.i, d ? find(G, d.uid).i : -1);
  const hit = async n => { if (n <= 0) return; damage(G, q, n); if (G.over === null) await fx.hit?.(G, p, a.uid); };
  if (!d) { await hit(atk(G, p, a)); return true; }
  const flipped = !d.up; d.up = true; const [x, y] = clash(G, p, f.i, find(G, d.uid).i), inAtk = d.pos === 'atk';
  let slain = false;
  if (x > y) slain = await destroy(G, d.uid);
  else if (inAtk && x === y) { if (x > 0) { slain = await destroy(G, d.uid); await destroy(G, a.uid); } }
  else if (inAtk) await destroy(G, a.uid);
  if (x > y && (inAtk || fx.pierce)) await hit(x - y); else if (x < y) damage(G, p, y - x);
  if (slain && G.over === null) await fx.slay?.(G, p);
  if (flipped && G.over === null) await MON[d.id]?.flip?.(G, q);
  return true;
}

// --- máy chơi
async function ai(G, p) {
  const me = G.p[p], q = 1 - p, foe = G.p[q];
  const top = s => Math.max(0, ...mons(G, s).map(r => atk(G, s, at(G, r))));
  const effects = async () => { for (let k = 0; k < 25; k++) { const a = acts(G, p).find(x => x.kind === 'fx' && x.ai()); if (!a) return; await a.run(); await H.tick(); } };
  await effects();
  let best = null;
  if (G.over === null) me.hand.forEach((id, h) => {
    if (!canSummon(G, p, id)) return;
    const c = C[id], own = refs(G, p, 'mon').sort((a, b) => score(G, a) - score(G, b)), t = []; for (const r of own) { if (paid(t, id)) break; t.push(r); }
    const a = c.god ? 4000 : c.atk ?? 0; if (t.some(r => score(G, r) + 300 >= a)) return;
    const e = MON[id] || {}, set = !c.god && (!!e.flip || (!e.summon && !e.direct && ((a < top(q) && c.def >= a) || a < 1000)));
    const v = (set ? c.def - 400 : a) + t.length * 250 + (e.summon ? 500 : 0) + (e.start && !set ? 300 : 0);
    if (!best || v > best.v) best = { h, set, v };
  });
  if (best) { await summon(G, p, best.h, best.set); await H.tick(); await effects(); }
  for (let i = 0; i < 5 && G.over === null; i++) {
    const m = me.mon[i]; if (!m || m.moved) continue;
    const a = atk(G, p, m), want = a > 0 && (a >= top(q) || MON[m.id]?.direct) && !TAUNT.includes(m.id) ? 'atk' : 'def';
    if (m.up ? m.pos !== want : want === 'atk' || MON[m.id]?.flip) await turnPos(G, p, i);
  }
  for (let h = me.hand.length - 1; h >= 0 && G.over === null; h--) if (C[me.hand[h]].k === 'trap') setCard(G, p, h);
  await H.tick();
  if (canBattle(G)) {
    G.phase = 'battle';
    for (const u of uids(G, p).sort((a, b) => atk(G, p, find(G, b).m) - atk(G, p, find(G, a).m))) {
      const f = find(G, u); if (!f || f.s !== p || !canAttack(G, p, f.i)) continue;
      let j = null, v = -1;
      for (const t of targets(G, p, f.i)) {
        if (t < 0) { if (atk(G, p, f.m) + 500 > v) { v = atk(G, p, f.m) + 500; j = t; } continue; }
        const d = foe.mon[t], [x, real] = clash(G, p, f.i, t), y = d.up ? real : 1450, w = d.up && d.pos === 'atk' ? y + 1000 : y;
        if (x > y && w > v) { v = w; j = t; }
      }
      if (j !== null) { await attack(G, p, f.i, j); await H.tick(); }
    }
    if (G.over === null) { G.phase = 'main2'; await effects(); }
  }
  if (G.over === null) await endTurn(G);
}
if (typeof module !== 'undefined') module.exports = { H, MON, SPELL, TRAP, newGame, startTurn, endTurn, ai, attack, summon, cast, stat, atk, acts, put, find, destroy, targets, respond };
