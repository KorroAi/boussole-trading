// Modèle : compare les 50 cryptos entre elles à la clôture d'une bougie de 1 h. Même code à l'entraînement, au test, dans l'app et dans le robot.
const MT = (() => { const o = []; for (const k of [1, 2, 4, 8, 12, 24, 48, 72, 120, 168, 336, 700]) o.push('r' + k); o.push('v24', 'v72', 'v168', 'v700', 'vr1', 'vr2', 'z4', 'z24', 'z72', 'z168'); for (const k of [24, 72, 168, 700]) o.push('pos' + k, 'dh' + k, 'dl' + k); o.push('rg4', 'rg24', 'clv', 'clv24', 'q1', 'q4', 'q24', 'q168', 'sv24', 'sv168', 'mx24', 'mn24', 'mx168', 'mn168', 'sk24', 'sk168', 'be168', 'co168', 'be700', 'co700', 'rs4', 'rs24', 'rs72', 'rs168'); return o; })();
const MG = ['b1', 'b4', 'b24', 'b72', 'b168', 'b700', 'm1', 'm4', 'm24', 'm72', 'm168', 'm700', 'bv24', 'bv168', 'disp', 'br', 'br7', 'mrg', 'bm50', 'bm200', 'hr', 'dw'], MI = Object.fromEntries(MT.map((k, i) => [k, i]));
// Préparation d'une crypto : rendements par bougie et rendement du bitcoin à la même heure
function mPrep(b, btc) {
  const n = b.c.length, r = new Float64Array(n), rb = new Float64Array(n), g = new Float64Array(n), k = new Float64Array(n), ib = btc.ib ??= new Map([...btc.t].map((t, i) => [t, i]));
  for (let i = 0; i < n; i++) { const x = b.h[i] - b.l[i]; g[i] = x / b.c[i]; k[i] = x > 0 ? (2 * b.c[i] - b.h[i] - b.l[i]) / x : 0; if (i) { r[i] = Math.log(b.c[i] / b.c[i - 1]); const j = ib.get(b.t[i]), p = ib.get(b.t[i - 1]); rb[i] = j != null && p != null ? Math.log(btc.c[j] / btc.c[p]) : 0; } }
  return b.m = { r, rb, g, k };
}
// Les traits d'une crypto à la bougie i (il faut 700 bougies avant, sans long trou)
function mTraits(b, i) {
  if (i < 700 || b.t[i] - b.t[i - 700] > 724 * 36e5) return null; const { c, h, l, v } = b, { r, rb, g, k } = b.m, F = new Float64Array(MT.length), R = q => Math.log(c[i] / c[i - q]); let p = 0;
  for (const q of [1, 2, 4, 8, 12, 24, 48, 72, 120, 168, 336, 700]) F[p++] = R(q);
  let s1 = 0, s2 = 0, s3 = 0, b1 = 0, b2 = 0, x = 0, vo = 0, sv = 0, G = 0, K = 0, H = -1 / 0, L = 1 / 0, mx = -1 / 0, mn = 1 / 0; const W = {};
  for (let q = 1; q <= 700; q++) {
    const j = i - q + 1, a = r[j], z = rb[j]; s1 += a; s2 += a * a; s3 += a * a * a; b1 += z; b2 += z * z; x += a * z; vo += v[j]; sv += a > 0 ? v[j] : a < 0 ? -v[j] : 0; G += g[j]; K += k[j]; if (h[j] > H) H = h[j]; if (l[j] < L) L = l[j]; if (a > mx) mx = a; if (a < mn) mn = a;
    if (q === 1 || q === 4 || q === 24 || q === 72 || q === 168 || q === 700) { const m = s1 / q, V = s2 / q - m * m, B = b2 / q - b1 / q * b1 / q, C = x / q - m * b1 / q; W[q] = { v: Math.sqrt(Math.max(0, V) * q / Math.max(1, q - 1)), sk: V > 0 ? (s3 / q - 3 * m * s2 / q + 2 * m * m * m) / V ** 1.5 : 0, be: B > 0 ? C / B : 0, co: B > 0 && V > 0 ? C / Math.sqrt(B * V) : 0, vo: vo / q, sv: vo > 0 ? sv / vo : 0, G: G / q, K: K / q, H, L, mx, mn }; }
  }
  const { 1: A, 4: Q, 24: J, 72: T, 168: S, 700: M } = W, lg = (y, z) => Math.log(Math.max(y, 1e-9) / Math.max(z, 1e-9)); F[p++] = J.v; F[p++] = T.v; F[p++] = S.v; F[p++] = M.v; F[p++] = J.v / S.v; F[p++] = S.v / M.v; for (const q of [4, 24, 72, 168]) F[p++] = R(q) / (S.v * Math.sqrt(q));
  for (const w of [J, T, S, M]) { F[p++] = w.H > w.L ? (c[i] - w.L) / (w.H - w.L) : .5; F[p++] = c[i] / w.H - 1; F[p++] = c[i] / w.L - 1; }
  F[p++] = Q.G; F[p++] = J.G; F[p++] = k[i]; F[p++] = J.K; F[p++] = lg(A.vo, T.vo); F[p++] = lg(Q.vo, S.vo); F[p++] = lg(J.vo, S.vo); F[p++] = lg(S.vo, M.vo); F[p++] = J.sv; F[p++] = S.sv; F[p++] = J.mx; F[p++] = J.mn; F[p++] = S.mx; F[p++] = S.mn; F[p++] = J.sk; F[p++] = S.sk; F[p++] = S.be; F[p++] = S.co; F[p++] = M.be; F[p++] = M.co;
  let q = 1, z = 0; for (const w of [4, 24, 72, 168]) { for (; q <= w; q++) z += rb[i - q + 1]; F[p++] = R(w) - M.be * z; }
  for (const y of F) if (!Number.isFinite(y)) return null; return F;
}
const mMed = a => { const x = Float64Array.from(a).sort(), n = x.length; return (x[n - 1 >> 1] + x[n >> 1]) / 2; };
// Rang de chaque valeur parmi les cryptos du moment, de -0,5 (la plus basse) à +0,5 (la plus haute)
function mRang(a) { const n = a.length, o = [...a.keys()].sort((x, y) => a[x] - a[y]), R = new Float64Array(n); for (let i = 0; i < n;) { let j = i; while (j + 1 < n && a[o[j + 1]] === a[o[i]]) j++; for (let k = i; k <= j; k++) R[o[k]] = n > 1 ? (i + j) / 2 / (n - 1) - .5 : 0; i = j + 1; } return R; }
// Toutes les lignes d'une heure : t = clôture (ms), L = liste du jour, B = bougies, J = clôtures journalières du bitcoin {jour: prix}
function mLignes(t, L, B, J, ix) {
  const H = 36e5, X = [], N = [], btc = B.BTC, ib = btc.ib ??= new Map([...btc.t].map((x, i) => [x, i])), i0 = ib.get(t - H); if (i0 == null || i0 < 700) return null;
  for (const s of L) { const b = B[s]; if (!b) continue; const m = b.ib ??= new Map([...b.t].map((x, i) => [x, i])), i = m.get(t - H); if (i == null) continue; b.m || mPrep(b, btc); const F = mTraits(b, i); if (F) { X.push(F); N.push([s, i]); } }
  if (X.length < 20) return null; btc.m || mPrep(btc, btc); const f = k => X.map(x => x[MI[k]]), bt = mTraits(btc, i0), d = Math.floor(t / 864e5), my = n => { let s = 0; for (let q = 1; q <= n; q++) { const y = J[d - q]; if (!(y > 0)) return NaN; s += y; } return s / n; }, r24 = f('r24'), m = r24.reduce((a, x) => a + x, 0) / r24.length;
  const g = [...['r1', 'r4', 'r24', 'r72', 'r168', 'r700'].map(k => bt[MI[k]]), ...['r1', 'r4', 'r24', 'r72', 'r168', 'r700'].map(k => mMed(f(k))), bt[MI.v24], bt[MI.v168], Math.sqrt(r24.reduce((a, x) => a + (x - m) ** 2, 0) / r24.length), r24.filter(x => x > 0).length / r24.length, f('r168').filter(x => x > 0).length / r24.length, mMed(f('rg24')), btc.c[i0] / my(50) - 1, btc.c[i0] / my(200) - 1, Math.floor(t / H) % 24, (d + 3) % 7]; if (g.some(x => !Number.isFinite(x))) return null;
  const K = MT.length, R = MT.map((_, k) => mRang(X.map(x => x[k]))), Y = X.map((x, q) => { const y = new Float32Array(2 * K + g.length); y.set(x); for (let k = 0; k < K; k++) y[K + k] = R[k][q]; y.set(g, 2 * K); return y; }); return { N, Y, g };
}
const mNoms = [...MT, ...MT.map(k => 'R_' + k), ...MG.map(k => 'M_' + k)];
// Les huit modèles (quatre pour la vente, quatre pour l'achat), lus une seule fois
function mArbres(j) { const b = (x, T) => { const s = atob(x), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return new T(u.buffer); }, f = L => L.map(([n, v, q, l, r, z, w]) => ({ n: b(n, Uint8Array), v: b(v, Uint8Array), q: b(q, Uint16Array), l: b(l, Int8Array), r: b(r, Int8Array), z: b(z, Int16Array), w: b(w, Int16Array) })), S = []; for (const k in j.s) S[k] = Float32Array.from(j.s[k]); return { e: j.e, s: S, v: f(j.v), a: f(j.a) }; }
// Note d'une crypto : gain attendu à la vente moins gain attendu à l'achat, en nombre de SL. Positive : plutôt short. C reçoit le poids de chaque trait
function mNote(A, x, C) {
  const un = (G, sg) => { let t = 0; const q = sg / G.length / A.e; for (const m of G) { let o = 0, w = 0; for (const nl of m.n) { let i = nl > 1 ? 0 : -1, p = m.z[o]; while (i >= 0) { const j = o + i, f = m.v[j], n = x[f] <= A.s[f][m.q[j]] ? m.l[j] : m.r[j]; if (C) { const y = n >= 0 ? m.z[o + n] : m.w[w - n - 1]; C[f] += (y - p) * q; p = y; } i = n; } t += m.w[w - i - 1]; o += nl - 1; w += nl; } } return t * q; };
  return un(A.v, 1) + un(A.a, -1);
}
// Familles de traits, pour dire ce qui pèse dans la note
const MF = mNoms.map(k => { const q = k.replace(/^R_/, ''); return /^M_b[mv\d]/.test(q) ? 'btc' : q.startsWith('M_') ? 'marche' : /^(r\d|z|rs)/.test(q) ? 'elan' : /^(v|rg|mx|mn|sk)/.test(q) ? 'agit' : /^(pos|dh|dl|clv)/.test(q) ? 'place' : /^(q|sv)/.test(q) ? 'vol' : 'lien'; });
function mRaisons(A, y, d) {
  const C = new Float64Array(y.length), S = {}, K = MT.length, x = k => y[MI[k]], m = k => y[2 * K + MG.indexOf(k)]; mNote(A, y, C); C.forEach((v, i) => { S[MF[i]] = (S[MF[i]] || 0) + v; });
  const V = { btc: m('bm50'), marche: Math.exp(m('m168')) - 1, elan: Math.exp(x('r72')) - 1, agit: x('rg24') / m('mrg'), place: x('dh168'), vol: Math.exp(x('q24')), lien: x('be168') };
  return Object.entries(S).map(([k, v]) => [k, v * Math.sign(d)]).filter(q => q[1] > .01).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([k]) => [k, +V[k].toPrecision(3)]);
}
// Notes de toutes les cryptos de la liste à une heure donnée, de la plus nette à la plus faible
function sNotes(t, L, B, J, A) { const r = mLignes(t, L, B, J); return r ? r.N.map(([s], k) => ({ s, t, d: mNote(A, r.Y[k]), y: r.Y[k] })).sort((a, b) => Math.abs(b.d) - Math.abs(a.d)) : []; }
// Sonar : à 0 h, 8 h et 16 h (UTC), les cinq notes les plus nettes. C = [{s, t, d, g}], un trade à la fois par crypto
const sHeure = t => t % (CT.s.pas * 36e5) === 0, sChoix = N => N.filter(n => Math.abs(n.d) > CT.s.min).slice(0, CT.s.n);
const sRang = (b, t) => (b.ib ??= new Map([...b.t].map((x, i) => [x, i]))).get(t - 36e5); // bougie close à l'heure t
function sTrade(s, t, e, a, d, g, k = 's') { const sd = d > 0 ? -1 : 1, P = CT.s; return { k, s, t, e, sd, sl: e - sd * P.sl * a, tp: e + sd * P.tp * a, z: d, g, ...(k === 'a' ? { mx: P.mx } : {}) }; }
// dep(crypto) : première bougie de signal acceptée
function sonar(C, B, dep = () => 0) {
  const H = 36e5, T = [], F = {};
  for (const c of C) {
    const b = B[c.s], i = b && sRang(b, c.t); if (i == null || c.t - H < dep(c.s) || (F[c.s] ??= 0) > c.t) continue;
    const { a } = b.k ??= calcul(b), { o, h, l, t } = b, n = o.length, r = sTrade(c.s, c.t, i + 1 < n ? o[i + 1] : b.c[i], a[i], c.d, c.g), v = r.sd < 0;
    for (let u = i + 1; u < n; u++) { if (v ? h[u] >= r.sl : l[u] <= r.sl) { r.x = v ? Math.max(o[u], r.sl) : Math.min(o[u], r.sl); r.w = 'SL'; } else if (v ? l[u] <= r.tp : h[u] >= r.tp) { r.x = r.tp; r.w = 'TP'; } else if (u - i >= CT.s.mx) { r.x = b.c[u]; r.w = '72 h'; } if (r.x) { r.t1 = t[u] + H; break; } }
    F[c.s] = r.x ? r.t1 : Infinity; if (c.q) r.q = 1; T.push(r);
  }
  return T;
}
// Un passage du Sonar : seulement les calls nets, au-dessus du seuil. Un jour peut donc n'en avoir aucun.
// CT.s.mini = 1 remet l'ancienne règle, essayée le 25 décembre 2026 : trois calls par jour au moins, en ajoutant les notes les plus fortes sous le seuil, à demi-mise (q = 1). Presque le même gain, mais 60 % de trades perdants en plus.
// nb = calls déjà sortis ce jour-là, pris(crypto) = trade déjà ouvert
function sPasse(t, N, B, { dep, nb, pris, g }) {
  const T = sonar(sChoix(N).map(n => ({ ...n, g: g(n) })), B, dep); let m = CT.s.mini ? Math.floor(t % 864e5 / (CT.s.pas * 36e5)) + 1 - nb - T.length : 0;
  for (const n of [...N].sort((a, b) => Math.abs(b.d) - Math.abs(a.d))) { if (m <= 0) break; if (!n.d || pris(n.s) || T.some(r => r.s === n.s)) continue; const r = sonar([{ ...n, g: g(n), q: 1 }], B, dep); if (r.length) { T.push(...r); m--; } }
  return T;
}
// Avis permanent : la lecture du Sonar à n'importe quelle heure, sur les 50 cryptos. Toujours long ou short, même quand la note est faible. Ce n'est pas un call.
const AV = { q: [.3, .45], max: 8, pas: 4 };
function avisTous(N, B, F, A) { return N.map(n => { const b = B[n.s], i = sRang(b, n.t), k = b.k ??= calcul(b); return sTrade(n.s, n.t, i + 1 < b.t.length ? b.o[i + 1] : F[n.s] || b.c[i], k.a[i], n.d, mRaisons(A, n.y, n.d), 'a'); }); }
if (typeof module !== 'undefined') { const C = require('./ct.js'); Object.assign(globalThis, { CT: C.CT, calcul: C.calcul }); module.exports = { MT, MG, MI, MF, mNoms, mPrep, mTraits, mLignes, mRang, mMed, mArbres, mNote, mRaisons, sNotes, sHeure, sChoix, sRang, sTrade, sonar, sPasse, AV, avisTous }; }
