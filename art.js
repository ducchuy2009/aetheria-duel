// Tranh lấy từ các file art-*.js (tải sau, để trang hiện ra ngay). Ảnh người chơi tự đổi được ưu tiên.
const ART = {};
const BLANK = 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==';
function addArt(map) {
  for (const [k, b] of Object.entries(map)) ART[k] = URL.createObjectURL(new Blob([Uint8Array.from(atob(b), c => c.charCodeAt(0))], { type: 'image/jpeg' }));
  for (const i of document.querySelectorAll('img[data-k]')) if (ART[i.dataset.k]) { i.src = ART[i.dataset.k]; i.removeAttribute('data-k'); }
}
const art = c => { const u = MINE[c.id] || ART[c.artKey]; return `<img src="${u || BLANK}" ${u ? '' : `data-k="${c.artKey}"`} alt="">`; };
const STAR = '<svg width="9" height="9" viewBox="0 0 24 24" fill="#fffbe0"><path d="M12 2l3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1z"/></svg>';
// Khung bài đầy đủ theo mẫu thiết kế
function full(id, now) {
  const c = C[id], m = c.k === 'mon', orb = m ? ATTR_SVG[c.attr] : ST_SVG[c.subIcon], bg = m ? ATTRS[c.attr] : c.k === 'trap' ? '#8c285e' : '#187a64';
  return `<div class="tcg c-${c.frame}"><div class="inner"><div class="np"><h3>${c.name}</h3><span class="orb" style="background:${bg}">${orb || ''}</span></div>
  <div class="sb">${m ? `<span class="sr">Cấp ${c.lv}</span>` + `<span class="pip">${STAR}</span>`.repeat(c.lv) : `<span class="st-badge">${orb || ''}${c.subLabel}</span>`}</div><div class="art">${art(c)}</div>
  <div class="tb"><div class="type"><span>[${c.type || c.subLabel}]</span><span class="rar">${c.rarity}</span></div><div class="desc">${c.desc}</div>
  ${m ? `<div class="stats"><span>ATK ${now ? now[0] : c.atk ?? '?'}</span><span>DEF ${now ? now[1] : c.def ?? '?'}</span></div>` : ''}</div></div></div>`;
}
