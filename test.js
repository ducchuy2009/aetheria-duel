// node test.js [số ván mỗi cặp] [chỉ một hàng: 0-8]
const assert = require('assert'); const E = require('./engine.js'); const { C, RAW, FOES, listOf } = require('./cards.js');
const G0 = () => { const G = E.newGame([], [], 4000, ['A', 'B'], 0); G.over = null; G.log = []; G.n = 3; G.turn = 0; for (const s of G.p) s.deck = Array(9).fill('DK2-006'); return G; };
const on = (G, p, id, o) => E.put(G, p, id, { turn: 0, ...o });
const setT = (G, p, id) => { G.p[p].st[G.p[p].st.indexOf(null)] = { id, turn: 1, up: false }; };
const fight = async (G, i = 0, j = 0) => { G.phase = 'battle'; return E.attack(G, 0, i, j); };
const T = {
  'mỗi lá có hiệu ứng đều có mã xử lý': async () => {
    const passive = ['DK1-010', 'DK1-011', 'DK2-003', 'DK3-001', 'DK3-003', 'DK3-004', 'DK3-007', 'DK3-009', 'DK3-010', 'DK3-012', 'DK4-010', 'DK5-004', 'DK5-006', 'DK5-012', 'DK5-013', 'GOD-TK1', 'DK6-TK1'];
    for (const c of RAW) assert(c.frame === 'normal' || passive.includes(c.id) || (C[c.id].k === 'mon' ? E.MON : C[c.id].k === 'spell' ? E.SPELL : E.TRAP)[c.id], c.id);
  },
  'Arthur, Hiệp sĩ, Excalibur, Bàn Tròn': async () => {
    const G = G0(), a = on(G, 0, 'DK5-001'); on(G, 0, 'DK5-004'); on(G, 0, 'DK5-007'); assert.equal(E.atk(G, 0, a), 2900); assert.equal(E.atk(G, 0, G.p[0].mon[1]), 2300);
    G.p[0].st[0] = { id: 'DK5-S01', up: true, eq: a.uid }; G.p[0].field = { id: 'DK5-S03' }; assert.equal(E.atk(G, 0, a), 3900);
    assert.equal(E.stat(G, 0, a, { id: 'GOD-003' })[0], 4900); assert.equal(E.stat(G, 0, a, { id: 'DK5-001' })[0], 3900);
    a.turn = 0; for (let k = 0; k < 6; k++) { G.turn = 1; await E.startTurn(G); } assert.equal(a.mod, 1200, 'đầu lượt +300, tối đa 4 lần');
  },
  'Thần: 3 vật tế, cộng chỉ số, miễn chọn': async () => {
    const G = G0(); G.p[0].hand = ['GOD-001']; on(G, 0, 'DK2-005'); on(G, 0, 'DK2-006'); assert.equal(await E.summon(G, 0, 0), false); on(G, 0, 'DK2-008');
    assert(await E.summon(G, 0, 0)); const m = G.p[0].mon.find(Boolean); assert.deepEqual(E.stat(G, 0, m), [4600, 3700]);
    on(G, 1, 'DK1-001'); assert(!E.SPELL['DK1-S04'].can(G, 1));
  },
  'Thalassor theo số lá mộ': async () => { const G = G0(), m = on(G, 0, 'GOD-002'); G.p[1].grave = Array(12).fill('DK2-006'); assert.deepEqual(E.stat(G, 0, m), [2400, 3400]); G.p[0].grave = []; G.p[1].grave = []; assert.deepEqual(E.stat(G, 0, m), [2000, 3800]);
    G.p[1].grave = Array(12).fill('DK2-006'); assert.equal(await E.destroy(G, m.uid), false, 'Thân Nước'); assert.equal(G.p[1].grave.length, 6); assert.equal(await E.destroy(G, m.uid), true); },
  'dung hợp và nghi thức': async () => {
    let G = G0(); G.p[0].hand = ['DK1-S10', 'DK5-001', 'DK5-002']; G.p[0].extra = ['DK5-EX1']; assert(await E.cast(G, 0, 'hand', 0)); assert.equal(G.p[0].mon[0].id, 'DK5-EX1'); assert.equal(G.p[0].grave.length, 3);
    G = G0(); G.p[0].hand = ['DK2-S06', 'DK2-007', 'DK2-002']; G.p[0].extra = ['DK2-EX1']; assert.equal(await E.cast(G, 0, 'hand', 0), false, 'tổng cấp 6'); G.p[0].hand.push('DK2-003'); assert(await E.cast(G, 0, 'hand', 0)); assert.equal(G.p[0].mon[0].id, 'DK2-EX1');
  },
  'bẫy phản đòn, phản công, Ninurta': async () => {
    let G = G0(); on(G, 0, 'DK2-005'); setT(G, 1, 'DK4-T01'); await fight(G, 0, -1); assert.deepEqual([G.p[0].lp, G.p[1].lp], [3050, 4000]);
    G = G0(); on(G, 0, 'DK3-012'); setT(G, 1, 'DK4-T01'); await fight(G, 0, -1); assert.equal(G.p[1].lp, 1800);
    G = G0(); G.p[0].hand = ['DK4-S02']; setT(G, 1, 'DK4-T04'); await E.cast(G, 0, 'hand', 0); assert.equal(G.p[1].lp, 4000); assert.deepEqual(G.p[1].hand, ['DK4-S02']);
    G = G0(); on(G, 0, 'DK2-005'); on(G, 0, 'DK1-001'); setT(G, 0, 'DK1-T03'); setT(G, 1, 'DK3-T03'); await fight(G, 0, -1); assert.equal(G.p[1].lp, 2100, 'phản công chặn bẫy');
  },
  'chịu thay và khiêu khích': async () => {
    const G = G0(); G.p[0].grave = ['DK3-003']; const g = on(G, 0, 'DK3-001'); assert.equal(E.atk(G, 0, g), 2800); assert.equal(await E.destroy(G, g.uid), false); assert.equal(await E.destroy(G, g.uid), true);
    on(G, 0, 'DK4-004'); on(G, 1, 'DK3-004'); on(G, 1, 'DK2-005'); assert.deepEqual(E.targets(G, 0, 0), [0]);
  },
  'giành quyền rồi trả lại': async () => { const G = G0(); G.p[0].hand = ['DK4-S01']; on(G, 1, 'DK2-001'); await E.cast(G, 0, 'hand', 0); assert.equal(G.p[0].mon[0].id, 'DK2-001'); await E.endTurn(G); assert.equal(G.p[1].mon[0].id, 'DK2-001'); },
  'Quang Long Cổ Đại': async () => { const G = G0(); G.p[0].hand = ['DK2-010']; G.p[0].grave = ['DK2-001', 'DK2-005', 'DK2-006']; on(G, 1, 'DK2-005'); setT(G, 1, 'DK1-S09'); await E.acts(G, 0).find(a => a.kind === 'fx').run(); assert.deepEqual(E.stat(G, 0, G.p[0].mon[0]), [3300, 2100]); assert.deepEqual([G.p[0].lp, G.p[1].lp, G.p[1].mon[0]], [3000, 3600, null]); assert.equal(G.p[0].mon[0].noatk, G.n); },
  'xuyên thủ và Drakhan': async () => { const G = G0(); on(G, 0, 'DK2-EX1'); on(G, 1, 'DK2-008', { pos: 'def' }); await fight(G); assert.equal(G.p[1].lp, 3000); },
  'Tế Đàn, Linh Tế, Thánh Điện, Sứ Giả': async () => {
    let G = G0(); G.p[0].hand = ['GOD-S01', 'DK2-007']; G.p[0].deck = ['GOD-003', 'DK2-006']; await E.cast(G, 0, 'hand', 0); assert(G.p[0].hand.includes('GOD-003')); assert.equal(G.p[0].mon.filter(Boolean).length, 3);
    assert(!E.acts(G, 0).some(a => a.kind === 'summon' && a.z === 'hand' && a.i === G.p[0].hand.indexOf('DK2-007')), 'Linh Tế không tế cho quái thường');
    setT(G, 1, 'DK2-T03'); assert(await E.summon(G, 0, G.p[0].hand.indexOf('GOD-003'))); assert.equal(G.p[0].mon.filter(Boolean).map(m => m.id).join(), 'GOD-003', 'không vô hiệu được lần triệu hồi Thần'); assert.equal(G.p[0].grave.length, 1, 'token không xuống mộ');
    G = G0(); G.p[0].hand = ['GOD-003']; G.p[0].field = { id: 'GOD-S03', up: true }; on(G, 0, 'GOD-004'); assert(await E.summon(G, 0, 0), 'Sứ Giả + Thánh Điện là đủ');
    G = G0(); G.p[0].hand = ['GOD-S01']; G.p[0].deck = []; await E.cast(G, 0, 'hand', 0); G.p[1].deck.push('DK2-006'); await E.endTurn(G); assert.equal(G.p[0].mon.filter(Boolean).length, 0, 'Linh Tế tan cuối lượt');
  },
  'vô hiệu hiệu ứng quái thú': async () => {
    const G = G0(); G.p[0].hand = ['DK3-006']; setT(G, 1, 'DK5-S10'); setT(G, 1, 'DK2-T01'); await E.summon(G, 0, 0); assert.equal(G.p[0].lp, 3500); assert.equal(G.p[1].st.filter(Boolean).length, 1, 'bẫy còn nguyên');
    const K = G0(); on(K, 0, 'DK1-005'); on(K, 1, 'DK1-001'); K.p[0].hand = ['DK2-006', 'DK2-005']; K.p[0].grave = ['DK1-S02']; setT(K, 1, 'DK1-S12'); await E.acts(K, 0).find(a => a.kind === 'fx').run(); assert.equal(K.p[0].hand.length, 2, 'bị vô hiệu thì không mất chi phí');
  },
  'Long Uy vô hiệu triệu hồi': async () => { const G = G0(); G.p[0].hand = ['DK3-006']; setT(G, 1, 'DK2-T03'); setT(G, 1, 'DK1-T01'); await E.summon(G, 0, 0); assert.deepEqual(G.p[0].grave, ['DK3-006']); assert(G.p[1].st[1], 'hiệu ứng triệu hồi không chạy'); },
  'chỉ phản công đáp trả phản công': async () => {
    const G = G0(); on(G, 0, 'DK1-001'); on(G, 1, 'DK1-001'); G.p[0].hand = ['DK4-S02', 'DK2-006', 'DK2-006']; on(G, 0, 'DK5-002'); setT(G, 1, 'DK1-T03'); await E.cast(G, 0, 'hand', 0); assert.equal(G.p[1].lp, 4000); assert.equal(G.p[0].hand.length, 2, 'Merlin không chặn được bẫy phản công');
  },
  'Tái Sinh từ mộ đối thủ, trả đúng chủ': async () => { const G = G0(); G.p[0].hand = ['DK1-S11']; G.p[1].grave = ['DK2-001', 'GOD-003', 'DK2-010']; await E.cast(G, 0, 'hand', 0); const m = G.p[0].mon.find(Boolean); assert.equal(m.id, 'DK2-001'); await E.destroy(G, m.uid); assert(G.p[1].grave.includes('DK2-001')); },
  'Gương Long Hồn và Quang Long Đế Vương': async () => {
    const G = G0(); G.p[0].hand = ['DK2-S13']; G.p[0].extra = ['DK2-EX3']; G.p[0].grave = ['DK2-001']; assert(!E.canCast(G, 0, 'DK2-S13', 'hand')); on(G, 0, 'DK2-001'); G.p[0].deck.push('DK2-001', 'DK2-001');
    assert(await E.cast(G, 0, 'hand', 0)); assert.equal(G.p[0].mon.filter(Boolean)[0].id, 'DK2-EX3'); assert.equal(G.p[0].ban.length, 3); assert(G.p[0].deck.includes('DK2-001'), 'chỉ 1 lá từ bộ bài');
    on(G, 1, 'DK2-006'); on(G, 1, 'DK2-006'); G.p[1].lp = 20000; await fight(G); await E.attack(G, 0, 0, 1); await E.attack(G, 0, 0, -1); assert.equal(G.p[1].lp, 20000 - 2300 * 2 - 4000); assert.equal(await E.attack(G, 0, 0, -1), false);
  },
  'phép nhanh lật trận đánh, gọi quái đỡ đòn': async () => {
    let G = G0(); on(G, 0, 'DK2-005'); const w = on(G, 1, 'DK3-003'); setT(G, 1, 'DK3-S10'); await fight(G); assert.equal(G.p[0].mon[0], null); assert.equal(G.p[0].lp, 3300); assert.equal(w.tmpd, 800);
    G = G0(); on(G, 0, 'DK2-005'); G.p[1].grave = ['DK5-001']; setT(G, 1, 'DK5-S04'); await fight(G, 0, -1); assert.equal(G.p[1].lp, 4000);
    G = G0(); on(G, 0, 'DK2-005'); on(G, 1, 'DK4-004'); setT(G, 1, 'DK4-S10'); await fight(G); assert.deepEqual(G.p[0].hand, ['DK2-005']); assert(G.p[1].mon[0]);
  },
  'bài liên tục': async () => {
    let G = G0(); on(G, 0, 'DK2-005'); on(G, 0, 'DK2-005'); on(G, 1, 'DK1-004'); setT(G, 1, 'DK6-T05'); await fight(G); assert(G.p[1].st[0].up && G.p[1].mon[0]); await E.attack(G, 0, 1, 0); assert.equal(G.p[1].mon[0], null, '1 lần mỗi lượt');
    G = G0(); const w = on(G, 0, 'DK3-003'); G.p[0].st[0] = { id: 'DK3-T06', up: true, turn: 1 }; assert.equal(await E.destroy(G, w.uid, true), true); const v = on(G, 0, 'DK3-003'); assert.equal(await E.destroy(G, v.uid), false); assert.equal(await E.destroy(G, v.uid), true);
    G = G0(); G.p[0].hand = ['DK4-S11']; await E.cast(G, 0, 'hand', 0); for (let k = 0; k < 4; k++) on(G, 0, 'DK4-007'); G.turn = 1; await E.startTurn(G); assert.equal(G.p[1].lp, 3400);
    G = G0(); G.p[0].st[0] = { id: 'DK6-S10', up: true, turn: 1 }; G.p[0].hand = ['DK6-005']; G.p[0].deck = ['DK6-005', 'DK6-005']; await E.summon(G, 0, 0); assert.equal(G.p[0].mon.filter(m => m?.id === 'DK6-005').length, 3); assert.equal(G.p[0].mon.filter(m => m?.id === 'DK6-TK1').length, 1);
  },
  'Seraphine và Di Ngôn': async () => {
    const G = G0(); on(G, 0, 'DK6-002'); const v = on(G, 0, 'DK1-001'); assert.equal(E.atk(G, 0, v), 3000); setT(G, 0, 'DK6-T04'); G.p[0].deck = ['DK6-002']; G.p[0].grave = []; await E.destroy(G, v.uid); assert(G.p[0].st[0], 'không gọi lại chính lá vừa chết');
    const u = on(G, 0, 'DK1-001'); await E.destroy(G, u.uid); assert(G.p[0].mon.some(m => m?.id === 'DK1-001')); assert(G.p[0].hand.includes('DK6-002'));
  },
  'Thanh Kiếm Trong Đá, Camlann': async () => {
    let G = G0(); G.p[0].hand = ['DK5-S02']; G.p[0].deck = ['DK5-001', 'DK5-S01']; on(G, 0, 'DK5-004'); on(G, 1, 'DK2-006'); assert(!E.canCast(G, 0, 'DK5-S02', 'hand')); G.p[1].mon = Array(5).fill(null); on(G, 1, 'DK2-001'); await E.cast(G, 0, 'hand', 0); assert(G.p[0].hand.includes('DK5-S01'));
    G = G0(); G.p[0].hand = ['DK2-006']; on(G, 0, 'DK2-005'); on(G, 0, 'GOD-003'); setT(G, 1, 'DK5-T04'); await E.summon(G, 0, 0); assert.equal(E.atk(G, 0, G.p[0].mon[1]), 3500);
  },
};
(async () => {
  for (const [k, f] of Object.entries(T)) { try { await f(); } catch (e) { console.error('HỎNG:', k); throw e; } }
  const N = +process.argv[2] || 60, used = new Set(); E.H.show = async id => used.add(id);
  const all6 = [...FOES, ...FOES[0].levels.slice(1).map(l => ({ name: l.name, deck: l.deck }))], row = process.argv[3];
  for (const a of row === undefined ? all6 : [all6[row]]) { let line = a.name.padEnd(11);
    for (const b of FOES) { let w = 0, t = 0;
      for (let k = 0; k < N; k++) {
        const G = E.newGame(a.deck, b.deck, k % 2 ? 4000 : 8000, ['A', 'B']), all = a.deck.length + b.deck.length; await E.startTurn(G);
        while (G.over === null) { await E.ai(G, G.turn); assert(G.n < 200, 'quá dài');
          if (G.over === null) assert.equal(G.p.reduce((n, s) => n + ['deck', 'hand', 'grave', 'ban', 'extra'].reduce((x, z) => x + s[z].length, 0) + [...s.mon, ...s.st, s.field].filter(x => x && !C[x.id].token).length, 0), all, 'mất bài: ' + G.log.slice(-12).join(' / ')); }
        w += G.over === 0; t += G.n; }
      line += `${(100 * w / N).toFixed(0)}%/${(t / N).toFixed(0)}l`.padStart(9); }
    console.log(line); }
  if (row === undefined) console.log('Phép/bẫy chưa từng dùng:', RAW.filter(c => C[c.id].k !== 'mon' && !used.has(c.id)).map(c => c.id).join(' ') || 'không'); console.log('OK');
})().catch(e => { console.error(e); process.exit(1); });
