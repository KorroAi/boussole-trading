// Moteur court terme : même code dans l'app, dans le test et dans le robot. Bougies de 1 h closes.
const CT = {
  plein: .9, maxE: 16, maxP: 14, maxR: 6, // marge engagée au plus, et trades ouverts au plus par stratégie
  s: { pas: 8, n: 5, min: .45, sl: 4, tp: 12, mx: 72, mini: 0, max: 20, val: 8, veto: .1, cost: .001, fin: .00005 }, // Sonar : voir sonar.js
  p: { rk: 1.3, mk: -2, n: 8, sl: 3, tp: 3, mx: 24, cost: .00125, fin: .0001 },
  r: { v: 5, sl: 5, tp: 5, mx: 48, cost: .001, fin: .00005 },
  // Mises, en part du capital perdue quand le SL est touché : s vente du Sonar, l achat du Sonar, call faible ajouté avant le 25 décembre 2026 à midi (q), et avis, r Ressac, p Piège, e Éclair. L = levier maximum.
  // max = perte si tous les SL sautent ensemble, pos = taille d'une position. Réduites le 25 décembre 2026, après sept contrôles indépendants : ce qui n'est pas prouvé seul a une demi-mise.
  lv: Object.fromEntries([['p', 1, .5], ['n', 2, 1], ['f', 3, 1.5]].map(([k, L, x]) => [k, { L, s: .005 * x, l: .0025 * x, r: .0075 * x, p: .015 * x, e: .01 * x, max: .15 * x, pos: .5 * x }]))
};
// Poche Extrême : un compte à part, avec les mises du mode Normal multipliées par 8. a = simple avis, gardé à la petite mise du Normal. Tout peut être perdu.
CT.lv.x = { L: 2, s: .04, l: .02, r: .06, p: .12, e: .08, a: .0025, max: .9, pos: 4 };
const lisse = (x, a) => { const o = new Float64Array(x.length); let p = x[0]; for (let i = 0; i < x.length; i++) o[i] = p = i ? p + a * (x[i] - p) : x[0]; return o; };
const glisse = (x, n, m) => { const o = new Float64Array(x.length).fill(NaN), q = []; for (let i = 0; i < x.length; i++) { while (q.length && m * x[q.at(-1)] <= m * x[i]) q.pop(); q.push(i); if (q[0] <= i - n) q.shift(); if (i >= n - 1) o[i] = x[q[0]]; } return o; };
// médiane glissante par liste triée
function med720(x, n = 720) { const o = new Float64Array(x.length).fill(NaN), a = [], pos = v => { let l = 0, h = a.length; while (l < h) { const m = l + h >> 1; a[m] < v ? l = m + 1 : h = m; } return l; }; for (let i = 0; i < x.length; i++) { a.splice(pos(x[i]), 0, x[i]); if (i >= n) a.splice(pos(x[i - n]), 1); if (i >= n - 1) o[i] = (a[n - 1 >> 1] + a[n >> 1]) / 2; } return o; }
// Noms des anciens signaux de Dérive, retirée le 25 décembre 2026 : pour relire les trades déjà pris
const SIG = { ichi: 'Ichimoku', sup: 'Supertrend', ut: 'UT Bot', don: 'Cassure de 3 jours' }, STU = { creux: 'grand creux cassé', serre: 'sortie d\'un range serré', j1: 'plus bas de 24 h cassé', veille: 'plus bas d\'hier cassé', vide: 'retour dans un vide', aval: 'avalement baissier', choch: 'changement de structure', dsom: 'double sommet', tri: 'triangle cassé' };
// Derniers sommets et creux confirmés : k bougies plus basses de chaque côté
function pivots(h, l, k, m = 3) { const n = h.length, X = [[], []].map(() => Array.from({ length: m }, () => new Float64Array(n).fill(NaN))), v = [Array(m).fill(NaN), Array(m).fill(NaN)]; for (let i = 0; i < n; i++) { const j = i - k; if (j >= k) { let u = true, d = true; for (let q = 1; q <= k; q++) { if (h[j] < h[j - q] || h[j] <= h[j + q]) u = false; if (l[j] > l[j - q] || l[j] >= l[j + q]) d = false; } if (u) v[0] = [h[j], ...v[0].slice(0, m - 1)]; if (d) v[1] = [l[j], ...v[1].slice(0, m - 1)]; } for (let q = 0; q < m; q++) { X[0][q][i] = v[0][q]; X[1][q][i] = v[1][q]; } } return X; }
// Plus haut et plus bas du jour précédent (jours UTC)
function veille(t, h, l) { const n = t.length, H = new Float64Array(n).fill(NaN), L = new Float64Array(n).fill(NaN); let d = null, a = NaN, b = NaN, x = NaN, y = NaN; for (let i = 0; i < n; i++) { const j = Math.floor(t[i] / 864e5); if (j !== d) { x = a; y = b; a = h[i]; b = l[i]; d = j; } else { a = Math.max(a, h[i]); b = Math.min(b, l[i]); } H[i] = x; L[i] = y; } return [H, L]; }
// Séries communes : amplitude moyenne (ATR), amplitude comparée à la normale du mois, moyenne de 200 h
function calcul(b) {
  const { o, h, l, c } = b, n = c.length, tr = new Float64Array(n); for (let i = 0; i < n; i++) { const p = i ? c[i - 1] : o[0]; tr[i] = Math.max(h[i], p) - Math.min(l[i], p); }
  const a = lisse(tr, 1 / 14), pct = a.map((x, i) => x / c[i]), md = med720(pct); return { a, rk: pct.map((x, i) => x / md[i]), e200: lisse(c, 2 / 201) };
}
// Piège : le marché chute, une crypto agitée casse le plus bas d'hier puis repasse au-dessus, et au moins 8 cryptos font pareil en 6 h
function pieges(B, L, from = 0, ok = () => true, oui = () => true) { // oui(heure, crypto) : l'accord du Sonar
  const H = 36e5, P = CT.p, V = new Map(), N = new Map(), X = {}, T = [];
  for (const s of L) { const b = B[s]; if (!b || b.c.length < 30) continue; const k = b.k ??= calcul(b), [, y] = veille(b.t, b.h, b.l), n = b.c.length, p = new Uint8Array(n); for (let i = 24; i < n; i++) { const t = b.t[i]; if (!ok(t, s)) continue; let v = V.get(t); if (!v) V.set(t, v = []); v.push((b.c[i] - b.c[i - 24]) / k.a[i]); if (b.c[i] > y[i] && b.c[i - 1] <= y[i] && [1, 2, 3].some(q => b.c[i - q] < y[i - q])) { p[i] = 1; N.set(t, (N.get(t) || 0) + 1); } } X[s] = { p, y }; }
  const med = t => { let v = V.get(t); if (Array.isArray(v)) { v.sort((x, y) => x - y); const n = v.length; V.set(t, v = (v[n - 1 >> 1] + v[n >> 1]) / 2); } return v; }, nb = t => { let n = 0; for (let q = 0; q < 6; q++) n += N.get(t - q * H) || 0; return n; };
  for (const s in X) { const d0 = typeof from === 'function' ? from(s) : from, b = B[s], { a, rk } = b.k, { p, y } = X[s], { o, h, l, c, t } = b, n = c.length;
    for (let i = 250; i < n; i++) {
      if (!p[i] || t[i] < d0 || !(rk[i] > P.rk) || !(med(t[i]) < P.mk) || nb(t[i]) < P.n || !oui(t[i] + H, s)) continue;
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
// DUR : durée maximale en heures. Un trade garde la sienne (mx) si elle a changé depuis
const DUR = { s: CT.s.mx, r: CT.r.mx, p: CT.p.mx, e: 48, a: 48, d: 48 }, duree = r => r.mx || DUR[r.k], FR = { s: [CT.s.cost, CT.s.fin], r: [CT.r.cost, CT.r.fin], p: [CT.p.cost, CT.p.fin], e: [.0015, .0001], a: [.001, .00005], d: [.0008, .00005] };
const court = r => r.k === 'd' || r.k === 'r' || r.sd < 0, brut = r => court(r) ? 1 - r.x / r.e : r.x / r.e - 1, frais = r => 2 * FR[r.k][0] + (r.fi ?? FR[r.k][1] * (r.t1 - r.t) / 36e5 / 8), net = r => brut(r) - frais(r), risque = r => Math.abs(r.sl / r.e - 1);
// Taille : perte fixée d'avance au SL, levier limité pour que la liquidation reste derrière le SL. engage = marge déjà prise, ouvert = perte si tous les SL en cours sautent
function taille(r, total, engage, lv, ouvert = 0) {
  const z = CT.lv[lv], q = risque(r), lx = Math.max(1, Math.min(z.L, Math.floor(1 / (q + .06)))), mise = r.k === 's' && r.sd < 0 && !r.q ? z.s : r.k === 's' ? z.l : z[r.k] ?? z.l;
  const v = Math.min(total * mise / q, total * z.pos, Math.max(0, total * CT.plein - engage) * lx, Math.max(0, total * z.max - ouvert) / q), f = frais({ ...r, t1: r.t + 24 * 36e5 });
  return !(v > 0) || v < total * (r.k === 'a' || r.k === 's' ? .003 : .01) ? null : { v, lx, m: v / lx, perte: v * (q + f), gain: v * (Math.abs(r.tp / r.e - 1) - f) };
}
// Listes des 11 derniers jours. Toutes les cryptos sont lues, pour que le résultat soit le même partout et à toute heure. figees : listes déjà notées dans l'historique
async function listes(lire, contrats, now = Date.now(), figees = {}) {
  const J = Math.floor(now / 864e5), C = new Set(contrats), q = (await lire('ticker/24hr?type=MINI')).filter(x => x.symbol.endsWith('USDT') && C.has(x.symbol.slice(0, -4))).map(x => x.symbol.slice(0, -4)), D = {}; if (q.length < 60) throw Error('liste incomplète');
  await Promise.all([...Array(16)].map(async () => { let s; while (s = q.shift()) for (let k = 0; ; k++) try { D[s] = (await lire(`klines?symbol=${encodeURIComponent(s + 'USDT')}&interval=1d&limit=42`)).map(x => [x[0] / 864e5, +x[7]]); break; } catch (e) { if (e.message === '400') break; if (k > 1) throw e; } }));
  return { j: J, L: { ...vivantes(D, [...Array(11)].map((_, i) => J - 10 + i)), ...figees } };
}
if (typeof module !== 'undefined') module.exports = { CT, SIG, STU, DUR, duree, pivots, veille, calcul, pieges, ressac, baissier, mediane, vivantes, listes, court, FR, brut, frais, net, risque, taille };
