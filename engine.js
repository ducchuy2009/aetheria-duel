// Luật đấu của Aetheria Duel. G là dữ liệu thuần (lưu được); H là các móc giao diện.
if (typeof require !== 'undefined') Object.assign(globalThis, require('./cards.js'));
const H = { pick: null, amount: null, menu: null, tick: async () => {}, strike: async () => {}, show: async () => {} };
const WIZ = 'phù thuỷ', DRA = 'rồng', WAR = 'chiến binh', JES = 'hề';
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0;[a[i], a[j]] = [a[j], a[i]]; } return a; };
const say = (G, s) => { G.log.push(s); if (G.log.length > 80) G.log.shift(); };
const free = a => a.indexOf(null);
const count = a => a.filter(Boolean).length;
const nm = (G, p) => G.names[p];
const KNIGHTS = ['DK5-003', 'DK5-004', 'DK5-005', 'DK5-006', 'DK5-007', 'DK5-008', 'DK5-013'];
const isArthur = id => id === 'DK5-001' || id === 'DK5-EX1';
const isVal = id => id === 'DK1-001' || id === 'DK1-EX1' || id === 'DK6-EX1';
const isGod = id => C[id].god;
const SOUL = 'GOD-TK1'; // Linh Tế: chỉ làm vật tế cho Thần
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
  if (m.id === 'GOD-002') { a = Math.min(6000, Math.max(2000, 200 * (me.grave.length + op.grave.length))); d = Math.max(0, 5800 - a); }
  if (!m.up) return [a, d];
  a += m.mod + m.tmp; d += m.tmpd || 0;
  const f = me.field?.id, knight = isArthur(m.id) || KNIGHTS.includes(m.id);
  if (f === 'DK1-S08' && c.race === WIZ) { a += 400; d += 300; }
  if (f === 'DK2-S05' && c.race === DRA) a += 300;
  if (f === 'DK3-S02' && c.race === WAR) { a += 200; d += 200; }
  if (f === 'DK4-S05' && c.race === JES) a += 200;
  if (f === 'DK5-S03' && knight) { a += 200; d += 200; }
  a -= 200 * mons(G, 1 - s, id => id === 'DK3-009').length;
  if (isVal(m.id)) a += 400 * mons(G, s, id => id === 'DK6-002').length;
  if (isGil(m.id)) a += 100 * me.grave.filter(id => id === 'DK3-003').length;
  if (isArthur(m.id)) a += 300 * new Set(mons(G, s, id => KNIGHTS.includes(id)).map(r => r.id)).size;
  if (m.id === 'DK5-004' && has(G, s, isArthur)) a += 500;
  for (const p of G.p) for (const e of p.st) if (e?.eq === m.uid) {
    a += e.id === 'DK5-S01' ? 500 : 600;
    if (e.id === 'DK5-S01' && isArthur(m.id)) a += 300 + (foe && C[foe.id].lv > c.lv ? 1000 : 0);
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
const human = p => p === 0 && !!H.pick;
const choose = async (G, p, text, labels, ai) => human(p) ? H.menu(text, labels) : ai;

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
  if (!r) return null;
  const id = G.p[r.s][r.z][r.i], uid = await enter(G, p, r, { owner: r.s, ...o });
  // Trận Đồ Triệu Linh: mỗi lá 1 lần mỗi lượt
  if (uid && G.over === null && C[id].race === WIZ) for (const x of G.p[p].st) if (x?.id === 'DK6-S10' && x.up && x.last !== G.n && free(G.p[p].mon) >= 0) {
    x.last = G.n; put(G, p, 'DK6-TK1', { pos: 'def', moved: true }); say(G, 'Trận Đồ Triệu Linh gọi 1 Tinh Linh Sao.'); await H.tick();
  }
  return uid;
}
async function enter(G, p, r, o) {
  if (G.over !== null || free(G.p[p].mon) < 0) return null;
  const id = pull(G, r); if (r.z === 'deck') shuffle(G.p[r.s].deck);
  const m = put(G, p, id, o); say(G, `${nm(G, p)} triệu hồi đặc biệt ${C[id].name}.`);
  await H.tick(); await arrived(G, p, m.uid, 'special'); return m.uid;
}
const callOne = async (G, p, zones, f, text, opt = false) => free(G.p[p].mon) < 0 ? null : special(G, p, await one(G, p, from(G, p, zones, f), { text, opt }));
// Hiệu ứng quái thú: đối thủ có thể vô hiệu, khi đó không mất chi phí
async function effect(G, p, id, run) {
  if (!run || G.over !== null) return false;
  if (await respond(G, 1 - p, 'fx', { id })) { say(G, `Hiệu ứng của ${C[id].name} bị vô hiệu.`); return false; }
  if (G.over === null) await run(); return true;
}
async function arrived(G, p, uid, how) {
  const id = find(G, uid).m.id, e = MON[id], no = await respond(G, 1 - p, 'summon', { uid });
  if (no !== 'neg' && e?.summon && (how === 'normal' || !e.normal)) await effect(G, p, id, () => e.summon(G, p, uid, how));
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
// Rời sân xuống mộ. why: destroy | cost | neg (lần triệu hồi bị vô hiệu). Token biến mất
async function leave(G, s, i, why) {
  const m = G.p[s].mon[i]; if (!m) return;
  const c = C[m.id], e = MON[m.id];
  G.p[s].mon[i] = null; await unequip(G, m.uid); if (!c.token) toGrave(G, m.owner, m.id); say(G, `${c.name} ${why === 'cost' ? c.token ? 'rời sân' : 'xuống mộ' : 'bị phá huỷ'}.`);
  if (G.over !== null || why === 'neg' || c.token) return;
  await effect(G, m.owner, m.id, e?.leave && (() => e.leave(G, m.owner)));
  if (why === 'destroy') { await effect(G, m.owner, m.id, e?.destroyed && (() => e.destroyed(G, m.owner))); await respond(G, s, 'dead', { id: m.id }); }
}
async function unequip(G, uid) { for (const s of [0, 1]) for (let i = 0; i < 5; i++) if (G.p[s].st[i]?.eq === uid) await dropST(G, s, 'st', i); }
async function bounce(G, r) {
  const m = at(G, r); G.p[r.s].mon[r.i] = null; await unequip(G, m.uid);
  if (!C[m.id].token) G.p[m.owner][C[m.id].extra ? 'extra' : 'hand'].push(m.id); say(G, `${C[m.id].name} bị trả về.`);
}
async function destroy(G, uid, battle = false) {
  const f = find(G, uid); if (!f || G.over !== null) return false;
  const { s, m } = f, me = G.p[s], subs = [];
  const wall = !battle && C[m.id].race === WAR && me.st.find(x => x?.id === 'DK3-T06' && x.up && x.last !== G.n);
  if (wall) { wall.last = G.n; say(G, `Thành Luỹ Bất Diệt che chở ${C[m.id].name}.`); return false; }
  if (m.id === 'GOD-002' && m.up && m.saved !== G.n) {
    const g = [...refs(G, 1 - s, 'grave'), ...refs(G, s, 'grave')], t = g.length >= 6 && await pick(G, s, g, { n: 6, opt: true, want: 'min', text: 'Thân Nước: loại 6 lá trong các mộ để cứu Thalassor?' });
    if (t) { m.saved = G.n; for (const q of [0, 1]) G.p[q].ban.push(...pullAll(G, t.filter(x => x.s === q))); say(G, 'Thân Nước cứu Thalassor, 6 lá trong mộ bị loại.'); return false; }
  }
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

// Mục tiêu hợp lệ. kind: 'spell' | 'trap' | false (hiệu ứng quái thú). Thần miễn chọn; Ziggurat che Chiến binh khỏi Phép/Bẫy; Seraphine che Valdemar khỏi Bẫy
const canAim = (G, s, m, kind) => !C[m.id].god && !(kind === 'trap' && m.up && isVal(m.id) && has(G, s, id => id === 'DK6-002')) && !(kind && m.up && C[m.id].race === WAR && has(G, s, (id, x) => id === 'DK3-007' && x.uid !== m.uid));
const foes = (G, p, st, f = () => true) => refs(G, 1 - p, 'mon', (id, m) => canAim(G, 1 - p, m, st) && f(id, m));
const foeST = (G, p) => [...refs(G, 1 - p, 'st'), ...refs(G, 1 - p, 'field')];
async function killOne(G, p, opts) { const r = await one(G, p, opts, { text: 'Chọn quái thú để phá huỷ' }); if (r) await destroy(G, at(G, r).uid); }
async function killST(G, p) { const r = await one(G, p, foeST(G, p), { text: 'Chọn Phép/Bẫy để phá huỷ' }); if (r) await breakST(G, r); }
async function seize(G, p, opts) {
  if (free(G.p[p].mon) < 0) return;
  const r = await one(G, p, opts, { text: 'Chọn quái thú để giành quyền điều khiển' }); if (!r) return;
  const m = at(G, r); G.p[r.s].mon[r.i] = null; G.p[p].mon[free(G.p[p].mon)] = m;
  Object.assign(m, { up: true, pos: 'atk', attacked: false, hits: 0, moved: false, home: m.home ?? r.s }); say(G, `${nm(G, p)} điều khiển ${C[m.id].name} đến hết lượt.`);
}
const onceKey = (G, p, k) => G.p[p].once[k] !== G.n;
const useOnce = (G, p, k) => { G.p[p].once[k] = G.n; };

// --- dung hợp và nghi thức
const RECIPE = {
  'DK1-EX1': [id => id === 'DK1-001', id => C[id].race === WAR], 'DK2-EX2': [id => id === 'DK2-001', id => C[id].race === DRA && C[id].lv >= 5],
  'DK2-EX3': Array(3).fill(id => id === 'DK2-001'), 'DK3-EX1': [isGil, id => id === 'DK3-002'], 'DK5-EX1': [id => id === 'DK5-001', id => id === 'DK5-002'],
  'DK6-EX1': [id => id === 'DK1-001', id => id === 'DK6-002'],
};
const stock = (G, p, f) => [...refs(G, p, 'hand', id => C[id].k === 'mon' && !C[id].god && f(id)), ...refs(G, p, 'mon', id => !C[id].god && id !== SOUL && f(id))];
const same = (a, b) => a.z === b.z && a.i === b.i;
// Các lá chọn được cho nguyên liệu kế tiếp mà vẫn đủ bộ (tối đa 1 lá lấy từ bộ bài)
const parts = (G, p, need, pool, got) => pool.filter(r => need[0](r.id) && !got.some(g => same(g, r) || (g.z === 'deck' && r.z === 'deck')) && fits(G, p, need.slice(1), pool, [...got, r]));
const fits = (G, p, need, pool, got) => need.length ? parts(G, p, need, uniq(pool.filter(r => !got.some(g => same(g, r)))), got).length > 0 : free(G.p[p].mon) >= 0 || got.some(r => r.z === 'mon');
const fusable = (G, p, pool = stock(G, p, () => true), ok = () => true) => uniq(refs(G, p, 'extra', id => !!RECIPE[id] && ok(id) && fits(G, p, RECIPE[id], pool, [])));
const mirror = (G, p) => [...refs(G, p, 'grave', id => C[id].k === 'mon' && !C[id].god), ...stock(G, p, () => true), ...refs(G, p, 'deck', id => id === 'DK2-001').slice(0, 1)];
async function spend(G, p, rs) {
  for (const id of pullAll(G, rs.filter(r => r.z === 'hand'))) toGrave(G, p, id);
  for (const r of rs) if (r.z === 'mon') await leave(G, p, r.i, 'cost');
}
async function fusion(G, p, pool = stock(G, p, () => true), ok, use = got => spend(G, p, got)) {
  const t = await one(G, p, fusable(G, p, pool, ok), { text: 'Chọn quái thú Dung hợp' }); if (!t) return;
  const need = RECIPE[t.id], got = [];
  for (let k = 0; k < need.length; k++) got.push(await one(G, p, parts(G, p, need.slice(k), pool, got), { text: `Chọn nguyên liệu ${k + 1}/${need.length}`, want: 'min' }));
  await use(got); await special(G, p, refs(G, p, 'extra', id => id === t.id)[0]);
}
async function banish(G, p, got) {
  for (const z of ['hand', 'grave', 'deck']) G.p[p].ban.push(...pullAll(G, got.filter(r => r.z === z)));
  for (const r of got) if (r.z === 'mon') { const m = at(G, r); G.p[p].mon[r.i] = null; await unequip(G, m.uid); G.p[m.owner].ban.push(m.id); }
  say(G, 'Nguyên liệu bị loại khỏi trận.');
}
const ritualOK = (G, p) => s => s.reduce((n, r) => n + C[r.id].lv, 0) >= 8 && (free(G.p[p].mon) >= 0 || s.some(r => r.z === 'mon'));
const RITE = id => ({
  can: (G, p) => refs(G, p, 'extra', x => x === id).length > 0 && ritualOK(G, p)(stock(G, p, () => true)),
  ai: (G, p) => stock(G, p, () => true).filter(r => C[r.id].atk < 2400).reduce((n, r) => n + C[r.id].lv, 0) >= 8,
  run: async (G, p) => { const m = await pick(G, p, stock(G, p, () => true), { text: 'Hiến tế tổng cấp từ 8 trở lên', want: 'min', done: ritualOK(G, p) }); if (!m) return; await spend(G, p, m); await special(G, p, refs(G, p, 'extra', x => x === id)[0]); },
});

// --- hiệu ứng quái thú
const CROWN = { startIf: (G, p, u) => (find(G, u).m.crown || 0) < 4, start: async (G, p, u) => { const { m } = find(G, u); m.crown = (m.crown || 0) + 1; m.mod += 300; } };
const room = (G, p) => free(G.p[p].mon) >= 0;
const small = (r, not) => id => C[id].race === r && C[id].lv <= 4 && id !== not && !C[id].extra;
const lethal = (G, p, u) => { const a = atk(G, p, find(G, u).m), need = Math.ceil((G.p[1 - p].lp - a) / 100) * 100; return canBattle(G) && !count(G.p[1 - p].mon) && need > 0 && need <= G.p[p].lp - 100 ? need : 0; };
const MON = {
  'GOD-001': { main: [
    { key: 'god', label: 'Hiến tế 1 quái, tăng vĩnh viễn ATK', can: (G, p, u) => refs(G, p, 'mon', (id, m) => m.uid !== u).length > 0, ai: () => false,
      run: async (G, p, u) => { const r = await one(G, p, refs(G, p, 'mon', (id, m) => m.uid !== u), { text: 'Chọn quái thú để hiến tế' }), n = at(G, r).base?.[0] ?? C[r.id].atk ?? 0; await leave(G, p, r.i, 'cost'); const f = find(G, u); if (f) f.m.mod += n; } },
    { key: 'god', label: 'Trả LP, tăng ATK hết lượt', can: (G, p) => G.p[p].lp >= 200, ai: (G, p, u) => lethal(G, p, u) > 0,
      run: async (G, p, u) => { const n = human(p) ? await H.amount(Math.floor((G.p[p].lp - 100) / 100) * 100) : lethal(G, p, u); if (n) { pay(G, p, n); find(G, u).m.tmp += n; } } },
    { key: 'god', label: 'Trả 1000 LP, phá 1 quái đối thủ', can: (G, p) => G.p[p].lp > 1000 && count(G.p[1 - p].mon) > 0, ai: (G, p) => G.p[p].lp > 1800,
      run: async (G, p) => { pay(G, p, 1000); await killOne(G, p, refs(G, 1 - p, 'mon')); } }] },
  'GOD-002': {
    summon: async G => { for (const s of G.p) s.grave.push(...s.deck.splice(-3)); say(G, 'Mỗi bên gửi 3 lá trên cùng xuống mộ.'); },
    main: [{ label: 'Đại Hồng Thuỷ', can: (G, p, u) => !find(G, u).m.spent && G.p[0].grave.length + G.p[1].grave.length >= 10, ai: (G, p) => count(G.p[1 - p].mon) > count(G.p[p].mon) - 1,
      run: async (G, p, u) => {
        Object.assign(find(G, u).m, { spent: true, noatk: G.n });
        for (const s of [0, 1]) for (let i = 0; i < 5; i++) { const m = G.p[s].mon[i]; if (m && m.uid !== u) { G.p[s].mon[i] = null; await unequip(G, m.uid); if (!C[m.id].token) G.p[m.owner][C[m.id].extra ? 'extra' : 'deck'].push(m.id); } }
        for (const s of G.p) { for (const id of s.grave.splice(0)) s[C[id].extra ? 'extra' : 'deck'].push(id); shuffle(s.deck); }
        say(G, 'Đại Hồng Thuỷ cuốn mọi quái thú khác và hai mộ về bộ bài.');
      } }] },
  'GOD-003': {
    summon: async (G, p, u) => { const f = find(G, u); if (f) f.m.noatk = G.n; await quake(G); },
    main: [{ label: 'Địa Chấn: trả 1000 LP, phá mọi Phép/Bẫy', key: 'quake', can: (G, p) => G.p[p].lp > 1000 && [0, 1].some(s => foeST(G, s).length), ai: (G, p) => G.p[p].lp > 2000 && foeST(G, p).length >= 2 + foeST(G, 1 - p).length, run: async (G, p) => { pay(G, p, 1000); await quake(G); } },
      { key: 'quake', label: 'Diệt Thổ: hiến tế 2 quái khác, quét sân', can: (G, p, u) => !find(G, u).m.spent && refs(G, p, 'mon', (id, m) => m.uid !== u).length >= 2, ai: (G, p) => count(G.p[1 - p].mon) >= 2,
        run: async (G, p, u) => {
          Object.assign(find(G, u).m, { spent: true, noatk: G.n }); const t = await pick(G, p, refs(G, p, 'mon', (id, m) => m.uid !== u), { n: 2, text: 'Chọn 2 quái thú để hiến tế', want: 'min' });
          for (const r of t) await leave(G, p, r.i, 'cost');
          const n = await wipe(G, uids(G, 1 - p)); await wipe(G, uids(G, p, m => m.uid !== u));
          for (const s of [0, 1]) if (G.p[s].field) await breakST(G, { z: 'field', s, i: 0 });
          damage(G, 1 - p, 300 * n);
        } }] },
  'GOD-004': { summon: (G, p) => search(G, p, ['deck'], id => id === 'GOD-S01' || id === 'GOD-S02', 'Thêm Tế Đàn hoặc Kinh Thư') },
  'DK1-002': { summon: (G, p) => search(G, p, ['deck'], small(WIZ, 'DK1-002'), 'Thêm 1 Phù thuỷ lên tay') },
  'DK1-003': { normal: true, summon: (G, p) => callOne(G, p, ['hand', 'deck'], small(WIZ), 'Triệu hồi đặc biệt 1 Phù thuỷ cấp 4 trở xuống') },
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
  'DK2-002': { hidden: true, startIf: (G, p) => from(G, p, ['hand', 'deck'], id => id === 'DK2-001').length > 0, start: async (G, p, u) => {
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
      const me = find(G, u); if (me) me.m.noatk = G.n;
      let n = await wipe(G, uids(G, 1 - p)); await wipe(G, uids(G, p, m => m.uid !== u));
      for (const s of [1 - p, p]) for (const r of [...refs(G, s, 'st'), ...refs(G, s, 'field')]) if (await breakST(G, r) && s !== p) n++;
      damage(G, 1 - p, 200 * n);
    } },
  'DK2-011': { summon: (G, p) => search(G, p, ['deck'], id => (C[id].race === DRA && C[id].lv <= 2) || id === 'DK2-S06', 'Thêm Rồng cấp 2 trở xuống hoặc Nghi Thức Long Kỵ') },
  'DK2-EX1': { pierce: true, slay: async (G, p) => damage(G, 1 - p, 300) }, 'DK2-EX2': { pierce: true }, 'DK2-EX3': { pierce: true, multi: 3, slay: killST }, 'DK2-009': { pierce: true },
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
  'DK5-001': CROWN, 'DK5-EX1': CROWN,
  'DK5-002': { summon: (G, p) => callOne(G, p, ['hand', 'deck'], id => id === 'DK5-001', 'Gọi Vua Arthur') },
  'DK5-003': { hand: { can: (G, p) => has(G, p, isArthur) }, summon: async (G, p) => { if (has(G, p, isArthur)) await killOne(G, p, foes(G, p, false)); } },
  'DK5-005': { summon: async (G, p) => has(G, p, isArthur) ? draw(G, p, 1) : search(G, p, ['deck'], id => id === 'DK5-001', 'Thêm Vua Arthur') },
  'DK5-007': { leave: (G, p) => search(G, p, ['deck', 'grave'], id => id === 'DK5-S01', 'Thêm Excalibur') },
  'DK5-009': { summon: async (G, p) => {
    const k = await one(G, p, from(G, p, ['deck'], id => KNIGHTS.includes(id)), { text: 'Gửi 1 Hiệp sĩ từ bộ bài xuống mộ', want: 'min' }); if (k) { toGrave(G, p, pull(G, k)); shuffle(G.p[p].deck); }
    const r = await one(G, p, foes(G, p, false, (id, m) => m.up), { text: 'Chọn quái thú mất 500 ATK' }); if (r) at(G, r).mod -= 500;
  } },
  'DK5-010': { summon: (G, p) => search(G, p, ['deck'], id => id === 'DK5-S01' || id === 'DK5-002', 'Thêm Excalibur hoặc Merlin') },
  'DK5-011': { destroyed: (G, p) => callOne(G, p, ['deck'], id => KNIGHTS.includes(id) && C[id].lv <= 4, 'Gọi 1 Hiệp sĩ cấp 4 trở xuống') },
  'DK6-002': { hand: { can: (G, p) => has(G, p, isVal) }, summon: (G, p) => has(G, p, isVal) ? search(G, p, ['grave'], id => C[id].k === 'spell', 'Lấy 1 Phép từ mộ') : callOne(G, p, ['hand', 'grave'], id => id === 'DK1-001', 'Gọi Valdemar') },
  'DK6-005': { normal: true, summon: async (G, p) => { for (let r; room(G, p) && G.over === null && (r = from(G, p, ['hand', 'deck'], id => id === 'DK6-005')[0]);) await special(G, p, r); } },
  'DK6-006': { hand: { can: (G, p) => has(G, p, race(WIZ)) }, leave: async (G, p) => heal(G, p, 300) },
  'DK6-EX1': { main: [{ label: 'Phá 1 lá trên sân đối thủ', can: (G, p) => foeST(G, p).length + foes(G, p, false).length > 0,
    run: async (G, p) => { const r = await one(G, p, [...foes(G, p, false), ...foeST(G, p)], { text: 'Chọn 1 lá để phá huỷ' }); if (r) r.z === 'mon' ? await destroy(G, at(G, r).uid) : await breakST(G, r); } }] },
};
const isSariel = id => id === 'DK2-001' || id === 'DK2-EX2';
const TAUNT = ['DK1-010', 'DK3-004', 'DK4-010', 'DK5-006'];
async function quake(G) { for (const s of [0, 1]) for (const r of [...refs(G, s, 'st'), ...refs(G, s, 'field')]) await breakST(G, r); }

// --- phép
const topLv = (G, s) => Math.max(0, ...mons(G, s).map(r => C[r.id].lv));
const DRAW2 = { can: (G, p) => G.p[p].deck.length >= 2, ai: (G, p) => G.p[p].deck.length > 6, run: async (G, p) => { draw(G, p, 2); await discard(G, p); } };
// on: các lúc phép nhanh dùng được để đáp trả; aiOn: máy có nên dùng không
const windOn = (G, p) => G.turn !== p && foeST(G, p).length > 0;
const WIND = { can: (G, p) => foeST(G, p).length > 0, run: killST, on: { summon: windOn, attack: windOn }, aiOn: () => false };
const aimedAt = r => (G, p, x) => { const t = x.target && find(G, x.target); return !!t && C[t.m.id].race === r; };
// Cộng thêm chừng đó thì bên thủ có lật được trận đánh không
const saves = (dA, dD) => (G, p, x) => { const a = find(G, x.uid), t = find(G, x.target), i = t.m.pos === 'atk' ? 0 : 1, v = atk(G, a.s, a.m), y = stat(G, t.s, { ...t.m, up: true }, a.m)[i]; return v >= y + i && y + (i ? dD : dA) > v; };
const pushes = (r, n) => (G, p) => canBattle(G) && mons(G, p, race(r)).some(q => at(G, q).pos === 'atk' && mons(G, 1 - p).some(f => { const [x, y] = clash(G, p, q.i, f.i); return x <= y && x + n > y; }));
const trivial = ['DK1-004', 'DK6-006', 'DK4-005'];
const revivable = id => C[id].k === 'mon' && !C[id].god && id !== 'DK2-010';
const tombs = (G, p) => [0, 1].flatMap(k => uniq(refs(G, k ? 1 - p : p, 'grave', revivable)));
const FUSE = { can: (G, p) => fusable(G, p).length > 0, run: (G, p) => fusion(G, p) };
const REVIVE = f => ({ can: (G, p) => room(G, p) && G.p[p].grave.some(id => revivable(id) && f(id)), ai: (G, p) => G.p[p].grave.some(id => f(id) && C[id].atk >= 1500), run: (G, p) => callOne(G, p, ['grave'], id => revivable(id) && f(id), 'Chọn quái thú trong mộ') });
const GUARD = f => { const e = REVIVE(f); return { ...e, on: { attack: e.can }, aiOn: (G, p, x) => !x.target }; };
const NUKE = need => ({ can: (G, p) => has(G, p, need) && foes(G, p, 'spell').length > 0, run: (G, p) => killOne(G, p, foes(G, p, 'spell')) });
const SWAP = (r, id) => ({ can: (G, p) => has(G, p, race(r)) && from(G, p, ['hand', 'deck'], x => x === id).length > 0, ai: (G, p) => has(G, p, x => race(r)(x) && C[x].atk < 2000),
  run: async (G, p) => { const t = await one(G, p, mons(G, p, race(r)), { text: 'Chọn quái thú để hiến tế', want: 'min' }); await leave(G, p, t.i, 'cost'); await callOne(G, p, ['hand', 'deck'], x => x === id, 'Triệu hồi đặc biệt'); } });
const EQUIP = f => ({ equip: (G, p) => mons(G, p, f), can: (G, p) => has(G, p, f) });
const SPELL = {
  'GOD-S01': { can: (G, p) => G.p[p].mon.filter(m => !m).length >= 3, ai: (G, p) => !G.p[p].summoned && [...G.p[p].hand, ...G.p[p].deck].some(isGod),
    run: async (G, p) => { if (!G.p[p].hand.some(isGod)) await search(G, p, ['deck'], isGod, 'Thêm 1 Thần lên tay'); for (let k = 0; k < 3; k++) put(G, p, SOUL, { pos: 'def', moved: true }); say(G, '3 Linh Tế hiện ra.'); await H.tick(); } },
  'GOD-S02': { can: (G, p) => G.p[p].deck.some(id => isGod(id) || (id === 'GOD-S01' && G.p[p].hand.some(isGod))), run: (G, p) => { const h = G.p[p].hand.some(isGod); return search(G, p, ['deck'], h && !human(p) && G.p[p].deck.includes('GOD-S01') ? id => id === 'GOD-S01' : id => isGod(id) || (h && id === 'GOD-S01'), h ? 'Thêm 1 Thần hoặc Tế Đàn' : 'Thêm 1 Thần'); } },
  'GOD-S03': {}, 'DK4-S11': {}, 'DK6-S10': {},
  'DK1-S11': { can: (G, p) => room(G, p) && tombs(G, p).length > 0, ai: (G, p) => tombs(G, p).some(r => C[r.id].atk >= 1500), run: async (G, p) => special(G, p, await one(G, p, tombs(G, p), { text: 'Chọn quái thú trong mộ của hai bên' })) },
  'DK1-S12': { can: () => false, on: { fx: (G, p) => has(G, p, race(WIZ)) }, aiOn: (G, p, x) => !trivial.includes(x.id), run: async () => 'neg' },
  'DK5-S10': { can: () => false, on: { fx: () => true }, aiOn: (G, p, x) => !trivial.includes(x.id), run: async (G, p) => { damage(G, 1 - p, 500); if (has(G, p, id => id === 'DK5-002')) draw(G, p, 1); return 'neg'; } },
  'DK2-S12': { can: (G, p) => has(G, p, race(DRA)), ai: pushes(DRA, 700), on: { attack: aimedAt(DRA) }, aiOn: saves(700, 0), run: async (G, p) => { for (const m of G.p[p].mon) if (m && C[m.id].race === DRA) m.tmp += 700; } },
  'DK2-S13': { can: (G, p) => fusable(G, p, mirror(G, p), id => C[id].race === DRA).length > 0, run: (G, p) => fusion(G, p, mirror(G, p), id => C[id].race === DRA, got => banish(G, p, got)) },
  'DK3-S10': { can: (G, p) => has(G, p, race(WAR)), ai: pushes(WAR, 800), on: { attack: aimedAt(WAR) }, aiOn: saves(800, 800),
    run: async (G, p, x) => {
      const t = x?.target && find(G, x.target), o = refs(G, p, 'mon', (id, m) => race(WAR)(id) && (m.up || m === t?.m));
      const r = t && !human(p) ? o.find(q => q.i === t.i) : await one(G, p, o, { text: 'Chọn Chiến binh nhận 800 ATK/DEF' }); if (r) { const m = at(G, r); m.tmp += 800; m.tmpd = (m.tmpd || 0) + 800; }
    } },
  'DK4-S10': { can: (G, p) => foes(G, p, 'spell').length > 0, ai: (G, p) => foes(G, p, 'spell', (id, m) => m.up && atk(G, 1 - p, m) >= 2200).length > 0, on: { attack: (G, p) => foes(G, p, 'spell').length > 0 }, aiOn: (G, p, x) => { const f = find(G, x.uid); return canAim(G, f.s, f.m, 'spell') && atk(G, f.s, f.m) >= 1800; },
    run: async (G, p, x) => { const o = foes(G, p, 'spell'), r = x && !human(p) ? o.find(q => at(G, q).uid === x.uid) : await one(G, p, o, { text: 'Chọn quái thú để trả về tay' }); if (r) await bounce(G, r); } },
  'DK6-S11': (e => ({ ...e, on: { attack: (G, p, x) => !x.target && e.can(G, p) } }))(GUARD(race(WIZ))),
  'DK1-S01': SWAP(WIZ, 'DK1-001'), 'DK3-S05': SWAP(WAR, 'DK3-001'),
  'DK1-S02': DRAW2, 'DK5-S08': DRAW2,
  'DK1-S03': { can: (G, p) => has(G, p, isVal) && count(G.p[1 - p].mon) > 0, run: (G, p) => wipe(G, uids(G, 1 - p)) },
  'DK1-S04': NUKE(race(WIZ)), 'DK3-S06': NUKE(race(WAR)),
  'DK1-S05': { can: (G, p) => onceKey(G, p, 'S05') && G.p[p].grave.some(id => C[id].k === 'spell' && id !== 'DK1-S05'), run: (G, p) => { useOnce(G, p, 'S05'); return search(G, p, ['grave'], id => C[id].k === 'spell' && id !== 'DK1-S05', 'Chọn Phép trong mộ'); } },
  'DK1-S06': EQUIP(race(WIZ)), 'DK3-S03': EQUIP(race(WAR)), 'DK5-S01': EQUIP(() => true),
  'DK1-S07': WIND,
  'DK1-S08': {}, 'DK2-S05': {}, 'DK3-S02': {}, 'DK4-S05': {}, 'DK5-S03': {},
  'DK1-S09': REVIVE(() => true), 'DK2-S07': REVIVE(race(DRA)), 'DK3-S04': REVIVE(race(WAR)), 'DK4-S07': REVIVE(race(JES)), 'DK5-S04': GUARD(id => isArthur(id) || KNIGHTS.includes(id)),
  'DK1-S10': FUSE,
  'DK2-S01': { can: (G, p) => room(G, p) && G.p[p].hand.includes('DK2-001'), run: (G, p) => callOne(G, p, ['hand'], id => id === 'DK2-001', 'Gọi Sariel') },
  'DK2-S02': { can: (G, p) => G.p[p].hand.some(race(DRA)) && G.p[p].deck.length >= 2, ai: (G, p) => G.p[p].deck.length > 6, run: async (G, p) => { if (await discard(G, p, race(DRA), 'Chọn 1 Rồng để bỏ')) draw(G, p, 2); } },
  'DK2-S03': { can: (G, p) => has(G, p, id => id === 'DK2-001') && count(G.p[1 - p].mon) > 0, ai: (G, p) => count(G.p[1 - p].mon) > 1 || !!foes(G, p, false, (id, m) => m.up && atk(G, 1 - p, m) >= 2800).length,
    run: async (G, p) => { for (const r of mons(G, p, id => id === 'DK2-001')) at(G, r).noatk = G.n; await wipe(G, uids(G, 1 - p)); } },
  'DK2-S04': { can: (G, p) => foeST(G, p).length > 0, ai: (G, p) => foeST(G, p).length > 1, run: async (G, p) => { for (const r of foeST(G, p)) await breakST(G, r); } },
  'DK2-S06': RITE('DK2-EX1'), 'DK4-S06': RITE('DK4-EX1'),
  'DK2-S08': { can: (G, p) => stock(G, p, id => EGGS.includes(id)).some(r => r.z === 'mon' || room(G, p)) && from(G, p, ['hand', 'deck'], id => id === 'DK2-001').length > 0,
    run: async (G, p) => { const r = await one(G, p, stock(G, p, id => EGGS.includes(id)).filter(x => x.z === 'mon' || room(G, p)), { text: 'Chọn Trứng Rồng', want: 'min' }); await spend(G, p, [r]); await callOne(G, p, ['hand', 'deck'], id => id === 'DK2-001', 'Gọi Sariel'); } },
  'DK3-S01': { can: (G, p) => G.p[p].deck.some(small(WAR)), run: (G, p) => search(G, p, ['deck'], small(WAR), 'Thêm 1 Chiến binh cấp 4 trở xuống') },
  'DK4-S01': { can: (G, p) => room(G, p) && foes(G, p, 'spell').length > 0, run: (G, p) => seize(G, p, foes(G, p, 'spell')) },
  'DK4-S02': { can: () => true, run: async (G, p) => damage(G, 1 - p, 500) },
  'DK4-S03': { can: (G, p) => G.p[p].deck.length >= 2, ai: (G, p) => G.p[p].deck.length > 6, run: async (G, p) => { draw(G, p, 2); draw(G, 1 - p, 1); } },
  'DK4-S04': { can: (G, p) => G.p[1 - p].hand.length > 0, run: async (G, p) => steal(G, p) },
  'DK5-S02': { can: (G, p) => room(G, p) && (count(G.p[1 - p].mon) > count(G.p[p].mon) || topLv(G, 1 - p) > topLv(G, p)) && from(G, p, ['hand', 'deck'], id => id === 'DK5-001').length > 0,
    run: async (G, p) => { const big = topLv(G, 1 - p) >= 8 && topLv(G, 1 - p) > topLv(G, p); await callOne(G, p, ['hand', 'deck'], id => id === 'DK5-001', 'Gọi Vua Arthur'); if (big) await search(G, p, ['deck'], id => id === 'DK5-S01', 'Thêm Excalibur'); } },
  'DK5-S07': { can: (G, p) => G.p[p].deck.length > 0, run: async (G, p) => { heal(G, p, 800); draw(G, p, 1); } },
};

// --- bẫy. on: attack | summon | act | dead; again: bẫy liên tục đang mở dùng lại được. run trả về true hoặc 'neg' nếu chặn được hành động gốc
const aimed = (G, p, x) => { const f = find(G, x.uid); return !!f && canAim(G, f.s, f.m, 'trap'); };
const big = (G, p, x) => { const f = find(G, x.uid); return !!f && f.m.up && atk(G, f.s, f.m) >= 1500; };
const END = { on: 'attack', run: async G => { G.phase = 'main2'; return true; } };
const SLAY = { on: 'attack', can: aimed, run: async (G, p, x) => { await destroy(G, x.uid); return true; } };
const PARRY = { on: 'attack', run: async (G, p, x) => { if (aimed(G, p, x)) await destroy(G, x.uid); return true; } };
const SWEEP = (can = () => true) => ({ on: 'attack', can, run: async (G, p) => { await wipe(G, uids(G, 1 - p, m => m.up && m.pos === 'atk')); return false; } });
const COUNTER = r => ({ on: 'act', can: (G, p) => has(G, p, race(r)), run: async () => 'neg' });
// Valdemar gọi được, trừ chính lá vừa bị phá huỷ
const will = (G, p, x) => from(G, p, ['hand', 'deck', ...(G.p[p].grave.filter(id => id === 'DK1-001').length > (x.id === 'DK1-001' ? 1 : 0) ? ['grave'] : [])], id => id === 'DK1-001');
const TRAP = {
  'DK1-T01': PARRY, 'DK1-T02': END, 'DK2-T04': END, 'DK3-T02': END, 'DK4-T03': END, 'DK5-T03': END,
  'DK1-T03': COUNTER(WIZ), 'DK3-T01': COUNTER(WAR),
  'DK1-T04': { on: 'summon', can: (G, p, x) => big(G, p, x) && aimed(G, p, x), run: async (G, p, x) => { const { m } = find(G, x.uid); m.mod -= 1000; m.noatk = G.n; } },
  'DK1-T05': SWEEP((G, p) => has(G, p, id => race(WIZ)(id) && C[id].lv >= 6)), 'DK2-T02': SWEEP(), 'DK3-T05': SWEEP(),
  'DK2-T01': { on: 'attack', can: aimed, run: async (G, p, x) => { const { m } = find(G, x.uid), n = Math.floor((m.base?.[0] ?? C[m.id].atk) / 2); await destroy(G, x.uid); damage(G, 1 - p, n); return true; } },
  'DK2-T03': { on: 'summon', can: (G, p, x) => big(G, p, x) && !C[find(G, x.uid).m.id].god, run: async (G, p, x) => { const f = find(G, x.uid); if (f) await leave(G, f.s, f.i, 'neg'); return 'neg'; } },
  'DK2-T05': { on: 'dead', can: (G, p, x) => race(DRA)(x.id) && room(G, p) && G.p[p].deck.some(small(DRA)), run: (G, p) => callOne(G, p, ['deck'], small(DRA), 'Gọi 1 Rồng cấp 4 trở xuống') },
  'DK3-T03': SLAY, 'DK4-T02': SLAY,
  'DK3-T04': { on: 'dead', can: (G, p, x) => race(WAR)(x.id) && room(G, p) && from(G, p, ['deck', 'grave'], id => race(WAR)(id) && C[id].lv <= C[x.id].lv && !C[id].extra).length > 0, run: (G, p, x) => callOne(G, p, ['deck', 'grave'], id => race(WAR)(id) && C[id].lv <= C[x.id].lv && !C[id].extra, 'Gọi 1 Chiến binh') },
  'DK4-T01': { on: 'attack', run: async (G, p, x) => { const f = find(G, x.uid); damage(G, 1 - p, Math.floor(atk(G, f.s, f.m) / 2)); return true; } },
  'DK4-T04': { on: 'act', can: (G, p, x) => C[x.id].k === 'spell', run: async () => 'steal' },
  'DK4-T05': { on: 'summon', can: big, run: async (G, p, x) => damage(G, 1 - p, C[find(G, x.uid).m.id].lv * 100) },
  'DK5-T01': { on: 'attack', run: async (G, p) => {
    const r = await one(G, p, foes(G, p, 'trap', (id, m) => m.up && m.pos === 'atk'), { text: 'Phá huỷ 1 quái thú thế công?', opt: true }); if (r) await destroy(G, at(G, r).uid);
    const a = await one(G, p, mons(G, p, isArthur), { text: 'Chọn Arthur nhận 300 ATK' }); if (a) at(G, a).mod += 300; return true;
  } },
  'DK5-T02': { on: 'act', can: (G, p) => has(G, p, id => isArthur(id) || id === 'DK5-002') || G.p[p].hand.length > 0, run: async (G, p) => { if (!has(G, p, id => isArthur(id) || id === 'DK5-002')) await discard(G, p); return 'neg'; } },
  'DK5-T04': { on: 'summon', can: big, run: async (G, p, x) => {
    const f = find(G, x.uid), ups = mons(G, 1 - p); if (!f) return;
    const k = !aimed(G, p, x) ? 1 : await choose(G, p, 'Phục Kích Đồi Camlann: chọn 1 hiệu ứng', [`Phá huỷ ${C[f.m.id].name}`, 'Mọi quái thú ngửa của đối thủ mất vĩnh viễn 1000 ATK'], ups.length >= 3 ? 1 : 0);
    if (k) for (const r of ups) at(G, r).mod -= 1000; else await destroy(G, x.uid);
  } },
  'DK3-T06': { on: 'summon', aiOn: (G, p) => has(G, p, race(WAR)), run: async () => false },
  'DK6-T05': { on: 'attack', again: 'attack', can: aimedAt(WIZ), run: async () => true },
  'DK6-T04': { on: 'dead', can: (G, p, x) => C[x.id].lv >= 7 && room(G, p) && will(G, p, x).length > 0, run: async (G, p, x) => { await special(G, p, await one(G, p, will(G, p, x), { text: 'Gọi Valdemar' })); await search(G, p, ['deck'], id => id === 'DK6-002', 'Thêm Seraphine'); } },
  'DK5-T05': { on: 'dead', can: (G, p, x) => (isArthur(x.id) || KNIGHTS.includes(x.id)) && room(G, p) && from(G, p, ['hand', 'deck', 'grave'], id => id === 'DK5-001').length > 0, run: (G, p) => callOne(G, p, ['hand', 'deck', 'grave'], id => id === 'DK5-001', 'Gọi Vua Arthur') },
};

// Báo một Phép/Bẫy vừa kích hoạt; trả về 'neg' hoặc 'steal' nếu bị chặn
async function activate(G, p, id) {
  say(G, `${nm(G, p)} kích hoạt ${C[id].name}.`); await H.show(id, p);
  const r = await respond(G, 1 - p, 'act', { id, counter: C[id].subIcon === 'trap_counter' }); if (r) say(G, `${C[id].name} bị vô hiệu.`); return r;
}
const EVENT = { summon: 'Đối thủ vừa triệu hồi', attack: 'Đối thủ đang tấn công', act: 'Đối thủ kích hoạt', fx: 'Đối thủ dùng hiệu ứng quái thú', dead: 'Quái thú của bạn vừa bị phá huỷ' };
async function respond(G, p, ev, x) {
  if (G.over !== null) return false;
  const me = G.p[p], rule = id => C[id].k === 'trap' ? TRAP[id] : SPELL[id], quick = id => C[id].subIcon === 'spell_quick' && !x.counter && !!SPELL[id].on?.[ev]?.(G, p, x);
  let opts = refs(G, p, 'st', (id, c) => {
    if (C[id].k !== 'trap') return !c.up && c.turn < G.n && quick(id);
    if (x.noTrap || (x.counter && C[id].subIcon !== 'trap_counter')) return false;
    return (c.up ? TRAP[id].again === ev && c.last !== G.n : c.turn < G.n && TRAP[id].on === ev) && (TRAP[id].can?.(G, p, x) ?? true);
  });
  if (G.turn === p) opts.push(...uniq(refs(G, p, 'hand', quick)));
  if (!human(p)) opts = opts.filter(r => rule(r.id).aiOn?.(G, p, x) ?? true);
  if (ev === 'act' && !x.counter && me.hand.length > (human(p) ? 0 : 1)) opts.push(...mons(G, p, (id, m) => id === 'DK5-002' && m.used?.neg !== G.n));
  if (ev === 'attack') opts.push(...from(G, p, ['grave'], id => id === 'DK5-006' || (id === 'DK5-T03' && !count(me.mon) && !x.noTrap)));
  const about = x.id || find(G, x.uid)?.m.id;
  const r = await one(G, p, opts, { opt: true, text: `${EVENT[ev]}: ${C[about].name}. Bạn có đáp trả không?` });
  if (!r) return false;
  if (r.z === 'mon') { (at(G, r).used ??= {}).neg = G.n; return await effect(G, p, r.id, async () => { await discard(G, p); say(G, 'Merlin chặn đứng ma pháp.'); }) && 'neg'; }
  if (r.z === 'grave') {
    const out = async () => { me.ban.push(pull(G, r)); say(G, `${nm(G, p)} loại ${C[r.id].name} khỏi mộ để chặn đòn.`); };
    if (r.id === 'DK5-T03') { await out(); G.phase = 'main2'; return true; }
    return effect(G, p, r.id, out);
  }
  const card = r.z === 'st' ? me.st[r.i] : null, stay = C[r.id].subIcon === 'trap_continuous';
  if (!stay) card ? me.st[r.i] = null : pull(G, r);
  if (!card?.up) {
    if (stay) card.up = true;
    const no = await activate(G, p, r.id);
    if (stay && me.st[r.i] !== card) return false;
    if (no) { if (stay) me.st[r.i] = null; no === 'steal' ? G.p[1 - p].hand.push(r.id) : toGrave(G, p, r.id); return false; }
  }
  if (stay) card.last = ev === 'attack' ? G.n : 0;
  const out = await rule(r.id).run(G, p, x);
  if (!stay) toGrave(G, p, r.id);
  return C[r.id].k === 'trap' || ev === 'fx' ? out || false : false;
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
  for (const m of G.p[p].mon) if (m) { m.moved = m.attacked = false; m.hits = 0; }
  say(G, `Lượt ${G.n}: ${nm(G, p)} rút bài.`); draw(G, p, 1); await H.tick();
  if (G.p[p].field?.id === 'DK4-S05') damage(G, 1 - p, 100);
  if (G.p[p].field?.id === 'DK5-S03' && new Set(mons(G, p, id => KNIGHTS.includes(id)).map(r => r.id)).size >= 2) draw(G, p, 1);
  if (G.p[p].field?.id === 'GOD-S03' && !G.p[p].hand.some(isGod)) await search(G, p, ['deck', 'grave'], isGod, 'Thánh Điện: thêm 1 Thần lên tay');
  for (const x of G.p[p].st) if (x?.id === 'DK4-S11' && x.up) damage(G, 1 - p, Math.min(600, 200 * mons(G, p, race(JES)).length));
  for (const u of uids(G, p, m => m.up || MON[m.id]?.hidden)) {
    const id = find(G, u)?.m.id, e = MON[id];
    if (e?.start && G.over === null && e.startIf(G, p, u)) await effect(G, p, id, () => e.start(G, p, u));
  }
}
async function endTurn(G) {
  for (const s of [0, 1]) for (let i = 0; i < 5; i++) if (G.p[s].mon[i]?.id === SOUL) await leave(G, s, i, 'cost');
  const p = G.turn, over = G.p[p].hand.length - 6;
  if (over > 0) for (const id of pullAll(G, await pick(G, p, refs(G, p, 'hand'), { n: over, text: `Tay quá 6 lá, chọn ${over} lá để bỏ`, want: 'min' }))) toGrave(G, p, id);
  for (const s of [0, 1]) for (let i = 0; i < 5; i++) {
    const m = G.p[s].mon[i]; if (!m) continue; m.tmp = m.tmpd = 0;
    if (m.home === undefined) continue;
    const h = m.home; delete m.home; if (h === s) continue;
    const j = free(G.p[h].mon); if (j < 0) { await leave(G, s, i, 'cost'); continue; }
    G.p[s].mon[i] = null; G.p[h].mon[j] = m; say(G, `${C[m.id].name} trở về với ${nm(G, h)}.`);
  }
  if (G.over === null) await startTurn(G);
}
const mainPhase = G => G.over === null && G.phase !== 'battle';
const need = (G, p, id) => { const c = C[id]; return c.god ? 3 - (G.p[p].field?.id === 'GOD-S03') : c.lv >= 7 ? 2 : c.lv >= 5 ? 1 : 0; };
const tribs = (G, p, id) => refs(G, p, 'mon', t => C[id].god || t !== SOUL);
const worth = (t, id) => (t === 'GOD-004' && C[id].god) || (t === 'DK1-004' && C[id].race === WIZ) || (t === 'DK2-003' && C[id].race === DRA) || (t === 'DK5-012' && (id === 'DK5-001' || id === 'DK5-002')) ? 2 : 1;
const paid = (G, p, s, id) => s.reduce((n, r) => n + worth(r.id, id), 0) >= need(G, p, id);
function canSummon(G, p, id) {
  const me = G.p[p], c = C[id];
  return mainPhase(G) && c.k === 'mon' && !MON[id]?.noNormal && !me.summoned && (need(G, p, id) ? paid(G, p, tribs(G, p, id), id) : free(me.mon) >= 0);
}
async function summon(G, p, h, set = false) {
  const me = G.p[p], id = me.hand[h], c = C[id];
  if (!canSummon(G, p, id) || (set && c.god)) return false;
  let base;
  if (need(G, p, id)) {
    const t = await pick(G, p, tribs(G, p, id), { text: `Chọn vật tế cho ${c.name}`, opt: true, want: 'min', done: s => paid(G, p, s, id) }); if (!t) return false;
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
const stays = id => !!SPELL[id].equip || C[id].subIcon === 'spell_continuous';
const canCast = (G, p, id, z) => C[id].k === 'spell' && (mainPhase(G) || (G.over === null && G.turn === p && C[id].subIcon === 'spell_quick')) && (SPELL[id].can?.(G, p) ?? true) && (!stays(id) || z === 'st' || free(G.p[p].st) >= 0);
async function cast(G, p, z, i) {
  const me = G.p[p], id = z === 'hand' ? me.hand[i] : me.st[i].id, s = SPELL[id];
  if (!canCast(G, p, id, z)) return false;
  z === 'hand' ? me.hand.splice(i, 1) : me.st[i] = null;
  const no = await activate(G, p, id);
  if (no) { no === 'steal' ? G.p[1 - p].hand.push(id) : toGrave(G, p, id); return true; }
  if (s.equip) {
    const t = await one(G, p, s.equip(G, p), { text: `Trang bị ${C[id].name} cho` }), j = free(me.st);
    if (t && j >= 0) me.st[j] = { id, turn: G.n, up: true, eq: at(G, t).uid }; else toGrave(G, p, id);
  } else if (stays(id)) { const j = free(me.st); if (j >= 0) me.st[j] = { id, turn: G.n, up: true }; else toGrave(G, p, id); }
  else if (C[id].frame === 'field') { if (me.field) toGrave(G, p, me.field.id); me.field = { id, up: true }; }
  else { await s.run(G, p); toGrave(G, p, id); }
  return true;
}
const flip = (G, p, id) => effect(G, p, id, MON[id]?.flip && (() => MON[id].flip(G, p)));
async function turnPos(G, p, i) {
  const m = G.p[p].mon[i]; if (!mainPhase(G) || !m || m.moved || m.attacked) return false;
  m.moved = true;
  if (m.up) m.pos = m.pos === 'atk' ? 'def' : 'atk';
  else { m.up = true; m.pos = 'atk'; say(G, `${nm(G, p)} lật ${C[m.id].name}.`); await H.tick(); await flip(G, p, m.id); }
  return true;
}
// Mọi hành động hợp lệ trong Main Phase, dùng chung cho nút bấm và máy
function acts(G, p) {
  if (G.over !== null || G.turn !== p) return [];
  const main = mainPhase(G), me = G.p[p], out = [], add = (z, i, kind, label, run, ai = () => true) => out.push({ z, i, kind, label, run, ai });
  me.hand.forEach((id, h) => {
    const c = C[id], e = MON[id]?.hand;
    if (c.k === 'mon') {
      if (main && e && e.can(G, p) && room(G, p)) add('hand', h, 'fx', e.label || 'Triệu hồi đặc biệt', () => e.run ? e.run(G, p, h) : special(G, p, { z: 'hand', s: p, i: h }), () => e.ai?.(G, p) ?? true);
      if (canSummon(G, p, id)) { add('hand', h, 'summon', need(G, p, id) ? `Triệu hồi (cần ${need(G, p, id)} vật tế)` : 'Triệu hồi thế công', () => summon(G, p, h)); if (!c.god) add('hand', h, 'set', 'Úp thế thủ', () => summon(G, p, h, true)); }
    } else {
      if (canCast(G, p, id, 'hand')) add('hand', h, 'fx', 'Dùng phép', () => cast(G, p, 'hand', h), () => (SPELL[id].ai?.(G, p) ?? true) && !(c.frame === 'field' && me.field));
      if (main && free(me.st) >= 0) add('hand', h, 'setst', 'Úp xuống', async () => setCard(G, p, h));
    }
  });
  me.st.forEach((x, i) => { if (x && !x.up && canCast(G, p, x.id, 'st')) add('st', i, 'fx', 'Dùng phép', () => cast(G, p, 'st', i), () => SPELL[x.id].ai?.(G, p) ?? true); });
  if (!main) return out;
  me.mon.forEach((m, i) => {
    if (!m) return;
    if (!m.moved && !m.attacked) add('mon', i, 'turn', !m.up ? 'Lật ngửa' : m.pos === 'atk' ? 'Đổi sang thế thủ' : 'Đổi sang thế công', () => turnPos(G, p, i));
    if (m.up) for (const [k, e] of (MON[m.id]?.main || []).entries()) {
      const key = e.key || k; if (m.used?.[key] === G.n || !e.can(G, p, m.uid)) continue;
      add('mon', i, 'fx', e.label, async () => { (m.used ??= {})[key] = G.n; say(G, `Hiệu ứng ${C[m.id].name}.`); await effect(G, p, m.id, () => e.run(G, p, m.uid)); }, () => e.ai?.(G, p, m.uid) ?? true);
    }
  });
  me.grave.forEach((id, i) => { const e = MON[id]?.grave; if (e?.can(G, p) && onceKey(G, p, id)) add('grave', i, 'fx', `${C[id].name}: ${e.label}`, async () => { if (!await effect(G, p, id, () => e.run(G, p, i))) useOnce(G, p, id); }, () => e.ai(G, p)); });
  return out;
}
const canBattle = G => G.over === null && G.phase === 'main' && G.n > 1;
const canAttack = (G, p, i) => { const m = G.p[p].mon[i]; return G.over === null && G.phase === 'battle' && !!m && m.up && m.pos === 'atk' && (m.hits ?? +m.attacked) < (MON[m.id]?.multi || 1) && m.noatk !== G.n && targets(G, p, i).length > 0; };
// ô có thể đánh; -1 là đánh thẳng
function targets(G, p, i) {
  const foe = G.p[1 - p].mon, taunt = mons(G, 1 - p, id => TAUNT.includes(id)).map(r => r.i); if (taunt.length) return taunt;
  const all = foe.flatMap((m, j) => m ? [j] : []);
  if (!all.length && G.p[p].mon[i].directed === G.n) return []; // rồng ba đầu chỉ đánh thẳng 1 lần mỗi lượt
  return !all.length ? [-1] : MON[G.p[p].mon[i].id]?.direct ? [...all, -1] : all;
}
function clash(G, p, i, j) { const a = G.p[p].mon[i], d = G.p[1 - p].mon[j]; return [stat(G, p, a, d)[0], stat(G, 1 - p, d, a)[d.pos === 'atk' ? 0 : 1]]; }
async function attack(G, p, i, j) {
  const q = 1 - p, a = G.p[p].mon[i]; if (!canAttack(G, p, i) || !targets(G, p, i).includes(j)) return false;
  let d = j < 0 ? null : G.p[q].mon[j]; const fx = MON[a.id] || {};
  a.attacked = true; a.hits = (a.hits || 0) + 1; if (!d) a.directed = G.n; say(G, `${C[a.id].name} tấn công${d ? '' : ' trực tiếp'}!`);
  const stop = await respond(G, q, 'attack', { uid: a.uid, target: d?.uid, noTrap: a.id === 'DK3-012' });
  const f = find(G, a.uid); if (stop || G.over !== null || !f || f.s !== p) return true;
  if (d && !find(G, d.uid)) return true;
  if (!d && count(G.p[q].mon) && !fx.direct) { // bên kia vừa gọi quái thú ra đỡ
    const t = targets(G, p, f.i), k = human(p) ? (await one(G, p, refs(G, q, 'mon', (id, m, n) => t.includes(n)), { text: 'Đối thủ gọi quái thú ra đỡ. Chọn mục tiêu mới hoặc thôi đánh.', opt: true }))?.i : aim(G, p, f.i);
    if (k == null) return true; d = G.p[q].mon[k]; delete a.directed;
  }
  await H.strike(p, f.i, d ? find(G, d.uid).i : -1);
  const hit = async n => { if (n <= 0) return; damage(G, q, n); if (G.over === null) await effect(G, p, a.id, fx.hit && (() => fx.hit(G, p, a.uid))); };
  if (!d) { await hit(atk(G, p, a)); return true; }
  const flipped = !d.up; d.up = true; const [x, y] = clash(G, p, f.i, find(G, d.uid).i), inAtk = d.pos === 'atk';
  let slain = false;
  if (x > y) slain = await destroy(G, d.uid, true);
  else if (inAtk && x === y) { if (x > 0) { slain = await destroy(G, d.uid, true); await destroy(G, a.uid, true); } }
  else if (inAtk) await destroy(G, a.uid, true);
  if (x > y && (inAtk || fx.pierce)) await hit(x - y); else if (x < y) damage(G, p, y - x);
  if (slain && G.over === null) await effect(G, p, a.id, fx.slay && (() => fx.slay(G, p)));
  if (flipped && G.over === null) await flip(G, q, d.id);
  return true;
}

// --- máy chơi
// Mục tiêu tốt nhất cho quái thú ở ô i, null nếu không nên đánh
function aim(G, p, i) {
  const m = G.p[p].mon[i], foe = G.p[1 - p]; let j = null, v = -1;
  for (const t of targets(G, p, i)) {
    if (t < 0) { if (atk(G, p, m) + 500 > v) { v = atk(G, p, m) + 500; j = t; } continue; }
    const d = foe.mon[t], [x, real] = clash(G, p, i, t), y = d.up ? real : 1450, w = d.up && d.pos === 'atk' ? y + 1000 : y;
    if (x > y && w > v) { v = w; j = t; }
  }
  return j;
}
async function ai(G, p) {
  const me = G.p[p], q = 1 - p, foe = G.p[q];
  const top = s => Math.max(0, ...mons(G, s).map(r => atk(G, s, at(G, r))));
  const effects = async () => { for (let k = 0; k < 25; k++) { const a = acts(G, p).find(x => x.kind === 'fx' && x.ai()); if (!a) return; await a.run(); await H.tick(); } };
  await effects();
  let best = null;
  if (G.over === null) me.hand.forEach((id, h) => {
    if (!canSummon(G, p, id)) return;
    const c = C[id], own = tribs(G, p, id).sort((a, b) => score(G, a) - score(G, b)), t = []; for (const r of own) { if (paid(G, p, t, id)) break; t.push(r); }
    const a = id === 'GOD-001' ? t.reduce((n, r) => n + (C[r.id].atk ?? 0), 0) : id === 'GOD-002' ? 200 * (G.p[0].grave.length + G.p[1].grave.length + 8) : c.atk ?? 0; if (t.some(r => score(G, r) + 300 >= a)) return;
    const e = MON[id] || {}, set = !c.god && (!!e.flip || (!e.summon && !e.direct && ((a < top(q) && c.def >= a) || a < 1000)));
    const v = (set ? c.def - 400 : a) + t.length * 250 + (e.summon ? 500 : 0) + (e.start && !set ? 300 : 0) + (c.god ? 1500 : 0);
    if (!best || v > best.v) best = { h, set, v };
  });
  if (best) { await summon(G, p, best.h, best.set); await H.tick(); await effects(); }
  for (let i = 0; i < 5 && G.over === null; i++) {
    const m = me.mon[i]; if (!m || m.moved) continue;
    const a = atk(G, p, m), want = a > 0 && (a >= top(q) || MON[m.id]?.direct) && !TAUNT.includes(m.id) ? 'atk' : 'def';
    if (m.up ? m.pos !== want : want === 'atk' || MON[m.id]?.flip) await turnPos(G, p, i);
  }
  for (let h = me.hand.length - 1; h >= 0 && G.over === null; h--) if (C[me.hand[h]].k === 'trap' || (SPELL[me.hand[h]]?.on && SPELL[me.hand[h]] !== WIND)) setCard(G, p, h);
  await H.tick();
  if (canBattle(G)) {
    G.phase = 'battle';
    for (const u of uids(G, p).sort((a, b) => atk(G, p, find(G, b).m) - atk(G, p, find(G, a).m))) {
      for (let f; (f = find(G, u)) && f.s === p && canAttack(G, p, f.i);) { const j = aim(G, p, f.i); if (j === null) break; await attack(G, p, f.i, j); await H.tick(); }
    }
    if (G.over === null) { G.phase = 'main2'; await effects(); }
  }
  if (G.over === null) await endTurn(G);
}
if (typeof module !== 'undefined') module.exports = { H, MON, SPELL, TRAP, newGame, startTurn, endTurn, ai, attack, summon, cast, stat, atk, acts, put, find, destroy, targets, respond, special, canCast };
