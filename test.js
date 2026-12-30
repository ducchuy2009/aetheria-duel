// node test.js
const assert = require('assert'); const E = require('./engine.js'); const { C, RAW, FOES, listOf } = require('./cards.js');
const G0 = () => { const G = E.newGame([], [], 4000, ['A', 'B'], 0); G.over = null; G.log = []; G.n = 3; G.turn = 0; for (const s of G.p) s.deck = Array(9).fill('DK2-006'); return G; };
const on = (G, p, id, o) => E.put(G, p, id, { turn: 0, ...o });
const setT = (G, p, id) => { G.p[p].st[G.p[p].st.indexOf(null)] = { id, turn: 1, up: false }; };
const fight = async (G, i = 0, j = 0) => { G.phase = 'battle'; return E.attack(G, 0, i, j); };
const T = {
  'mỗi lá có hiệu ứng đều có mã xử lý': async () => {
    const passive = ['DK1-010', 'DK1-011', 'DK2-003', 'DK3-001', 'DK3-003', 'DK3-004', 'DK3-007', 'DK3-009', 'DK3-010', 'DK3-012', 'DK4-010', 'DK5-004', 'DK5-006', 'DK5-012', 'DK5-013'];
    for (const c of RAW) assert(c.frame === 'normal' || passive.includes(c.id) || (C[c.id].k === 'mon' ? E.MON : C[c.id].k === 'spell' ? E.SPELL : E.TRAP)[c.id], c.id);
  },
  'Arthur, Hiệp sĩ, Excalibur, Bàn Tròn': async () => {
    const G = G0(), a = on(G, 0, 'DK5-001'); on(G, 0, 'DK5-004'); on(G, 0, 'DK5-007'); assert.equal(E.atk(G, 0, a), 2900); assert.equal(E.atk(G, 0, G.p[0].mon[1]), 2300);
    G.p[0].st[0] = { id: 'DK5-S01', up: true, eq: a.uid }; G.p[0].field = { id: 'DK5-S03' }; assert.equal(E.atk(G, 0, a), 3900);
    assert.equal(E.stat(G, 0, a, { id: 'GOD-003' })[0], 4900);
  },
  'Thần: 3 vật tế, cộng chỉ số, miễn chọn': async () => {
    const G = G0(); G.p[0].hand = ['GOD-001']; on(G, 0, 'DK2-005'); on(G, 0, 'DK2-006'); assert.equal(await E.summon(G, 0, 0), false); on(G, 0, 'DK2-008');
    assert(await E.summon(G, 0, 0)); const m = G.p[0].mon.find(Boolean); assert.deepEqual(E.stat(G, 0, m), [4600, 3700]);
    on(G, 1, 'DK1-001'); assert(!E.SPELL['DK1-S04'].can(G, 1));
  },
  'Thalassor theo số lá mộ': async () => { const G = G0(), m = on(G, 0, 'GOD-002'); G.p[1].grave = Array(12).fill('DK2-006'); assert.deepEqual(E.stat(G, 0, m), [2400, 2400]); },
  'dung hợp và nghi thức': async () => {
    let G = G0(); G.p[0].hand = ['DK5-S06', 'DK5-001', 'DK5-002']; G.p[0].extra = ['DK5-EX1']; assert(await E.cast(G, 0, 'hand', 0)); assert.equal(G.p[0].mon[0].id, 'DK5-EX1'); assert.equal(G.p[0].grave.length, 3);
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
  'Quang Long Cổ Đại': async () => { const G = G0(); G.p[0].hand = ['DK2-010']; G.p[0].grave = ['DK2-001', 'DK2-005', 'DK2-006']; on(G, 1, 'DK2-005'); setT(G, 1, 'DK1-S09'); await E.acts(G, 0).find(a => a.kind === 'fx').run(); assert.deepEqual(E.stat(G, 0, G.p[0].mon[0]), [3300, 2100]); assert.deepEqual([G.p[0].lp, G.p[1].lp, G.p[1].mon[0]], [3000, 3600, null]); },
  'xuyên thủ và Drakhan': async () => { const G = G0(); on(G, 0, 'DK2-EX1'); on(G, 1, 'DK2-008', { pos: 'def' }); await fight(G); assert.equal(G.p[1].lp, 3000); },
};
(async () => {
  for (const [k, f] of Object.entries(T)) { try { await f(); } catch (e) { console.error('HỎNG:', k); throw e; } }
  const N = +process.argv[2] || 60, used = new Set(); E.H.show = async id => used.add(id);
  for (const a of FOES) { let line = a.name.padEnd(11);
    for (const b of FOES) { let w = 0, t = 0;
      for (let k = 0; k < N; k++) {
        const G = E.newGame(a.deck, b.deck, k % 2 ? 4000 : 8000, ['A', 'B']), all = a.deck.length + b.deck.length; await E.startTurn(G);
        while (G.over === null) { await E.ai(G, G.turn); assert(G.n < 200, 'quá dài');
          if (G.over === null) assert.equal(G.p.reduce((n, s) => n + ['deck', 'hand', 'grave', 'ban', 'extra'].reduce((x, z) => x + s[z].length, 0) + [...s.mon, ...s.st, s.field].filter(Boolean).length, 0), all, 'mất bài: ' + G.log.slice(-12).join(' / ')); }
        w += G.over === 0; t += G.n; }
      line += `${(100 * w / N).toFixed(0)}%/${(t / N).toFixed(0)}l`.padStart(9); }
    console.log(line); }
  console.log('Phép/bẫy chưa từng dùng:', RAW.filter(c => C[c.id].k !== 'mon' && !used.has(c.id)).map(c => c.id).join(' ') || 'không'); console.log('OK');
})().catch(e => { console.error(e); process.exit(1); });
