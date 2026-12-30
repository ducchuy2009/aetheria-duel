// Ảnh người chơi tự đưa vào: khóa là mã lá bài. Lưu trong IndexedDB của trình duyệt.
const MINE = {};
const SLOTS = Object.values(C).map(c => ({ key: c.id, name: c.name, draw: () => art(c) }));
const plain = s => s.normalize('NFC').toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
const slotFor = file => { const n = plain(file.replace(/\.[^.]+$/, '').replace(/\s*\(\d+\)$/, '')); const old = Object.keys(ALIAS).find(k => plain(k) === n); return SLOTS.find(s => s.key === ALIAS[old] || plain(s.key) === n || plain(s.name) === n); };
const artStore = (mode, fn) => new Promise((ok, no) => {
  const o = indexedDB.open('sigilhaven-art', 1);
  o.onupgradeneeded = () => o.result.createObjectStore('art');
  o.onerror = () => no(o.error);
  o.onsuccess = () => {
    const t = o.result.transaction('art', mode), r = fn(t.objectStore('art'));
    t.oncomplete = () => { o.result.close(); ok(r?.result); };
    t.onerror = t.onabort = () => { o.result.close(); no(t.error); };
  };
});
function useArt(key, blob) { if (MINE[key]) URL.revokeObjectURL(MINE[key]); MINE[key] = URL.createObjectURL(blob); }
async function loadArt() {
  const all = await artStore('readonly', s => { const r = s.openCursor(), out = []; r.onsuccess = () => { const c = r.result; if (c) { out.push([c.key, c.value]); c.continue(); } }; return { result: out }; });
  for (const [k, b] of all) useArt(ALIAS[k] || k, b);
}
// Thu nhỏ để ván đấu nhẹ; ảnh hỏng sẽ báo lỗi ở img.decode()
async function shrink(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image(); img.src = url; await img.decode();
    const w = img.naturalWidth || 800, h = img.naturalHeight || 600, z = Math.min(1, 1000 / Math.max(w, h)), c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(w * z)); c.height = Math.max(1, Math.round(h * z)); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    return await new Promise((ok, no) => c.toBlob(b => b ? ok(b) : no(new Error('toBlob')), 'image/webp', .9));
  } finally { URL.revokeObjectURL(url); }
}
// key: gán thẳng cho một ô; bỏ trống thì ghép theo tên file
async function importArt(files, key) {
  const r = { ok: 0, unknown: [], bad: [], unsaved: false };
  for (const f of files) {
    const k = key || slotFor(f.name)?.key;
    if (!k) { r.unknown.push(f.name); continue; }
    let b; try { b = await shrink(f); } catch { r.bad.push(f.name); continue; }
    useArt(k, b); r.ok++;
    try { await artStore('readwrite', s => s.put(b, k)); } catch { r.unsaved = true; }
  }
  return r;
}
async function dropArt(key) { await artStore('readwrite', s => { for (const k in ALIAS) if (ALIAS[k] === key) s.delete(k); return s.delete(key); }); URL.revokeObjectURL(MINE[key]); delete MINE[key]; }
