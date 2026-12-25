// Historique réel : chaque call est noté à sa sortie, puis fermé avec les bougies de Binance. Rien n'est effacé. Même code dans l'app et le robot.
// J = {debut, h : dernière heure traitée, maj, trous : [[de, à]…], C : [calls]}. Le résultat ne dépend pas du nombre de passages : une heure manquée est rattrapée (10 jours au plus).
const JDEB = Date.UTC(2026, 11, 25), JAV = Date.UTC(2026, 11, 25, 5), /* premier avis noté après cette heure */ JMAX = 235, jneuf = (t = JDEB) => ({ debut: t, h: t, maj: t, trous: [], C: [] });
// R = bougies de Binance à partir de l'heure d'entrée, la bougie en cours comprise
function jferme(c, R, now) {
  const H = 36e5, v = court(c), mx = { a: AV.mx, d: CT.mx, r: CT.r.mx, p: CT.p.mx, e: EC.mx }[c.k];
  for (let i = 0; i < R.length; i++) { const [t, o, h, l, f] = R[i].map(Number); if (t < c.t || t + H > now) continue;
    if (v ? h >= c.sl : l <= c.sl) { c.x = v ? Math.max(o, c.sl) : Math.min(o, c.sl); c.w = 'SL'; } else if (v ? l <= c.tp : h >= c.tp) { c.x = c.tp; c.w = 'TP'; } else if (t + H >= c.t + mx * H) { c.x = c.k === 'd' && R[i + 1] ? +R[i + 1][1] : f; c.w = mx + ' h'; }
    if (c.x) { c.t1 = t + H; return; } }
}
// b = bougies closes, F = {crypto: prix d'ouverture de l'heure en cours}, lire(chemin) = JSON de Binance
async function jnote(J0, b, F, { du, ok20, ok30, ok50, bas, med, G, lire, now }) {
  const H = 36e5, J = structuredClone(J0), fin = b.BTC.t.at(-1) + H; if (fin <= J.h) return J;
  J.A ??= []; for (const c of [...J.C, ...J.A]) if (!c.x) jferme(c, await lire(`klines?symbol=${encodeURIComponent(c.s + 'USDT')}&interval=1h&startTime=${c.t}&limit=60`), now);
  if (fin - J.h > JMAX * H) { J.trous.push([J.h, fin - JMAX * H]); J.h = fin - JMAX * H; }
  const dep = (k, s) => { const c = J.C.findLast(c => c.k === k && c.s === s); return !c ? J.h : c.x ? Math.max(J.h, c.t1 - H) : Infinity; }, T = [], K = Object.keys(b);
  for (const s of K) { const x = b[s]; x.atr ??= atr24(x); T.push(...panics(s, x, med, dep('e', s), t => ok30(t, s)).map(r => ({ ...r, k: 'e' }))); if (G.has(s) && x.c.length >= 780) T.push(...derive(s, x, dep('d', s), t => ok20(t, s))); if (x.c.length >= 400) T.push(...ressac(s, x, bas, dep('r', s), ok50)); }
  T.push(...pieges(b, K.filter(s => G.has(s)), s => dep('p', s), ok20).T);
  const RG = { e: 0, p: 1, r: 2, d: 3 }, f = x => +x.toPrecision(8), g = x => +x.toPrecision(3), rang = r => du(r.t - H).indexOf(r.s);
  for (const r of T.sort((x, y) => x.t - y.t || RG[x.k] - RG[y.k] || (x.k === 'e' ? x.d - y.d : 0) || rang(x) - rang(y))) {
    if (r.t === fin && F[r.s]) { const q = F[r.s] - r.e; r.e += q; r.sl += q; r.tp += q; }
    if (r.k === 'd' && r.w === '48 h' && r.t1 === fin && F[r.s]) r.x = F[r.s];
    J.C.push({ k: r.k, s: r.s, t: r.t, e: f(r.e), sl: f(r.sl), tp: f(r.tp), n: now, ...(r.k === 'd' ? { sig: r.sig, rk: g(r.rk) } : r.k === 'p' ? { y: f(r.y), nb: r.nb } : r.k === 'r' ? { vx: g(r.vx), up: g(r.up) } : { mm: g(r.m), d: g(r.d) }), ...(r.x ? { x: f(r.x), w: r.w, t1: r.t1 } : {}) });
  }
  // un avis toutes les 6 h : le plus net, sauf si un avis sur la même crypto est encore ouvert
  const bm = avisBtc(b.BTC), P = new Map(); for (let t = Math.ceil((Math.max(J.h, JAV) + 1) / (6 * H)) * 6 * H; t <= fin; t += 6 * H) {
    const r = avisTous(b, F, du(t - H).slice(0, 20), t, bm, med, bas, P)[0]; if (!r || J.A.some(a => a.s === r.s && (!a.x || a.t1 > t))) continue;
    const c = { ...r, e: f(r.e), sl: f(r.sl), tp: f(r.tp), z: g(r.z), n: now }, x = b[r.s], R = []; for (let i = Math.max(0, x.t.length - (fin - t) / H - 2); i < x.t.length; i++) if (x.t[i] >= t) R.push([x.t[i], x.o[i], x.h[i], x.l[i], x.c[i]]); jferme(c, R, now); J.A.push(c);
  }
  const j1 = Math.floor(fin / 864e5); J.L ??= {}; for (let j = Math.max(j1 - 11, Math.floor(J0.h / 864e5)); j <= j1; j++) { const l = du(j * 864e5); if (l?.length === 50) J.L[j] ??= l; } for (const j in J.L) if (+j < j1 - 11) delete J.L[j]; // listes du jour, figées
  J.h = fin; J.maj = now; return J;
}
// Un seul compte qui suit tous les calls dans l'ordre. Le gain est compté à la fermeture et remis en jeu.
function jbilan(C, lv, MX = { a: AV.max, d: CT.maxD, e: CT.maxE, p: CT.maxP, r: CT.maxR }) {
  let V = 1, pic = 1, dd = 0, P = []; const eq = [], res = new Map(), sort = t => { for (const p of P.filter(p => p.c.x && p.c.t1 <= t).sort((a, b) => a.c.t1 - b.c.t1)) { const g = p.v * net(p.c); V += g; pic = Math.max(pic, V); dd = Math.min(dd, V / pic - 1); eq.push([p.c.t1, V]); res.get(p.c).g = g; P.splice(P.indexOf(p), 1); } };
  for (const c of C) { sort(c.t); if (P.some(p => p.c.s === c.s) || P.filter(p => p.c.k === c.k).length >= MX[c.k]) continue; const z = taille(c, V, P.reduce((a, p) => a + p.m, 0), lv); if (z) { P.push({ c, v: z.v, m: z.m }); res.set(c, { v: z.v, m: z.m, lx: z.lx }); } }
  sort(Infinity); return { x: V, dd, eq, res };
}
if (typeof module !== 'undefined') { const E = require('./ecl.js'), C = require('./ct.js'), A = require('./avis.js'); Object.assign(globalThis, { ...A, court: C.court, EC: E.EC, atr24: E.atr24, panics: E.panics, CT: C.CT, derive: C.derive, pieges: C.pieges, ressac: C.ressac, net: C.net, taille: C.taille }); module.exports = { JDEB, jneuf, jferme, jnote, jbilan }; }
