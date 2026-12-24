// Éclair : achat des paniques. Même code au test et dans l'app. Bougies de 1 h closes.
const EC = { x: .2, mk: -.1, sl: 5, tp: 2, mx: 24, cost: .0015, max: 6, part: .6, lv: { p: [.04, 1], n: [.05, 2], f: [.08, 3] } };
// Taille d'un trade : risque fixe jusqu'au SL, levier limité pour que la liquidation reste derrière le SL, marge prise dans les euros libres.
const ecSize = (q, total, free, [risk, lev]) => { const lx = Math.max(1, Math.min(lev, Math.floor(1 / (q + .06)))), v = Math.min(total * risk / q, Math.max(0, free) * lx); return v < total * .03 ? null : { v, lx, m: v / lx }; };
// b = {t,o,h,l,c,atr}, med(t) = variation médiane du marché sur 24 h à la clôture de la bougie t
function atr24(b) { const n = b.c.length, a = new Float64Array(n); let A = b.h[0] - b.l[0]; for (let i = 0; i < n; i++) { const p = i ? b.c[i - 1] : b.o[0]; A += (Math.max(b.h[i], p) - Math.min(b.l[i], p) - A) / 24; a[i] = A; } return a; }
function panics(s, b, med, from, ok = () => true) {
  const T = [], n = b.c.length, H = 36e5; let free = 0;
  for (let i = 25; i < n; i++) {
    const t = b.t[i]; if (t < from || i < free || t - b.t[i - 24] !== 24 * H || !ok(t)) continue;
    if (!(b.c[i] / b.c[i - 24] - 1 < -EC.x && b.c[i - 1] / b.c[i - 25] - 1 >= -EC.x) || !(med(t) < EC.mk)) continue;
    const e = i + 1 < n ? b.o[i + 1] : b.c[i], a = b.atr[i], r = { s, t: t + H, e, sl: e - EC.sl * a, tp: e + EC.tp * a, m: med(t), d: b.c[i] / b.c[i - 24] - 1 };
    for (let u = i + 1; u < n; u++) { if (b.l[u] <= r.sl) { r.x = Math.min(b.o[u], r.sl); r.w = 'SL'; } else if (b.h[u] >= r.tp) { r.x = r.tp; r.w = 'TP'; } else if (u === i + EC.mx) { r.x = b.c[u]; r.w = '24 h'; } if (r.x) { r.t1 = b.t[u] + H; free = u; break; } }
    T.push(r); if (!r.x) break;
  }
  return T;
}
const ecNet = r => r.x / r.e - 1 - 2 * EC.cost;
if (typeof module !== 'undefined') module.exports = { EC, ecSize, atr24, panics, ecNet };
