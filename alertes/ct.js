// Moteur court terme : même code dans l'app, dans le test et dans le robot. Bougies de 1 h closes.
const CT = { sl: 3, tp: 9, mx: 48, rk: .7, cost: .0008, fin: .00005, maxD: 8, maxE: 6, plein: .9, lv: { p: [.0025, .03, 1], n: [.005, .05, 2], f: [.0075, .08, 3] } };
const lisse = (x, a) => { const o = new Float64Array(x.length); let p = x[0]; for (let i = 0; i < x.length; i++) o[i] = p = i ? p + a * (x[i] - p) : x[0]; return o; };
const glisse = (x, n, m) => { const o = new Float64Array(x.length).fill(NaN), q = []; for (let i = 0; i < x.length; i++) { while (q.length && m * x[q.at(-1)] <= m * x[i]) q.pop(); q.push(i); if (q[0] <= i - n) q.shift(); if (i >= n - 1) o[i] = x[q[0]]; } return o; };
// médiane glissante par liste triée
function med720(x, n = 720) { const o = new Float64Array(x.length).fill(NaN), a = [], pos = v => { let l = 0, h = a.length; while (l < h) { const m = l + h >> 1; a[m] < v ? l = m + 1 : h = m; } return l; }; for (let i = 0; i < x.length; i++) { a.splice(pos(x[i]), 0, x[i]); if (i >= n) a.splice(pos(x[i - n]), 1); if (i >= n - 1) o[i] = (a[n - 1 >> 1] + a[n >> 1]) / 2; } return o; }
// Quatre signaux de baisse connus : Ichimoku, Supertrend, UT Bot, cassure de 72 h
const SIG = { ichi: 'Ichimoku', sup: 'Supertrend', ut: 'UT Bot', don: 'Cassure de 3 jours' };
function calcul({ o, h, l, c }) {
  const n = c.length, tr = new Float64Array(n), up = new Float64Array(n), dn = new Float64Array(n);
  for (let i = 0; i < n; i++) { const p = i ? c[i - 1] : o[0], d = i ? c[i] - c[i - 1] : 0; tr[i] = Math.max(h[i], p) - Math.min(l[i], p); up[i] = Math.max(d, 0); dn[i] = Math.max(-d, 0); }
  const a = lisse(tr, 1 / 14), a10 = lisse(tr, 1 / 10), e200 = lisse(c, 2 / 201), u = lisse(up, 1 / 14), w = lisse(dn, 1 / 14), pct = a.map((x, i) => x / c[i]), md = med720(pct), rk = pct.map((x, i) => x / md[i]);
  const mid = k => { const H = glisse(h, k, 1), L = glisse(l, k, -1); return H.map((x, i) => (x + L[i]) / 2); }, t9 = mid(9), k26 = mid(26), m52 = mid(52), l72 = glisse(l, 72, -1), S = {}; for (const k in SIG) S[k] = new Uint8Array(n);
  let d = 1, U = 0, L = 0, ts = 0, ud = 0;
  for (let i = 1; i < n; i++) {
    const b = (h[i] + l[i]) / 2, x = b + 3 * a10[i], y = b - 3 * a10[i], nd = c[i] > U ? 1 : c[i] < L ? -1 : d; U = x < U || c[i - 1] > U ? x : U; L = y > L || c[i - 1] < L ? y : L; if (nd < 0 && d > 0) S.sup[i] = 1; d = nd;
    const z = 3 * a10[i], p = ts; ts = c[i] > p && c[i - 1] > p ? Math.max(p, c[i] - z) : c[i] < p && c[i - 1] < p ? Math.min(p, c[i] + z) : c[i] > p ? c[i] - z : c[i] + z; const nu = c[i] > ts ? 1 : -1; if (nu < 0 && ud !== nu) S.ut[i] = 1; ud = nu;
    if (c[i] < l72[i - 1] && c[i - 1] >= l72[i - 2]) S.don[i] = 1;
    if (i >= 78 && -t9[i] > -k26[i] && -t9[i - 1] <= -k26[i - 1] && c[i] < (t9[i - 26] + k26[i - 26]) / 2 && c[i] < m52[i - 26] && 100 - 100 / (1 + u[i] / (w[i] || 1e-12)) < 50) S.ichi[i] = 1;
  }
  return { a, rk, e200, S };
}
// Dérive : vend quand un signal de baisse sort sur une crypto calme et sous sa moyenne de 200 h
function derive(s, b, from = 0, ok = () => true) {
  const { a, rk, e200, S } = b.k ??= calcul(b), { o, h, l, c, t } = b, n = c.length, T = [], H = 36e5;
  for (let i = 250; i < n; i++) {
    const w = Object.keys(SIG).filter(k => S[k][i]); if (!w.length || t[i] < from || !(rk[i] < CT.rk) || c[i] > e200[i] || !ok(t[i])) continue;
    const e = i + 1 < n ? o[i + 1] : c[i], r = { k: 'd', s, t: t[i] + H, e, sl: e + CT.sl * a[i], tp: e - CT.tp * a[i], sig: w, rk: rk[i] }; let u = i + 1;
    for (; u < n; u++) { if (h[u] >= r.sl) { r.x = Math.max(o[u], r.sl); r.w = 'SL'; } else if (l[u] <= r.tp) { r.x = r.tp; r.w = 'TP'; } else if (u - i >= CT.mx) { r.x = u + 1 < n ? o[u + 1] : c[u]; r.w = '48 h'; } if (r.x) { r.t1 = t[u] + H; break; } }
    T.push(r); if (!r.x) break; i = u;
  }
  return T;
}
const brut = r => r.k === 'd' ? 1 - r.x / r.e : r.x / r.e - 1, frais = r => r.k === 'd' ? 2 * CT.cost + CT.fin * (r.t1 - r.t) / 36e5 / 8 : .003, net = r => brut(r) - frais(r), risque = r => Math.abs(r.sl / r.e - 1);
// Taille : perte fixée d'avance au SL, levier limité pour que la liquidation reste derrière le SL
function taille(r, total, engage, lv) { const [d, e, L] = CT.lv[lv], q = risque(r), lx = Math.max(1, Math.min(L, Math.floor(1 / (q + .06)))), v = Math.min(total * (r.k === 'd' ? d : e) / q, Math.max(0, total * CT.plein - engage) * lx); return v < total * .03 ? null : { v, lx, m: v / lx, perte: v * (q + frais({ ...r, t1: r.t + 24 * 36e5 })), gain: v * (Math.abs(r.tp / r.e - 1) - frais({ ...r, t1: r.t + 24 * 36e5 })) }; }
if (typeof module !== 'undefined') module.exports = { CT, SIG, calcul, derive, brut, frais, net, risque, taille };
