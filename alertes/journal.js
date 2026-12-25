// Historique réel : chaque call est noté à sa sortie, puis fermé avec les bougies de Binance. Rien n'est effacé. Même code dans l'app et le robot.
// J = {debut, h : dernière heure traitée, maj, trous : [[de, à]…], C : [calls]}. Le résultat ne dépend pas du nombre de passages : une heure manquée est rattrapée (10 jours au plus).
const JDEB = Date.UTC(2026, 11, 25, 3), JMAX = 235, jneuf = (t = JDEB) => ({ debut: t, h: t, maj: t, trous: [], C: [] });
// R = bougies de Binance à partir de l'heure d'entrée, la bougie en cours comprise
function jferme(c, R, now) {
  const H = 36e5, v = court(c), mx = duree(c);
  for (let i = 0; i < R.length; i++) { const [t, o, h, l, f] = R[i].map(Number); if (t < c.t || t + H > now) continue;
    if (v ? h >= c.sl : l <= c.sl) { c.x = v ? Math.max(o, c.sl) : Math.min(o, c.sl); c.w = 'SL'; } else if (v ? l <= c.tp : h >= c.tp) { c.x = c.tp; c.w = 'TP'; } else if (t + H >= c.t + mx * H) { c.x = f; c.w = mx + ' h'; }
    if (c.x) { c.t1 = t + H; return; } }
}
// Bougies d'une crypto à partir de l'heure t, si on les a déjà
const depuis = (x, t) => { const i = x?.t[0] <= t ? x.t.findIndex(y => y >= t) : -1; return i < 0 ? null : x.t.slice(i).map((y, k) => [y, x.o[i + k], x.h[i + k], x.l[i + k], x.c[i + k]]); };
// b = bougies closes, F = {crypto: prix d'ouverture de l'heure en cours}, notes(t) = lecture du Sonar à l'heure t, A = ses arbres, lire(chemin) = JSON de Binance
async function jnote(J0, b, F, { du, ok20, ok30, ok50, bas, med, notes, A, lire, now, pause }) {
  const H = 36e5, J = structuredClone(J0), fin = b.BTC.t.at(-1) + H; if (fin <= J.h) return J;
  J.A ??= []; for (const c of [...J.C, ...J.A]) if (!c.x) jferme(c, depuis(b[c.s], c.t) || await lire(`klines?symbol=${encodeURIComponent(c.s + 'USDT')}&interval=1h&startTime=${c.t}&limit=90`), now);
  if (fin - J.h > JMAX * H) { J.trous.push([J.h, fin - JMAX * H]); J.h = fin - JMAX * H; }
  const dep = (k, s) => { const c = J.C.findLast(c => c.k === k && c.s === s); return !c ? J.h : c.x ? Math.max(J.h, c.t1 - H) : Infinity; }, T = [], K = Object.keys(b);
  for (const s of K) { const x = b[s]; x.atr ??= atr24(x); T.push(...panics(s, x, med, dep('e', s), t => ok30(t, s)).map(r => ({ ...r, k: 'e' }))); if (x.c.length >= 400) T.push(...ressac(s, x, bas, dep('r', s), ok50)); }
  T.push(...pieges(b, K, s => dep('p', s), ok20, sAccord(notes)).T);
  for (let t = Math.ceil((J.h + 1) / (CT.s.pas * H)) * CT.s.pas * H; t <= fin; t += CT.s.pas * H) {
    const tous = [...J.C, ...T], ouv = c => c.t <= t && (!c.x || c.t1 > t), j0 = Math.floor(t / 864e5) * 864e5;
    T.push(...sPasse(t, notes(t), b, { g: n => mRaisons(A, n.y, n.d), nb: tous.filter(c => c.t >= j0 && c.t <= t).length, pris: s => tous.some(c => c.s === s && ouv(c)), dep: s => { const c = T.findLast(c => c.k === 's' && c.s === s); return c ? c.x ? c.t1 - H : Infinity : dep('s', s); } })); await pause?.();
  }
  const f = x => +x.toPrecision(8), g = x => +x.toPrecision(3), rang = r => du(r.t - H).indexOf(r.s);
  for (const r of T.sort((x, y) => x.t - y.t || RG[x.k] - RG[y.k] || (x.k === 'e' ? x.d - y.d : x.k === 's' ? Math.abs(y.z) - Math.abs(x.z) : 0) || rang(x) - rang(y))) {
    if (r.t === fin && F[r.s]) { const q = F[r.s] - r.e; r.e += q; r.sl += q; r.tp += q; }
    J.C.push({ k: r.k, s: r.s, t: r.t, e: f(r.e), sl: f(r.sl), tp: f(r.tp), n: now, ...(r.k === 's' ? { sd: r.sd, z: g(r.z), g: r.g, ...(r.q ? { q: 1 } : {}) } : r.k === 'p' ? { y: f(r.y), nb: r.nb } : r.k === 'r' ? { vx: g(r.vx), up: g(r.up) } : { mm: g(r.m), d: g(r.d) }), ...(r.x ? { x: f(r.x), w: r.w, t1: r.t1 } : {}) });
  }
  // un avis toutes les 4 h : le plus net, hors calls du Sonar en cours, sauf si un avis sur la même crypto est encore ouvert
  for (let t = Math.ceil((J.h + 1) / (AV.pas * H)) * AV.pas * H; t <= fin; t += AV.pas * H) {
    await pause?.(); const pris = c => c.t <= t && (!c.x || c.t1 > t), r = avisTous(notes(t).filter(n => !J.C.some(c => c.k === 's' && c.s === n.s && pris(c))), b, F, A)[0]; if (!r || J.A.some(a => a.s === r.s && pris(a))) continue;
    const c = { ...r, e: f(r.e), sl: f(r.sl), tp: f(r.tp), z: g(r.z), n: now }; jferme(c, depuis(b[r.s], t) || [], now); J.A.push(c);
  }
  const j1 = Math.floor(fin / 864e5); J.L ??= {}; for (let j = Math.max(j1 - 11, Math.floor(J0.h / 864e5)); j <= j1; j++) { const l = du(j * 864e5); if (l?.length === 50) J.L[j] ??= l; } for (const j in J.L) if (+j < j1 - 11) delete J.L[j]; // listes du jour, figées
  J.h = fin; J.maj = now; return J;
}
// Ordre des calls d'une même heure, et accord du Sonar : pas d'achat Piège sur une crypto qu'il voit baisser (sa dernière lecture, toutes les 4 h)
const RG = { e: 0, p: 1, r: 2, s: 3, a: 4, d: 5 }, sAccord = notes => (t, s) => !(notes(Math.floor(t / 144e5) * 144e5).find(n => n.s === s)?.d > CT.s.veto);
// Un seul compte qui suit tous les calls dans l'ordre. Le gain est compté à la fermeture et remis en jeu.
function jbilan(C, lv, MX = { a: AV.max, s: CT.s.max, e: CT.maxE, p: CT.maxP, r: CT.maxR }) {
  let V = 1, pic = 1, dd = 0, P = []; const eq = [], res = new Map(), sort = t => { for (const p of P.filter(p => p.c.x && p.c.t1 <= t).sort((a, b) => a.c.t1 - b.c.t1)) { const g = p.v * net(p.c); V += g; pic = Math.max(pic, V); dd = Math.min(dd, V / pic - 1); eq.push([p.c.t1, V]); res.get(p.c).g = g; P.splice(P.indexOf(p), 1); } };
  for (const c of C) { sort(c.t); if (P.some(p => p.c.s === c.s) || P.filter(p => p.c.k === c.k).length >= MX[c.k]) continue; const z = taille(c, V, P.reduce((a, p) => a + p.m, 0), lv, P.reduce((a, p) => a + p.v * risque(p.c), 0)); if (z) { P.push({ c, v: z.v, m: z.m }); res.set(c, { v: z.v, m: z.m, lx: z.lx }); } }
  sort(Infinity); return { x: V, dd, eq, res };
}
if (typeof module !== 'undefined') { Object.assign(globalThis, require('./ecl.js'), require('./ct.js'), require('./sonar.js')); module.exports = { JDEB, RG, sAccord, jneuf, jferme, jnote, jbilan }; }
