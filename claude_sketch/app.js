(() => {
const $ = (s, r = document) => r.querySelector(s), app = $('#app');
const STEPS = ['定位', '大方塊', '前景與背景', '光影', '細節', '上色'], MINS = [2, 3, 3, 3, 5, 5], END = STEPS.length;
const CC = 'https://creativecommons.org/licenses/', FILE = 'https://commons.wikimedia.org/wiki/File:';
const PLACES = [
  { id: 'torii', name: '京都千本鳥居', theme: '遠近感', by: 'Maarten Heerlien', lic: 'CC BY 2.0', lu: CC + 'by/2.0', src: FILE + 'Torii_path_at_Fushimi_Inari-taisha_(48885643156).jpg' },
  { id: 'beimen', name: '台北北門', theme: '抓比例', by: 'CEphoto, Uwe Aranas', lic: 'CC BY-SA 3.0', lu: CC + 'by-sa/3.0', src: FILE + 'Taipei_Taiwan_North-Gate-02.jpg' },
  { id: 'flatiron', name: '紐約熨斗大樓', theme: '轉角透視', by: 'Christian David', lic: 'CC BY-SA 4.0', lu: CC + 'by-sa/4.0', src: FILE + 'Flatiron_Building,_Fifth_Avenue,_Manhattan,_New_York.jpg' },
  { id: 'colosseum', name: '羅馬競技場', theme: '圓弧', by: 'Jonashtand', lic: 'CC BY-SA 4.0', lu: CC + 'by-sa/4.0', src: FILE + '202612_Exterior_of_the_Colosseum_01.jpg' },
  { id: 'flinders', name: '墨爾本弗林德斯街車站', theme: '光影', by: 'Yu Chu Chin', lic: 'CC BY-SA 4.0', lu: CC + 'by-sa/4.0', src: FILE + 'Flinders_Street_Station_on_19_July_2025_-_01.jpg' }
];
const OWN_TIPS = [
  ['先在紙上畫一個和照片同比例的外框，再畫橫線和消失點。', ['拖曳橫線：放在你眼睛的高度，通常和遠處路人的頭同高。', '拖曳圓點：放在路或牆的斜線往遠處集中的地方。', '拖曳方框：框住建築的上下左右。']],
  ['把建築當成一個盒子，先不管窗戶和裝飾。', ['看得到一面牆選「正面」，看得到兩面牆選「轉角」。', '把圓點拖到建築的角，再照著線畫到紙上。']],
  ['畫出地面、路和樹的外形，用人的大小襯出建築。', ['拖曳人的腳，人會自動變大變小，頭會留在眼睛的高度。', '前面的東西畫大、畫完整；後面的畫小、畫簡單。']],
  ['先找光從哪裡來，再把畫面分成亮和暗兩塊。', ['拖曳太陽，放在光來的那一邊。看影子最準：影子在哪邊，光就在對面。', '暗的地方用同一個方向的斜線塗滿，亮的地方留白。', '滑桿可以調整暗面的多寡。']],
  ['選一個最喜歡的地方畫仔細，其他簡單帶過。', ['線太亂就把滑桿往左拉。', '不用每條線都畫，先畫最深的。']],
  ['只用三個顏色，最亮的地方留白。', ['先塗面積最大的顏色，等乾再疊深色。', '深色就塗在光影那一步的暗面。']]
];

/* ---------- 儲存（只在這台裝置） ---------- */
const db = new Promise((ok, no) => {
  const r = indexedDB.open('sketch', 1);
  r.onupgradeneeded = () => { r.result.createObjectStore('kv'); r.result.createObjectStore('book', { keyPath: 'id' }); };
  r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error);
});
const tx = async (store, mode, fn) => { const d = await db; return new Promise((ok, no) => { const t = d.transaction(store, mode), q = fn(t.objectStore(store)); t.oncomplete = () => ok(q.result); t.onerror = t.onabort = () => no(t.error); }); };

let S = null;      // 目前練習
const cache = {};  // 自己照片的線稿、色塊
let urls = [];
const urlOf = b => { const u = URL.createObjectURL(b); urls.push(u); return u; };
let saveT; const keep = () => { clearTimeout(saveT); saveT = setTimeout(() => tx('kv', 'readwrite', s => s.put(S, 'now')).catch(() => {}), 250); };
function say(t) { $('.msg')?.remove(); const e = document.createElement('div'); e.className = 'msg'; e.role = 'status'; e.textContent = t; document.body.append(e); setTimeout(() => e.remove(), 3500); }

function loadImg(src) { return new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('img')); i.src = src; }); }
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = Math.round(w); c.height = Math.round(h); return c; };
const toBlob = c => new Promise((ok, no) => c.toBlob(b => b ? ok(b) : no(new Error('blob')), 'image/jpeg', .9));
async function shrink(file, max = 1400) {
  const u = URL.createObjectURL(file);
  try {
    const i = await loadImg(u), k = Math.min(1, max / Math.max(i.naturalWidth, i.naturalHeight)), c = canvas(i.naturalWidth * k, i.naturalHeight * k);
    c.getContext('2d').drawImage(i, 0, 0, c.width, c.height);
    return { blob: await toBlob(c), w: c.width, h: c.height };
  } finally { URL.revokeObjectURL(u); }
}
const photoSrc = () => S.kind === 'own' ? (S.url ||= urlOf(S.photo)) : `img/${S.kind}.jpg`;
const place = () => PLACES.find(p => p.id === S.kind);
const title = () => place()?.name || '我的照片';
const credit = p => `照片：${p.by}，${p.lic}`;

/* ---------- 路由 ---------- */
const go = h => { if (location.hash === h) route(); else location.hash = h; };
addEventListener('hashchange', route);
let wake;
async function awake(on) { try { if (on && !wake) { wake = await navigator.wakeLock?.request('screen'); wake?.addEventListener('release', () => wake = null); } else if (!on && wake) { await wake.release(); } } catch {} }
document.addEventListener('visibilitychange', () => { if (!document.hidden && location.hash.startsWith('#/draw')) awake(true); });

async function route() {
  const h = location.hash;
  if (!S) { try { S = await tx('kv', 'readonly', s => s.get('now')); if (S) delete S.url; } catch {} }
  awake(h.startsWith('#/draw'));
  scrollTo(0, 0);
  if (h.startsWith('#/draw/') && S) { S.step = Math.min(END, Math.max(1, +h.slice(7) || 1)); keep(); return draw(); }
  if (h === '#/finish' && S) return finish();
  if (h === '#/book') return book();
  home();
}

/* ---------- 第一層 ---------- */
async function home() {
  let n = 0; try { n = await tx('book', 'readonly', s => s.count()); } catch {}
  app.innerHTML = `<header class="head"><h1>今天想畫哪裡？</h1><p class="sub">準備一張紙和一支筆，跟著六個步驟畫。</p>
    <div class="stack">
    ${S ? `<button class="main" id="resume">繼續畫${title()}（第 ${S.step} 步）</button>` : ''}
    <label class="${S ? 'ghost' : 'main'} btn"><input type="file" accept="image/*" id="own">用我的照片</label>
    ${n ? `<button class="ghost" id="book">我的速寫本（${n}）</button>` : ''}</div></header>
    <section aria-label="選建築物">${PLACES.map(p => `<button class="lv" data-id="${p.id}" ${window.LEVELS[p.id] ? '' : 'disabled'}>
      <img src="img/${p.id}.jpg" alt="${p.name}" loading="lazy" style="object-position:50% ${p.id === 'torii' ? 40 : 50}%"><div><h2>${p.name}</h2><span class="sub">${window.LEVELS[p.id] ? '練' + p.theme : '示範圖製作中'}</span></div></button>`).join('')}</section>
    <footer class="foot">照片來自 Wikimedia Commons，經縮圖處理：<br>${PLACES.map(p => `<a href="${p.src}" target="_blank" rel="noopener">${p.name}</a>，${p.by}，<a href="${p.lu}" target="_blank" rel="noopener">${p.lic}</a>`).join('<br>')}<br>你上傳的照片只留在這台裝置，不會上傳到網路。</footer>`;
  $('#resume')?.addEventListener('click', () => go('#/draw/' + S.step));
  $('#book')?.addEventListener('click', () => go('#/book'));
  $('#own').onchange = async e => {
    const file = e.target.files[0]; if (!file) return;
    try { const p = await shrink(file); start({ kind: 'own', photo: p.blob, w: p.w, h: p.h }); } catch { say('這張照片打不開，請換一張 JPG 或 PNG。'); }
    e.target.value = '';
  };
  app.querySelectorAll('.lv:not(:disabled)').forEach(b => b.onclick = async () => {
    const i = await loadImg(`img/${b.dataset.id}.jpg`); start({ kind: b.dataset.id, w: i.naturalWidth, h: i.naturalHeight });
  });
}
function start(o) {
  if (S && S.step > 1 && !confirm(`要放棄畫到一半的「${title()}」，開始新的嗎？`)) return;
  const H = 1000 * o.h / o.w;
  S = { ...o, step: 1, line: 50, dark: 35, mode: 'front', depth: 45, g: {
    vp: [500, H * .62], box: [[200, H * .2], [800, H * .75]], front: null, corner: null, man: [500, H * .85] } };
  for (const k in cache) delete cache[k];
  keep(); go('#/draw/1');
}

/* ---------- 第二層 ---------- */
function draw() {
  const own = S.kind === 'own', n = S.step, L = window.LEVELS[S.kind], [lead, pts] = (own ? OWN_TIPS : L.tips)[n - 1];
  app.innerHTML = `<div class="top"><div class="bar"><button id="out">‹ 選題目</button><span class="sub">${title()}</span></div>
    <div class="prog" role="img" aria-label="第 ${n} 步，共 ${END} 步">${STEPS.map((_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</div>
    <div class="photo"><div class="pic ${n === 4 ? 'sq' : n === END ? 'col' : ''}" style="aspect-ratio:${S.w}/${S.h}"><img src="${photoSrc()}" alt="題目照片"><div class="ov"></div></div><div class="hint">${n === 4 ? '按住照片，看瞇眼的樣子' : '按住照片，看線畫在哪裡'}</div></div></div>
    <div class="body"><h1>${n}. ${STEPS[n - 1]}</h1><p>${lead}</p>
    ${!own && L.focus === n ? `<p class="note">這一關的重點：<b>${place().theme}</b>。這一步可以畫慢一點。</p>` : ''}
    <ul>${pts.map(t => `<li>${t}</li>`).join('')}</ul><div id="ctl"></div><div class="stage"></div><p class="sub">大約 ${MINS[n - 1]} 分鐘，不用趕。</p></div>
    <nav class="nav"><div><button class="ghost" id="prev" ${n === 1 ? 'disabled style="visibility:hidden"' : ''}>上一步</button><button class="main" id="next">${n === END ? '畫完了' : '畫好了，下一步'}</button></div></nav>`;
  $('#out').onclick = () => go('#/');
  $('#prev').onclick = () => go('#/draw/' + (n - 1));
  $('#next').onclick = () => go(n === END ? '#/finish' : '#/draw/' + (n + 1));
  const ph = $('.photo'), pic = $('.pic'), off = () => pic.classList.remove('hold');
  ph.onpointerdown = () => pic.classList.add('hold');
  ph.onpointerup = ph.onpointercancel = ph.onpointerleave = off;
  ph.oncontextmenu = e => e.preventDefault();
  if (!own) {
    const svg = L.render(n); $('.stage').innerHTML = svg; if (n !== 4) $('.ov').innerHTML = svg;
    if (n === END) $('#ctl').innerHTML = swatch(L.colors);
  } else if (n < 4) editor(n); else if (n === 4) light(); else derived(n);
}
const swatch = cs => `<div class="sw">${cs.map(([t, c]) => `<span><i style="background:${c}"></i>${t}</span>`).join('')}</div>`;

/* 自己的照片：步驟 1～3 拖曳輔助線 */
function editor(n) {
  const g = S.g, H = 1000 * S.h / S.w, B = '#2f5fd0', P = '#8ba4da';
  const [[x1, y1], [x2, y2]] = [[Math.min(g.box[0][0], g.box[1][0]), Math.min(g.box[0][1], g.box[1][1])], [Math.max(g.box[0][0], g.box[1][0]), Math.max(g.box[0][1], g.box[1][1])]];
  if (n >= 2) {
    g.front ||= [[x1, y1], [x2, y1], [x2, y2], [x1, y2]];
    const m = x1 + (x2 - x1) * .4, d = (y2 - y1) * .1;
    g.corner ||= [[m, y1], [m, y2], [x1, y1 + d], [x1, y2 - d * .5], [x2, y1 + d], [x2, y2 - d * .5]];
  }
  const ln = (a, b, c = B, w = 5, dash) => `<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" stroke="${c}" stroke-width="${w}" stroke-linecap="round" ${dash ? 'stroke-dasharray="14 12"' : ''}/>`;
  const poly = (p, c, w) => p.map((a, i) => ln(a, p[(i + 1) % p.length], c, w)).join('');
  const toVP = (a, t) => [a[0] + (g.vp[0] - a[0]) * t, a[1] + (g.vp[1] - a[1]) * t];
  function lines() {
    const v = g.vp; let s = ln([0, v[1]], [1000, v[1]], n === 1 ? B : P, 4);
    if (n === 1) {
      const [a, c] = g.box, q = [a, [c[0], a[1]], c, [a[0], c[1]]];
      return s + poly(q, B, 5) + q.map(p => ln(v, p, P, 3, 1)).join('') + `<circle cx="${v[0]}" cy="${v[1]}" r="16" fill="none" stroke="${B}" stroke-width="5"/>`;
    }
    const c = n === 2 ? B : P;
    if (S.mode === 'front') {
      const f = g.front, b = f.map(p => toVP(p, S.depth / 100));
      s += f.map((p, i) => ln(p, b[i], c, 4)).join('') + (n === 2 ? f.map(p => ln(p, v, P, 2, 1)).join('') : '') + poly(b, c, 3) + poly(f, c, 6);
    } else {
      const [t, u, lt, lb, rt, rb] = g.corner;
      s += ln(t, u, c, 7) + ln(t, lt, c) + ln(u, lb, c) + ln(lt, lb, c) + ln(t, rt, c) + ln(u, rb, c) + ln(rt, rb, c);
    }
    if (n === 3) {
      const [x, y] = g.man, h = Math.max(30, y - v[1]), r = h * .075, top = v[1] - r;
      s += ln([0, H * .97], [1000, H * .97], P, 3, 1) + `<g fill="none" stroke="${B}" stroke-width="5" stroke-linejoin="round"><circle cx="${x}" cy="${v[1]}" r="${r}"/><path d="M${x - h * .11},${top + h * .2}h${h * .22}l${-h * .02},${h * .4}h${-h * .18}zM${x - h * .05},${top + h * .6}L${x - h * .06},${y}M${x + h * .05},${top + h * .6}L${x + h * .06},${y}"/></g>`;
    }
    return s;
  }
  const pts = () => n === 1 ? [g.vp, ...g.box] : n === 3 ? [g.man] : S.mode === 'front' ? g.front : g.corner;
  const names = n === 1 ? ['消失點', '建築左上角', '建築右下角'] : n === 3 ? ['人的腳'] : pts().map((_, i) => '建築的角 ' + (i + 1));
  if (n === 2) {
    $('#ctl').innerHTML = `<div class="seg"><button data-m="front" aria-pressed="${S.mode === 'front'}">正面</button><button data-m="corner" aria-pressed="${S.mode === 'corner'}">轉角</button></div>` + (S.mode === 'front' ? `<label class="rng">盒子的深度<input type="range" min="0" max="95" value="${S.depth}"></label>` : '');
    $('#ctl').querySelectorAll('[data-m]').forEach(b => b.onclick = () => { S.mode = b.dataset.m; keep(); editor(n); });
    const r = $('#ctl input'); if (r) r.oninput = () => { S.depth = +r.value; keep(); paint(); };
  }
  const st = $('.stage');
  st.innerHTML = `<img class="bg" src="${photoSrc()}" alt=""><svg class="ed" viewBox="0 0 1000 ${H}"><g class="ln"></g>${pts().map((_, i) => `<g class="hd" data-i="${i}" role="img" aria-label="拖曳${names[i]}"><circle r="66" fill="transparent"/><circle r="24" fill="#fff" stroke="${B}" stroke-width="8"/></g>`).join('')}</svg>`;
  const svg = $('.ed', st);
  function paint() {
    const s = lines(); $('.ln', svg).innerHTML = s;
    pts().forEach((p, i) => svg.querySelector(`[data-i="${i}"]`).setAttribute('transform', `translate(${p[0]} ${p[1]})`));
    $('.ov').innerHTML = `<svg viewBox="0 0 1000 ${H}"><rect width="1000" height="${H}" fill="#fff"/>${s}</svg>`;
  }
  drag(svg, 1000, H, (i, x, y) => {
    const p = pts()[i]; p[0] = x; p[1] = n === 3 ? Math.max(g.vp[1] + 40, y) : y;
    if (n === 1 && i > 0) { g.front = g.corner = null; }
    keep(); paint();
  });
  paint();
}
function drag(svg, W, H, move) {
  svg.querySelectorAll('.hd').forEach(h => {
    let d = null;
    const at = e => { const r = svg.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * W, (e.clientY - r.top) / r.height * H]; };
    h.onpointerdown = e => { e.preventDefault(); h.setPointerCapture(e.pointerId); const m = h.transform.baseVal.consolidate().matrix, a = at(e); d = [m.e - a[0], m.f - a[1]]; };
    h.onpointermove = e => { if (!d) return; const a = at(e); move(+h.dataset.i, Math.min(W, Math.max(0, a[0] + d[0])), Math.min(H, Math.max(0, a[1] + d[1]))); };
    h.onpointerup = h.onpointercancel = () => d = null;
    h.addEventListener('touchstart', e => e.preventDefault(), { passive: false });
  });
}

/* 自己的照片：步驟 4、5 自動轉換 */
function blur(a, w, h, r) {
  let s = a; for (let pass = 0; pass < 2; pass++) for (const hor of [1, 0]) {
    const o = new Float32Array(w * h), N = hor ? w : h, M = hor ? h : w, st = hor ? 1 : w, ot = hor ? w : 1;
    for (let m = 0; m < M; m++) { let sum = 0; const b = m * ot; for (let i = -r; i <= r; i++) sum += s[b + Math.min(N - 1, Math.max(0, i)) * st];
      for (let i = 0; i < N; i++) { o[b + i * st] = sum / (2 * r + 1); sum += s[b + Math.min(N - 1, i + r + 1) * st] - s[b + Math.max(0, i - r) * st]; } }
    s = o;
  } return s;
}
async function base() {
  if (cache.base) return cache.base;
  const i = await loadImg(photoSrc()), k = Math.min(1, 800 / Math.max(S.w, S.h)), w = Math.round(S.w * k), h = Math.round(S.h * k), c = canvas(w, h), x = c.getContext('2d');
  x.drawImage(i, 0, 0, w, h);
  const d = x.getImageData(0, 0, w, h).data, ch = [0, 1, 2].map(o => { const a = new Float32Array(w * h); for (let p = 0; p < a.length; p++) a[p] = d[p * 4 + o]; return a; });
  const gray = ch[0].map((v, p) => v * .3 + ch[1][p] * .59 + ch[2][p] * .11);
  return cache.base = { w, h, ch, tone: blur(gray, w, h, 6), fine: blur(gray, w, h, 1), wide: blur(gray, w, h, 3) };
}
function lineArt(b, amount) { // 每點 0（墨線）～1（紙）
  const o = new Float32Array(b.w * b.h), t = 1.01 - amount / 100 * .02, s = 3 + amount / 100 * 9;
  for (let p = 0; p < o.length; p++) { const r = (b.fine[p] + 12) / (b.wide[p] + 12); o[p] = Math.min(1, Math.max(0, 1 - (t - .03 - r) * s)); }
  return o;
}
function colors(b) {
  if (cache.col) return cache.col;
  const c = b.ch.map(a => blur(a, b.w, b.h, 5)), N = b.w * b.h, lum = p => c[0][p] * .3 + c[1][p] * .59 + c[2][p] * .11;
  const smp = []; for (let p = 0; p < N; p += 37) smp.push(p); smp.sort((a, z) => lum(a) - lum(z));
  const hi = lum(smp[Math.floor(smp.length * .8)]), use = smp.filter(p => lum(p) <= hi);
  let km = [.1, .5, .9].map(q => { const p = use[Math.floor((use.length - 1) * q)]; return c.map(a => a[p]); });
  const near = p => { let bi = 0, bd = 1e9; km.forEach((m, i) => { const d = (c[0][p] - m[0]) ** 2 + (c[1][p] - m[1]) ** 2 + (c[2][p] - m[2]) ** 2; if (d < bd) { bd = d; bi = i; } }); return bi; };
  for (let r = 0; r < 12; r++) { const a = km.map(() => [0, 0, 0, 0]); use.forEach(p => { const t = a[near(p)]; c.forEach((q, i) => t[i] += q[p]); t[3]++; }); km = a.map((t, i) => t[3] ? [t[0] / t[3], t[1] / t[3], t[2] / t[3]] : km[i]); }
  const map = new Int8Array(N); for (let p = 0; p < N; p++) map[p] = lum(p) > hi ? -1 : near(p);
  // 顏料感：提高一點彩度
  const pal = km.map(m => { const g = (m[0] + m[1] + m[2]) / 3; return m.map(v => Math.round(Math.min(245, Math.max(20, g + (v - g) * 1.5 + 12)))); });
  return cache.col = { map, pal };
}
async function derived(n) {
  const st = $('.stage'); st.innerHTML = '<p class="sub" style="padding:40px 16px">正在轉換照片…</p>';
  try {
    const b = await base(); if (!st.isConnected) return;
    const c = canvas(b.w, b.h), x = c.getContext('2d'), im = x.createImageData(b.w, b.h), v = canvas(b.w, b.h);
    const paint = () => {
      const l = lineArt(b, S.line), k = n === END ? colors(b) : null;
      for (let p = 0; p < l.length; p++) { const col = k && k.map[p] >= 0 ? k.pal[k.map[p]] : null;
        for (let i = 0; i < 3; i++) { const bg = col ? col[i] * .85 + 255 * .15 : 255, ink = [35, 38, 43][i]; im.data[p * 4 + i] = ink + (bg - ink) * l[p]; } im.data[p * 4 + 3] = 255; }
      x.putImageData(im, 0, 0); v.getContext('2d').drawImage(c, 0, 0);
    };
    paint(); st.replaceChildren(c); $('.ov').replaceChildren(v);
    if (n === END) $('#ctl').innerHTML = swatch(colors(b).pal.map((m, i) => [['深色', '中間色', '淺色'][i], `rgb(${m})`]));
    else { $('#ctl').innerHTML = `<label class="rng">線的多寡<input type="range" min="0" max="100" value="${S.line}"></label>`; const r = $('#ctl input'); r.oninput = () => { S.line = +r.value; keep(); paint(); }; }
  } catch { st.innerHTML = '<p style="padding:40px 16px">照片轉換失敗，請回到選題目重新選一張。</p>'; }
}

/* 自己的照片：光影 */
async function light() {
  const st = $('.stage'), H = 1000 * S.h / S.w, g = S.g; g.sun ||= [850, H * .14]; S.dark ??= 35;
  st.innerHTML = '<p class="sub" style="padding:40px 16px">正在轉換照片…</p>';
  try {
    const b = await base(); if (!st.isConnected) return;
    const c = canvas(b.w, b.h), x = c.getContext('2d'), im = x.createImageData(b.w, b.h), l = lineArt(b, 45), sorted = b.tone.filter((_, i) => i % 23 === 0).sort();
    const paint = () => {
      const t = sorted[Math.floor((sorted.length - 1) * S.dark / 100)];
      for (let p = 0; p < l.length; p++) { const on = b.tone[p] < t && ((p % b.w) + (p / b.w | 0)) % 9 < 3, v = on ? 45 : 255 - (1 - l[p]) * 95; im.data[p * 4] = im.data[p * 4 + 1] = im.data[p * 4 + 2] = v; im.data[p * 4 + 3] = 255; }
      x.putImageData(im, 0, 0);
    };
    paint();
    $('#ctl').innerHTML = `<label class="rng">暗面的多寡<input type="range" min="10" max="85" value="${S.dark}"></label>`;
    $('#ctl input').oninput = e => { S.dark = +e.target.value; keep(); paint(); };
    c.className = 'bg'; c.style.opacity = 1;
    const B = '#2f5fd0', rays = [0, 45, 90, 135, 180, 225, 270, 315].map(a => `<path d="M46,0H64" transform="rotate(${a})"/>`).join('');
    st.innerHTML = `<svg class="ed" viewBox="0 0 1000 ${H}"><path class="ar" fill="none" stroke="${B}" stroke-width="8" stroke-linecap="round"/><g class="hd" data-i="0" role="img" aria-label="拖曳太陽"><circle r="70" fill="transparent"/><circle r="34" fill="#fff" stroke="${B}" stroke-width="8"/><g stroke="${B}" stroke-width="8" stroke-linecap="round">${rays}</g></g></svg>`;
    st.prepend(c);
    const svg = $('.ed', st), put = () => {
      const [x, y] = g.sun, m = [(g.box[0][0] + g.box[1][0]) / 2, (g.box[0][1] + g.box[1][1]) / 2], d = Math.hypot(m[0] - x, m[1] - y) || 1, u = [(m[0] - x) / d, (m[1] - y) / d], a = [x + u[0] * 80, y + u[1] * 80], e = [x + u[0] * 200, y + u[1] * 200];
      svg.querySelector('.hd').setAttribute('transform', `translate(${x} ${y})`);
      $('.ar', svg).setAttribute('d', d < 90 ? '' : `M${a}L${e}M${[e[0] - u[0] * 28 - u[1] * 20, e[1] - u[1] * 28 + u[0] * 20]}L${e}L${[e[0] - u[0] * 28 + u[1] * 20, e[1] - u[1] * 28 - u[0] * 20]}`);
    };
    drag(svg, 1000, H, (_, x, y) => { g.sun = [x, y]; keep(); put(); }); put();
  } catch { st.innerHTML = '<p style="padding:40px 16px">照片轉換失敗，請回到選題目重新選一張。</p>'; }
}

/* ---------- 完成 ---------- */
function warp(img, q, W, H) { // 四角 q（原圖座標）拉正成 W×H
  const [a, b, c, d] = q, dx1 = b[0] - c[0], dx2 = d[0] - c[0], sx = a[0] - b[0] + c[0] - d[0], dy1 = b[1] - c[1], dy2 = d[1] - c[1], sy = a[1] - b[1] + c[1] - d[1];
  const den = dx1 * dy2 - dx2 * dy1, g = (sx * dy2 - dx2 * sy) / den, h = (dx1 * sy - sx * dy1) / den;
  const m = [b[0] - a[0] + g * b[0], d[0] - a[0] + h * d[0], a[0], b[1] - a[1] + g * b[1], d[1] - a[1] + h * d[1], a[1]];
  const s = canvas(img.naturalWidth, img.naturalHeight), sc = s.getContext('2d'); sc.drawImage(img, 0, 0);
  const src = sc.getImageData(0, 0, s.width, s.height).data, o = canvas(W, H), oc = o.getContext('2d'), im = oc.createImageData(o.width, o.height), w = s.width, sh = s.height;
  for (let y = 0, p = 0; y < o.height; y++) for (let x = 0; x < o.width; x++, p += 4) {
    const u = (x + .5) / o.width, v = (y + .5) / o.height, z = g * u + h * v + 1;
    const X = Math.min(w - 1.001, Math.max(0, (m[0] * u + m[1] * v + m[2]) / z - .5)), Y = Math.min(sh - 1.001, Math.max(0, (m[3] * u + m[4] * v + m[5]) / z - .5));
    const x0 = X | 0, y0 = Y | 0, fx = X - x0, fy = Y - y0, i = (y0 * w + x0) * 4, r = i + w * 4;
    for (let k = 0; k < 3; k++) im.data[p + k] = (src[i + k] * (1 - fx) + src[i + 4 + k] * fx) * (1 - fy) + (src[r + k] * (1 - fx) + src[r + 4 + k] * fx) * fy;
    im.data[p + 3] = 255;
  }
  oc.putImageData(im, 0, 0); return o;
}
const convex = q => { let s = 0; for (let i = 0; i < 4; i++) { const [a, b, c] = [q[i], q[(i + 1) % 4], q[(i + 2) % 4]], z = (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]); if (z < 500) return false; s += z; } return s > 0; };

function finish() {
  const bar = back => `<div class="bar"><button id="back">‹ ${back}</button><span class="sub">${title()}</span></div>`;
  function upload() {
    app.innerHTML = `${bar('回步驟')}<div class="body"><h1>拍下你的畫</h1><p>把畫放在亮的地方，從正上方拍。下一步會幫你和原本的照片拼在一起。</p>
      <div class="stage" style="margin:16px 0"><img src="${photoSrc()}" alt="題目照片"></div></div>
      <nav class="nav"><div class="one"><label class="main btn"><input type="file" accept="image/*" id="f">拍照或選照片</label></div></nav>`;
    $('#back').onclick = () => go('#/draw/' + END);
    $('#f').onchange = async e => { const f = e.target.files[0]; if (!f) return; try { const p = await shrink(f); corners(p, await loadImg(urlOf(p.blob))); } catch { say('這張照片打不開，請換一張 JPG 或 PNG。'); } };
  }
  function corners(p, img) {
    scrollTo(0, 0);
    const H = 1000 * p.h / p.w, q = [[80, H * .08], [920, H * .08], [920, H * .92], [80, H * .92]];
    app.innerHTML = `${bar('重拍')}<div class="body"><h1>對齊外框</h1><p>把四個圓點拖到畫的外框四個角。</p>
      <div class="stage"><img class="bg" style="opacity:1" src="${img.src}" alt=""><svg class="ed" viewBox="0 0 1000 ${H}"><path fill="none" stroke="#2f5fd0" stroke-width="6"/>${q.map((_, i) => `<g class="hd" data-i="${i}" role="img" aria-label="拖曳第 ${i + 1} 個角"><circle r="66" fill="transparent"/><circle r="24" fill="#fff" fill-opacity=".5" stroke="#2f5fd0" stroke-width="8"/></g>`).join('')}</svg></div></div>
      <nav class="nav"><div class="one"><button class="main" id="ok">拼在一起</button></div></nav>`;
    const svg = $('.ed'), paint = () => { $('path', svg).setAttribute('d', 'M' + q.join('L') + 'Z'); q.forEach((a, i) => svg.querySelector(`[data-i="${i}"]`).setAttribute('transform', `translate(${a[0]} ${a[1]})`)); };
    drag(svg, 1000, H, (i, x, y) => { q[i] = [x, y]; paint(); }); paint();
    $('#back').onclick = upload;
    $('#ok').onclick = async e => {
      if (!convex(q)) return say('四個角的位置交叉了，請重新拖曳。');
      e.target.disabled = true; e.target.textContent = '處理中…'; await new Promise(r => setTimeout(r, 30));
      const k = p.w / 1000, big = Math.min(1, 1200 / Math.max(S.w, S.h));
      result(warp(img, q.map(a => a.map(v => v * k)), S.w * big, S.h * big), await loadImg(photoSrc()), () => corners(p, img));
    };
  }
  function result(art, photo, back) {
    scrollTo(0, 0);
    let mode = S.h > S.w ? 'row' : 'col', saved = false;
    const W = art.width, H = art.height, pl = place();
    app.innerHTML = `${bar('重新對齊')}<div class="body"><h1>完成了</h1><p>左右或上下拼成一張，也可以疊起來看哪裡歪了。</p>
      <div class="seg">${[['row', '左右'], ['col', '上下'], ['over', '疊圖']].map(([m, t]) => `<button data-m="${m}">${t}</button>`).join('')}</div>
      <div class="stage"></div><label class="rng" hidden>畫的深淺<input type="range" min="0" max="100" value="50"></label></div>
      <nav class="nav"><div><button class="ghost" id="img">存圖片</button><button class="main" id="keep">放進速寫本</button></div></nav>`;
    const r = $('.rng input'), c = canvas(1, 1), x = c.getContext('2d'); $('.stage').append(c);
    function paint() {
      const strip = pl ? 34 : 0;
      c.width = mode === 'row' ? W * 2 : W; c.height = (mode === 'col' ? H * 2 : H) + strip;
      x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(photo, 0, 0, W, H);
      if (mode === 'over') { x.globalAlpha = r.value / 100; x.drawImage(art, 0, 0); x.globalAlpha = 1; } else x.drawImage(art, mode === 'row' ? W : 0, mode === 'col' ? H : 0);
      if (pl) { x.fillStyle = '#626973'; x.font = '18px sans-serif'; x.textBaseline = 'middle'; x.fillText(credit(pl), 10, c.height - strip / 2); }
      app.querySelectorAll('[data-m]').forEach(b => b.setAttribute('aria-pressed', b.dataset.m === mode)); $('.rng').hidden = mode !== 'over';
    }
    app.querySelectorAll('[data-m]').forEach(b => b.onclick = () => { mode = b.dataset.m; paint(); });
    r.oninput = paint; paint();
    $('#back').onclick = back;
    $('#img').onclick = async () => share(await toBlob(c), title());
    $('#keep').onclick = async e => {
      if (saved) return; saved = true; e.target.disabled = true;
      try { await tx('book', 'readwrite', async0(await toBlob(c))); clearTimeout(saveT); await tx('kv', 'readwrite', s => s.delete('now')); S = null; go('#/book'); }
      catch { saved = false; e.target.disabled = false; say('存不進去，可能是空間不足。請先按「存圖片」。'); }
    };
    const async0 = blob => s => s.add({ id: Date.now(), name: title(), blob });
  }
  upload();
}
async function share(blob, name) {
  const file = new File([blob], `速寫_${name}.jpg`, { type: 'image/jpeg' });
  if (matchMedia('(pointer:coarse)').matches && navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file] }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  const a = document.createElement('a'); a.href = urlOf(blob); a.download = file.name; a.click();
}

/* ---------- 速寫本 ---------- */
async function book() {
  let all = []; try { all = (await tx('book', 'readonly', s => s.getAll())).reverse(); } catch {}
  app.innerHTML = `<div class="bar"><button id="back">‹ 選題目</button></div><div class="body"><h1>我的速寫本</h1><p class="sub">作品只存在這個瀏覽器，清除瀏覽資料就會消失。喜歡的請存成圖片。</p>
    ${all.length ? all.map(r => `<article class="rec"><img src="${urlOf(r.blob)}" alt="${r.name}"><div><span><b>${r.name}</b> <span class="sub">${new Date(r.id).toLocaleDateString('zh-TW')}</span></span><span><button data-s="${r.id}">存圖片</button>　<button data-d="${r.id}">刪除</button></span></div></article>`).join('') : '<p>還沒有作品，選一個地方開始畫吧。</p>'}</div>`;
  $('#back').onclick = () => go('#/');
  app.querySelectorAll('[data-s]').forEach(b => b.onclick = () => { const r = all.find(a => a.id == b.dataset.s); share(r.blob, r.name); });
  app.querySelectorAll('[data-d]').forEach(b => b.onclick = async () => { if (confirm('刪除後無法復原，要刪除這張嗎？')) { await tx('book', 'readwrite', s => s.delete(+b.dataset.d)); book(); } });
}
route();
})();
