{
const PD = JSON.parse(document.getElementById('pd')?.textContent || '{}');
const R = document.documentElement.dataset.root || '';
const T = PD.t || {};
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt = (s, o) => s.replace(/\{(\w+)\}/g, (_, k) => o[k] ?? '');

/* ---------------- talents (build view + calculator) */
const box = document.getElementById('talents');
if (box && PD.trees) {
  const calc = PD.mode === 'calc', trees = PD.trees, MAXP = 51;
  const all = []; trees.forEach((tr, k) => tr.talents.forEach((t, j) => { t.k = k; t.j = j; all.push(t); }));
  const byName = (k, n) => trees[k].talents.find(t => t.en === n);
  let pts = all.map(t => t.p || 0), sel = null;
  const treeSum = k => trees[k].talents.reduce((s, t) => s + pts[all.indexOf(t)], 0);
  const total = () => pts.reduce((a, b) => a + b, 0);
  const idx = t => all.indexOf(t);
  const reqOk = t => !t.req || (() => { const r = byName(t.k, t.req); return r && pts[idx(r)] >= r.max; })();
  const rowOk = t => { let s = 0; trees[t.k].talents.forEach(x => { if (x.r < t.r) s += pts[idx(x)]; }); return s >= (t.r - 1) * 5; };
  const canAdd = t => pts[idx(t)] < t.max && total() < MAXP && rowOk(t) && reqOk(t);
  const valid = () => all.every(t => !pts[idx(t)] || (rowOk(t) && reqOk(t)));
  const canDel = t => { const i = idx(t); if (!pts[i]) return false; pts[i]--; const ok = valid(); pts[i]++; return ok; };
  function draw() {
    box.innerHTML = trees.map((tr, k) => {
      const rows = Math.max(...tr.talents.map(t => t.r));
      return `<div class="panel tree"><h3><span><img src="${R}img/t/${esc(tr.icon)}.webp" alt="">${esc(tr.name)}</span><em>${treeSum(k)}</em></h3>
        <div class="tg" style="grid-template-rows:repeat(${rows},auto)" data-k="${k}"><svg></svg>${tr.talents.map(t => {
          const p = pts[idx(t)], av = calc && canAdd(t);
          return `<button class="tal${p ? ' on' : ''}${p === t.max ? ' max' : ''}${av ? ' avail' : ''}${sel === t ? ' sel' : ''}" style="grid-row:${t.r};grid-column:${t.c}" data-i="${idx(t)}" aria-label="${esc(t.n)} ${p}/${t.max}"><img src="${R}img/t/${esc(t.i)}.webp" alt="">${p || calc ? `<i>${p}/${t.max}</i>` : ''}</button>`; }).join('')}</div></div>`;
    }).join('');
    box.querySelectorAll('.tg').forEach(g => arrows(g, +g.dataset.k));
    if (calc) {
      const n = total();
      document.getElementById('left').textContent = MAXP - n;
      document.getElementById('rlvl').textContent = n ? 9 + n : '–';
      document.getElementById('split').textContent = trees.map((_, k) => treeSum(k)).join(' / ');
      const h = trees.map(tr => tr.talents.map(t => pts[idx(t)]).join('').replace(/0+$/, '')).join('-');
      history.replaceState(null, '', n ? '#' + h : location.pathname);
    }
    tip();
  }
  function arrows(g, k) {
    const svg = g.querySelector('svg'), gb = g.getBoundingClientRect(); let s = '';
    trees[k].talents.filter(t => t.req).forEach(t => {
      const r = byName(k, t.req); if (!r) return;
      const a = g.querySelector(`[data-i="${idx(r)}"]`).getBoundingClientRect(), b = g.querySelector(`[data-i="${idx(t)}"]`).getBoundingClientRect();
      const on = pts[idx(r)] >= r.max, col = on ? '#ffd100' : '#5a5e74';
      const x1 = a.left + a.width / 2 - gb.left, y1 = a.bottom - gb.top, x2 = b.left + b.width / 2 - gb.left, y2 = b.top - gb.top;
      if (Math.abs(x1 - x2) < 2) s += `<path d="M${x1} ${y1}V${y2 - 4}" stroke="${col}" stroke-width="3"/><path d="M${x2 - 5} ${y2 - 8}L${x2} ${y2 - 1}L${x2 + 5} ${y2 - 8}" fill="${col}"/>`;
      else { const yb = b.top + b.height / 2 - gb.top, xa = a.right - gb.left, xs = x2 > x1 ? a.right - gb.left : a.left - gb.left, xe = x2 > x1 ? b.left - gb.left : b.right - gb.left;
        s += a.top === b.top ? `<path d="M${xs} ${yb}H${xe}" stroke="${col}" stroke-width="3"/>` : `<path d="M${x1} ${y1}V${yb}H${xe}" stroke="${col}" stroke-width="3" fill="none"/>`; }
    });
    svg.innerHTML = s;
  }
  function tip() {
    const el = document.getElementById('tip'); if (!el) return;
    if (!sel) { el.innerHTML = `<div><b>${esc(T.tap)}</b><p class="c-dim">${esc(T.tap2)}</p></div>`; return; }
    const t = sel, p = pts[idx(t)], tr = trees[t.k];
    let w = '';
    if (calc && !p && !rowOk(t)) w = fmt(T.needs, {n: (t.r - 1) * 5, tree: tr.name});
    else if (calc && !p && !reqOk(t)) w = fmt(T.needsT, {t: byName(t.k, t.req).n});
    el.innerHTML = `<div><b>${esc(t.n)}</b> <span class="c-dim">${esc(T.rank)} ${p}/${t.max} · ${esc(tr.name)}</span>
      <p>${esc(t.d)}</p>${t.dr ? `<small class="c-dim">${esc(T.rank)} ${t.dr}</small>` : ''}${w ? `<p class="warn">${esc(w)}</p>` : ''}</div>
      ${calc ? `<div class="pm"><button data-a="-" aria-label="−">−</button><button data-a="+" aria-label="+">+</button></div>` : ''}`;
    el.querySelectorAll('[data-a]').forEach(b => b.onclick = () => { b.dataset.a === '+' ? add(t) : del(t); });
  }
  const add = t => { if (canAdd(t)) { pts[idx(t)]++; } draw(); };
  const del = t => { if (canDel(t)) { pts[idx(t)]--; } draw(); };
  box.addEventListener('click', e => { const b = e.target.closest('.tal'); if (!b) return; const t = all[+b.dataset.i]; const was = sel === t; sel = t;
    if (calc && (was || matchMedia('(hover:hover)').matches)) add(t); else draw(); });
  box.addEventListener('contextmenu', e => { const b = e.target.closest('.tal'); if (!b || !calc) return; e.preventDefault(); sel = all[+b.dataset.i]; del(sel); });
  if (calc) {
    const load = h => { const parts = h.split('-'); pts = all.map(t => +((parts[t.k] || '')[t.j] || 0)); if (!valid() || total() > MAXP) pts = all.map(() => 0); };
    if (location.hash.length > 1) load(location.hash.slice(1));
    document.getElementById('reset').onclick = () => { pts = all.map(() => 0); sel = null; draw(); };
    const lb = document.getElementById('loadb'); if (lb) lb.onclick = () => { pts = all.map(t => t.b || 0); draw(); };
    document.getElementById('share').onclick = async e => { try { await navigator.clipboard.writeText(location.href); e.target.textContent = T.copied; } catch (_) {} };
  }
  draw(); addEventListener('resize', () => box.querySelectorAll('.tg').forEach(g => arrows(g, +g.dataset.k)));
}

/* ---------------- maps */
const MAPS = {kal: [12288, 14336], ek: [5888, 15872]};
function mk(el, mp, opt = {}) {
  const m = L.map(el, {crs: L.CRS.Simple, minZoom: opt.minZoom ?? 0, maxZoom: 6, zoomSnap: .25, attributionControl: false, scrollWheelZoom: opt.wheel ?? true});
  const [W, H] = MAPS[mp], b = L.latLngBounds(m.unproject([0, H], 5), m.unproject([W, 0], 5));
  L.tileLayer(`${R}tiles/${mp}/{z}/{x}_{y}.webp`, {maxNativeZoom: 4, maxZoom: 6, minZoom: 0, bounds: b, noWrap: true}).addTo(m);
  m.setMaxBounds(b.pad(.15)); m._b = b; return m;
}
const ll = (m, p) => m.unproject(p, 5);
const pin = () => L.divIcon({className: '', html: '<div class="pinm"></div>', iconSize: [0, 0]});
function zones(m, mp, minZ, skip) {
  const layer = L.layerGroup();
  (PD.zones || []).filter(z => z.m === mp && !(skip && Math.hypot(z.p[0] - skip[0], z.p[1] - skip[1]) < 260)).forEach(z => L.marker(ll(m, z.p), {icon: L.divIcon({className: '', html: `<div class="zl">${esc(z.n)}</div>`, iconSize: [0, 0]}), interactive: false}).addTo(layer));
  const upd = () => m.getZoom() >= minZ ? layer.addTo(m) : layer.remove(); m.on('zoomend', upd); upd();
}
if (window.L) {
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return; io.unobserve(e.target);
    const d = e.target.dataset, p = d.p.split(',').map(Number), m = mk(e.target, d.m, {wheel: false});
    m.setView(ll(m, p), 3); L.marker(ll(m, p), {icon: pin()}).addTo(m); zones(m, d.m, 2, p);
  }), {rootMargin: '200px'});
  document.querySelectorAll('.mini .lf').forEach(el => io.observe(el));
  const big = document.getElementById('bigmap');
  if (big) {
    let m = null;
    const show = mp => {
      document.querySelectorAll('.maptabs button').forEach(b => b.setAttribute('aria-pressed', b.dataset.m === mp));
      if (m) m.remove(); big.innerHTML = '<div class="lf" style="position:absolute;inset:0"></div>';
      m = mk(big.firstChild, mp); const V = {kal: [[6300, 2300], [12000, 14100]], ek: [[0, 300], [5888, 15600]]}[mp]; m.fitBounds(L.latLngBounds(ll(m, V[0]), ll(m, V[1]))); m.setMinZoom(m.getZoom() - .5); zones(m, mp, m.getZoom() + .75);
      (PD.pins || []).filter(x => x.m === mp).forEach(x => L.marker(ll(m, x.p), {icon: pin()}).addTo(m).bindPopup(`<b>${esc(x.n)}</b><br>${esc(x.s || '')}<br><a href="${esc(x.u)}">${esc(x.g)}</a>`));
      const q = new URLSearchParams(location.search), f = q.get('at');
      if (f && q.get('m') === mp) { const p = f.split(',').map(Number); m.setView(ll(m, p), 3.5); }
    };
    document.querySelectorAll('.maptabs button').forEach(b => b.onclick = () => show(b.dataset.m));
    show(new URLSearchParams(location.search).get('m') || 'kal');
  }
}
}
{
const PD = JSON.parse(document.getElementById('pd')?.textContent || '{}');
const R = document.documentElement.dataset.root || '';
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const q = document.getElementById('q'), res = document.getElementById('res');
if (q && PD.search) {
  const norm = s => s.toLowerCase().replace(/ё/g, 'е');
  const run = () => {
    const v = norm(q.value.trim());
    if (v.length < 2) { res.hidden = true; return; }
    const hits = PD.search.filter(x => norm(x[0]).includes(v)).sort((a, b) => norm(a[0]).indexOf(v) - norm(b[0]).indexOf(v)).slice(0, 8);
    res.innerHTML = hits.length ? hits.map(x => `<a href="${esc(x[2])}"><img src="${R}img/t/${esc(x[3])}.webp" alt=""><span><b>${esc(x[0])}</b><small>${esc(x[1])}</small></span></a>`).join('') : `<p>${esc(PD.t.noresults)}</p>`;
    res.hidden = false;
  };
  q.addEventListener('input', run); q.addEventListener('focus', run);
  q.addEventListener('keydown', e => { if (e.key === 'Enter') { const a = res.querySelector('a'); if (a) location.href = a.href; } if (e.key === 'Escape') res.hidden = true; });
  document.addEventListener('click', e => { if (!e.target.closest('.search')) res.hidden = true; });
}
const rd = document.getElementById('raidd');
if (rd && PD.raid) {
  const d = Math.ceil((new Date(PD.raid) - Date.now()) / 864e5);
  if (d > 0) rd.textContent = `${d} ${PD.days}`; else rd.closest('.raid').hidden = true;
}
}
{
const PD = JSON.parse(document.getElementById('pd')?.textContent || '{}');
document.querySelectorAll('.gaw-left').forEach(el => {
  const d = Math.ceil((new Date(el.dataset.end) - Date.now()) / 864e5);
  el.textContent = d > 0 ? `${d} ${PD.t?.days || 'days'}` : '—';
});
}
