// Moteur court terme : même code dans l'app, dans le test et dans le robot. Bougies de 1 h closes.
const CT = { sl: 3, tp: 9, mx: 48, rk: .7, cost: .0008, fin: .00005, maxD: 8, maxE: 16, maxP: 14, maxR: 6, plein: .9, min: 3, p: { rk: 1.3, mk: -2, n: 8, sl: 3, tp: 3, mx: 24, cost: .00125, fin: .0001 }, r: { v: 5, sl: 5, tp: 5, mx: 48, cost: .001, fin: .00005 }, lv: { p: [.00125, .018, 1, .0075, .0075], n: [.0025, .03, 2, .015, .015], f: [.004, .045, 3, .0225, .0225] } };
const lisse = (x, a) => { const o = new Float64Array(x.length); let p = x[0]; for (let i = 0; i < x.length; i++) o[i] = p = i ? p + a * (x[i] - p) : x[0]; return o; };
const glisse = (x, n, m) => { const o = new Float64Array(x.length).fill(NaN), q = []; for (let i = 0; i < x.length; i++) { while (q.length && m * x[q.at(-1)] <= m * x[i]) q.pop(); q.push(i); if (q[0] <= i - n) q.shift(); if (i >= n - 1) o[i] = x[q[0]]; } return o; };
// médiane glissante par liste triée
function med720(x, n = 720) { const o = new Float64Array(x.length).fill(NaN), a = [], pos = v => { let l = 0, h = a.length; while (l < h) { const m = l + h >> 1; a[m] < v ? l = m + 1 : h = m; } return l; }; for (let i = 0; i < x.length; i++) { a.splice(pos(x[i]), 0, x[i]); if (i >= n) a.splice(pos(x[i - n]), 1); if (i >= n - 1) o[i] = (a[n - 1 >> 1] + a[n >> 1]) / 2; } return o; }
// Les indices de baisse. Les quatre signaux de tendance comptent pour un seul indice, chaque structure en compte un.
const SIG = { ichi: 'Ichimoku', sup: 'Supertrend', ut: 'UT Bot', don: 'Cassure de 3 jours' }, STU = { creux: 'grand creux cassé', serre: 'sortie d\'un range serré', j1: 'plus bas de 24 h cassé', veille: 'plus bas d\'hier cassé', vide: 'retour dans un vide', aval: 'avalement baissier', choch: 'changement de structure', dsom: 'double sommet', tri: 'triangle cassé' };
// Derniers sommets et creux confirmés : k bougies plus basses de chaque côté
function pivots(h, l, k, m = 3) { const n = h.length, X = [[], []].map(() => Array.from({ length: m }, () => new Float64Array(n).fill(NaN))), v = [Array(m).fill(NaN), Array(m).fill(NaN)]; for (let i = 0; i < n; i++) { const j = i - k; if (j >= k) { let u = true, d = true; for (let q = 1; q <= k; q++) { if (h[j] < h[j - q] || h[j] <= h[j + q]) u = false; if (l[j] > l[j - q] || l[j] >= l[j + q]) d = false; } if (u) v[0] = [h[j], ...v[0].slice(0, m - 1)]; if (d) v[1] = [l[j], ...v[1].slice(0, m - 1)]; } for (let q = 0; q < m; q++) { X[0][q][i] = v[0][q]; X[1][q][i] = v[1][q]; } } return X; }
// Plus haut et plus bas du jour précédent (jours UTC)
function veille(t, h, l) { const n = t.length, H = new Float64Array(n).fill(NaN), L = new Float64Array(n).fill(NaN); let d = null, a = NaN, b = NaN, x = NaN, y = NaN; for (let i = 0; i < n; i++) { const j = Math.floor(t[i] / 864e5); if (j !== d) { x = a; y = b; a = h[i]; b = l[i]; d = j; } else { a = Math.max(a, h[i]); b = Math.min(b, l[i]); } H[i] = x; L[i] = y; } return [H, L]; }
// Structures écrites à la hausse, sur des prix retournés : elles repèrent donc les baisses
function structures(b, a) {
  const g = x => Float64Array.from(x, v => -v), o = g(b.o), h = g(b.l), l = g(b.h), c = g(b.c), n = c.length, S = {}; for (const k in STU) S[k] = new Uint8Array(n);
  const [[SH, SH1], [SL, SL1]] = pivots(h, l, 5), [[BH]] = pivots(h, l, 12), [PH] = veille(b.t, h, l), h24 = glisse(h, 24, 1), l24 = glisse(l, 24, -1), q = [], w = new Float64Array(n).fill(NaN), pos = v => { let x = 0, y = q.length; while (x < y) { const m = x + y >> 1; q[m] < v ? x = m + 1 : y = m; } return x; };
  let vd = NaN, vi = -99;
  for (let i = 2; i < n; i++) {
    const up = x => c[i] > x && c[i - 1] <= x, bull = c[i] > o[i], z = Math.abs(c[i] - o[i]), H = h24[i - 1], cs = up(SH[i]); let q15 = NaN;
    if (i >= 24) { w[i] = (H - l24[i - 1]) / a[i]; q.splice(pos(w[i]), 0, w[i]); if (q.length > 500) q.splice(pos(w[i - 500]), 1); if (q.length === 500) q15 = q[74] + .85 * (q[75] - q[74]); }
    if (up(BH[i])) S.creux[i] = 1; if (up(H)) { S.j1[i] = 1; if (w[i] < q15) S.serre[i] = 1; } if (up(PH[i])) S.veille[i] = 1;
    if (i - vi <= 25 && l[i] <= vd + .3 * a[i] && c[i] > vd && c[i - 1] > vd && bull) S.vide[i] = 1; if (l[i] - h[i - 2] > .3 * a[i]) { vd = h[i - 2]; vi = i; }
    if (bull && c[i - 1] < o[i - 1] && c[i] >= o[i - 1] && o[i] <= c[i - 1] && z > Math.abs(c[i - 1] - o[i - 1]) && z > .6 * a[i]) S.aval[i] = 1;
    if (cs) { if (SH[i] < SH1[i] && SL[i] < SL1[i]) S.choch[i] = 1; if (Math.abs(SL[i] - SL1[i]) < .4 * a[i]) S.dsom[i] = 1; if (SH[i] < SH1[i] && SL[i] > SL1[i]) S.tri[i] = 1; }
  }
  return S;
}
function calcul(b) {
  const { o, h, l, c } = b;
  const n = c.length, tr = new Float64Array(n), up = new Float64Array(n), dn = new Float64Array(n);
  for (let i = 0; i < n; i++) { const p = i ? c[i - 1] : o[0], d = i ? c[i] - c[i - 1] : 0; tr[i] = Math.max(h[i], p) - Math.min(l[i], p); up[i] = Math.max(d, 0); dn[i] = Math.max(-d, 0); }
  const a = lisse(tr, 1 / 14), a10 = lisse(tr, 1 / 10), e200 = lisse(c, 2 / 201), u = lisse(up, 1 / 14), w = lisse(dn, 1 / 14), pct = a.map((x, i) => x / c[i]), md = med720(pct), rk = pct.map((x, i) => x / md[i]);
  const mid = k => { const H = glisse(h, k, 1), L = glisse(l, k, -1); return H.map((x, i) => (x + L[i]) / 2); }, t9 = mid(9), k26 = mid(26), m52 = mid(52), l72 = glisse(l, 72, -1), S = {}; for (const k in SIG) S[k] = new Uint8Array(n);
  let d = 1, U = 0, L = 0, ts = 0, ud = 0;
  for (let i = 1; i < n; i++) {
    const mi = (h[i] + l[i]) / 2, x = mi + 3 * a10[i], y = mi - 3 * a10[i], nd = c[i] > U ? 1 : c[i] < L ? -1 : d; U = x < U || c[i - 1] > U ? x : U; L = y > L || c[i - 1] < L ? y : L; if (nd < 0 && d > 0) S.sup[i] = 1; d = nd;
    const z = 3 * a10[i], p = ts; ts = c[i] > p && c[i - 1] > p ? Math.max(p, c[i] - z) : c[i] < p && c[i - 1] < p ? Math.min(p, c[i] + z) : c[i] > p ? c[i] - z : c[i] + z; const nu = c[i] > ts ? 1 : -1; if (nu < 0 && ud !== nu) S.ut[i] = 1; ud = nu;
    if (c[i] < l72[i - 1] && c[i - 1] >= l72[i - 2]) S.don[i] = 1;
    if (i >= 78 && -t9[i] > -k26[i] && -t9[i - 1] <= -k26[i - 1] && c[i] < (t9[i - 26] + k26[i - 26]) / 2 && c[i] < m52[i - 26] && 100 - 100 / (1 + u[i] / (w[i] || 1e-12)) < 50) S.ichi[i] = 1;
  }
  const X = structures(b, a), nb = new Uint8Array(n); for (let i = 0; i < n; i++) { nb[i] = S.ichi[i] | S.sup[i] | S.ut[i] | S.don[i]; for (const k in X) nb[i] += X[k][i]; }
  return { a, rk, e200, S: { ...S, ...X }, nb };
}
// Dérive : vend quand au moins 3 indices de baisse sortent en même temps, sur une crypto calme et sous sa moyenne de 200 h
function derive(s, b, from = 0, ok = () => true) {
  const { a, rk, e200, S, nb } = b.k ??= calcul(b), { o, h, l, c, t } = b, n = c.length, T = [], H = 36e5;
  for (let i = 250; i < n; i++) {
    if (nb[i] < CT.min || t[i] < from || !(rk[i] < CT.rk) || c[i] > e200[i] || !ok(t[i])) continue; const w = Object.keys(S).filter(k => S[k][i]);
    const e = i + 1 < n ? o[i + 1] : c[i], r = { k: 'd', s, t: t[i] + H, e, sl: e + CT.sl * a[i], tp: e - CT.tp * a[i], sig: w, rk: rk[i] }; let u = i + 1;
    for (; u < n; u++) { if (h[u] >= r.sl) { r.x = Math.max(o[u], r.sl); r.w = 'SL'; } else if (l[u] <= r.tp) { r.x = r.tp; r.w = 'TP'; } else if (u - i >= CT.mx) { r.x = u + 1 < n ? o[u + 1] : c[u]; r.w = '48 h'; } if (r.x) { r.t1 = t[u] + H; break; } }
    T.push(r); if (!r.x) break; i = Math.max(i, u - 1);
  }
  return T;
}
// Piège : le marché chute, une crypto agitée casse le plus bas d'hier puis repasse au-dessus, et au moins 8 cryptos font pareil en 6 h
function pieges(B, L, from = 0, ok = () => true) {
  const H = 36e5, P = CT.p, V = new Map(), N = new Map(), X = {}, T = [];
  for (const s of L) { const b = B[s]; if (!b || b.c.length < 30) continue; const k = b.k ??= calcul(b), [, y] = veille(b.t, b.h, b.l), n = b.c.length, p = new Uint8Array(n); for (let i = 24; i < n; i++) { const t = b.t[i]; if (!ok(t, s)) continue; let v = V.get(t); if (!v) V.set(t, v = []); v.push((b.c[i] - b.c[i - 24]) / k.a[i]); if (b.c[i] > y[i] && b.c[i - 1] <= y[i] && [1, 2, 3].some(q => b.c[i - q] < y[i - q])) { p[i] = 1; N.set(t, (N.get(t) || 0) + 1); } } X[s] = { p, y }; }
  const med = t => { let v = V.get(t); if (Array.isArray(v)) { v.sort((x, y) => x - y); const n = v.length; V.set(t, v = (v[n - 1 >> 1] + v[n >> 1]) / 2); } return v; }, nb = t => { let n = 0; for (let q = 0; q < 6; q++) n += N.get(t - q * H) || 0; return n; };
  for (const s in X) { const d0 = typeof from === 'function' ? from(s) : from, b = B[s], { a, rk } = b.k, { p, y } = X[s], { o, h, l, c, t } = b, n = c.length;
    for (let i = 250; i < n; i++) {
      if (!p[i] || t[i] < d0 || !(rk[i] > P.rk) || !(med(t[i]) < P.mk) || nb(t[i]) < P.n) continue;
      const e = i + 1 < n ? o[i + 1] : c[i], r = { k: 'p', s, t: t[i] + H, e, sl: e - P.sl * a[i], tp: e + P.tp * a[i], y: y[i], nb: nb(t[i]) }; let u = i + 1;
      for (; u < n; u++) { if (l[u] <= r.sl) { r.x = Math.min(o[u], r.sl); r.w = 'SL'; } else if (h[u] >= r.tp) { r.x = r.tp; r.w = 'TP'; } else if (u - i >= P.mx) { r.x = c[u]; r.w = '24 h'; } if (r.x) { r.t1 = t[u] + H; break; } }
      T.push(r); if (!r.x) break; i = Math.max(i, u - 1);
    } }
  return { T, med, nb };
}
// Tendance du bitcoin : vrai si son prix est sous sa moyenne de 50 jours (1 200 h)
function baissier(b) { const M = new Map(), n = 1200; let s = 0; for (let i = 0; i < b.c.length; i++) { s += b.c[i]; if (i >= n) s -= b.c[i - n]; if (i >= n - 1) M.set(b.t[i], b.c[i] <= s / n); } return t => M.get(t) === true; }
// Ressac : le bitcoin est en baisse, une crypto fait une grosse bougie de hausse avec un volume énorme, et rend plus de la moitié dans l'heure qui suit
function ressac(s, b, bas, from = 0, ok = () => true) {
  const { a, e200 } = b.k ??= calcul(b), { o, h, l, c, t, v } = b, n = c.length, T = [], H = 36e5, P = CT.r; let q = 0; const m = new Float64Array(n); for (let i = 0; i < n; i++) { q += v[i]; if (i >= 72) q -= v[i - 72]; m[i] = q / 72; }
  for (let i = 250; i < n; i++) {
    const j = i - 1, g = h[j] - l[j]; if (t[i] < from || !(v[j] > P.v * m[j]) || !(c[j] > o[j]) || !(g > 2 * a[i]) || !(c[i] < h[j] - g / 2) || c[i] < e200[i] || !bas(t[i]) || !ok(t[i], s)) continue;
    const e = i + 1 < n ? o[i + 1] : c[i], r = { k: 'r', s, t: t[i] + H, e, sl: e + P.sl * a[i], tp: e - P.tp * a[i], vx: v[j] / m[j], up: h[j] / o[j] - 1 }; let u = i + 1;
    for (; u < n; u++) { if (h[u] >= r.sl) { r.x = Math.max(o[u], r.sl); r.w = 'SL'; } else if (l[u] <= r.tp) { r.x = r.tp; r.w = 'TP'; } else if (u - i >= P.mx) { r.x = c[u]; r.w = '48 h'; } if (r.x) { r.t1 = t[u] + H; break; } }
    T.push(r); if (!r.x) break; i = Math.max(i, u - 1);
  }
  return T;
}
// Variation médiane du marché sur 24 h, parmi les cryptos de la liste du moment
function mediane(B, ok) { const V = new Map(); for (const s in B) { const { c, t } = B[s]; for (let i = 24; i < c.length; i++) if (ok(t[i], s)) { let v = V.get(t[i]); if (!v) V.set(t[i], v = []); v.push(c[i] / c[i - 24] - 1); } } return t => { let v = V.get(t); if (Array.isArray(v)) { v.sort((x, y) => x - y); const n = v.length; V.set(t, v = n >= 10 ? (v[n - 1 >> 1] + v[n >> 1]) / 2 : 0); } return v ?? 0; }; }
// Liste vivante : les cryptos les plus échangées sur les 30 jours d'avant, recalculée chaque jour (UTC). D = {crypto: [[jour, volume]…]}
function vivantes(D, jours, n = 50) { const L = {}; for (const j of jours) L[j] = Object.entries(D).map(([s, d]) => { const x = d.filter(q => q[0] < j && q[0] >= j - 30); return [s, x.length === 30 ? x.reduce((a, q) => a + q[1], 0) : 0]; }).filter(q => q[1] > 0).sort((a, b) => b[1] - a[1]).slice(0, n).map(q => q[0]); return L; }
const court = r => r.k === 'd' || r.k === 'r' || r.sd < 0, brut = r => court(r) ? 1 - r.x / r.e : r.x / r.e - 1, FR = { d: [CT.cost, CT.fin], p: [CT.p.cost, CT.p.fin], r: [CT.r.cost, CT.r.fin], e: [.0015, .0001], a: [.001, .00005] }, frais = r => 2 * FR[r.k][0] + (r.fi ?? FR[r.k][1] * (r.t1 - r.t) / 36e5 / 8), net = r => brut(r) - frais(r), risque = r => Math.abs(r.sl / r.e - 1);
// Taille : perte fixée d'avance au SL, levier limité pour que la liquidation reste derrière le SL
function taille(r, total, engage, lv) { const [d, e, L, p, w] = CT.lv[lv], q = risque(r), lx = Math.max(1, Math.min(L, Math.floor(1 / (q + .06)))), v = Math.min(total * { d, e, p, r: w, a: d }[r.k] / q, Math.max(0, total * CT.plein - engage) * lx); return v < total * (r.k === 'a' ? .003 : .03) ? null : { v, lx, m: v / lx, perte: v * (q + frais({ ...r, t1: r.t + 24 * 36e5 })), gain: v * (Math.abs(r.tp / r.e - 1) - frais({ ...r, t1: r.t + 24 * 36e5 })) }; }
async function listes(lire, contrats, now = Date.now(), figees = {}) { // figees : listes déjà notées dans l'historique, elles ne changent plus
  // lire(chemin) rend le JSON de Binance ; 11 jours de listes
  const J = Math.floor(now / 864e5), C = new Set(contrats), q0 = (await lire('ticker/24hr?type=MINI')).filter(x => x.symbol.endsWith('USDT') && C.has(x.symbol.slice(0, -4))).sort((a, b) => b.quoteVolume - a.quoteVolume).slice(0, 140).map(x => x.symbol.slice(0, -4)), q = [...new Set([...q0, ...Object.values(figees).flat()])].filter(s => C.has(s)), D = {}, n = q.length;
  await Promise.all([...Array(10)].map(async () => { let s; while (s = q.shift()) try { D[s] = (await lire(`klines?symbol=${encodeURIComponent(s + 'USDT')}&interval=1d&limit=42`)).map(x => [x[0] / 864e5, +x[7]]); } catch {} }));
  if (Object.keys(D).length < n * .9 || n < 60) throw Error('liste incomplète'); return { j: J, L: { ...vivantes(D, [...Array(11)].map((_, i) => J - 10 + i)), ...figees } };
}
if (typeof module !== 'undefined') module.exports = { CT, SIG, STU, pivots, veille, calcul, derive, pieges, ressac, baissier, mediane, vivantes, listes, court, FR, brut, frais, net, risque, taille };
