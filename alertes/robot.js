// Vérifie le marché et ouvre un ticket GitHub (donc un e-mail) quand la règle donne un call. Mêmes règles que l'app.
const { EC, atr24, panics } = require('./ecl.js'), { CT, derive, pieges, ressac, baissier, mediane, listes, court, taille } = require('./ct.js'), { jneuf, jnote, jbilan } = require('./journal.js'), fs = require('fs'), FJ = __dirname + '/../historique.json', LISTES = require('./listes.json'), H = 36e5, D = 864e5, HOSTS = ['https://data-api.binance.vision', 'https://api.binance.com'];
const num = (x, n) => x.toLocaleString('fr-FR', { minimumFractionDigits: n, maximumFractionDigits: n }), usd = x => num(x, x >= 1000 ? 0 : x >= 1 ? 2 : Math.min(9, 2 - Math.floor(Math.log10(x)))) + ' $', pc = x => (x > 0 ? '+' : '−') + num(Math.abs(x) * 100, 1) + ' %', heure = t => new Date(t).toLocaleString('fr-FR', { timeZone: 'Europe/Paris', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
async function binance(p) { let err; for (const h of HOSTS) for (let k = 0; k < 2; k++) try { const r = await fetch(`${h}/api/v3/${p}`, { signal: AbortSignal.timeout(15e3) }); if (r.status === 400) return []; if (!r.ok) throw Error(`${p.slice(0, 40)} ${r.status}`); return await r.json(); } catch (e) { err = e; } throw err; }
async function analyse(now = Date.now(), lire = binance, J = null) {
  const { L } = await listes(lire, LISTES.contrats, now, J?.L), du = t => L[Math.floor(t / D)] || [], ok20 = (t, s) => du(t).indexOf(s) >>> 0 < 20, ok30 = (t, s) => du(t).indexOf(s) >>> 0 < EC.rg, ok50 = (t, s) => du(t).includes(s), V = [...Array(Math.min(11, Math.max(3, J ? Math.floor(now / D) - Math.floor(J.h / D) + 1 : 3))).keys()].map(i => du(now - i * D)), G = new Set(['BTC', ...V.flatMap(v => v.slice(0, 20))]), q = [...new Set(['BTC', ...V.flat()])], b = {}, F = {}, bg = (s, n, fin = '') => lire(`klines?symbol=${encodeURIComponent(s + 'USDT')}&interval=1h&limit=${n}${fin}`);
  await Promise.all([...Array(6)].map(async () => { let s; while (s = q.shift()) { const Z = await bg(s, G.has(s) ? 1000 : 700), R = Z.filter(x => +x[0] + H <= now); if (R.length < 30 || R.at(-1)[0] < now - 3 * H) continue; const en = Z.at(-1); if (+en[0] === R.at(-1)[0] + H) F[s] = +en[1]; const o = {}; Object.entries({ t: 0, o: 1, h: 2, l: 3, c: 4, v: 7 }).forEach(([k, i]) => o[k] = R.map(x => +x[i])); b[s] = o; } }));
  const K = Object.keys(b); if (K.length < 30 || !b.BTC) throw Error(`Prix manquants : ${K.length} cryptos lues`);
  const M = new Map((await bg('BTC', 1000, `&endTime=${now - 900 * H}`)).map(x => [+x[0], +x[4]])); b.BTC.t.forEach((t, i) => M.set(t, b.BTC.c[i])); const bt = [...M].sort((x, y) => x[0] - y[0]), bas = baissier({ t: bt.map(x => x[0]), c: bt.map(x => x[1]) }), med = mediane(b, ok50), last = b.BTC.t.at(-1), T = [];
  for (const s of K) { const x = b[s], p = x.c.at(-1), A = [];
    x.atr = atr24(x); A.push(...panics(s, x, med, last - 120 * H, t => ok30(t, s)).map(r => ({ ...r, k: 'e' }))); if (G.has(s) && x.c.length >= 780) A.push(...derive(s, x, x.t[Math.min(x.t.length - 1, 760)], t => ok20(t, s)));
    if (x.c.length >= 400) A.push(...ressac(s, x, bas, last - 120 * H, ok50)); T.push(...A.map(r => ({ ...r, p }))); }
  T.push(...pieges(b, K.filter(s => G.has(s)), last - 230 * H, ok20).T.map(r => ({ ...r, p: b[r.s].c.at(-1) })));
  const J1 = J && await jnote(J, b, F, { du, ok20, ok30, ok50, bas, med, G, lire, now });
  const RG = { e: 0, p: 1, r: 2, d: 3 }, frais = r => now - r.t < (r.k === 'd' ? 3 : 2) * H, place = r => (r.p - r.e) / (r.tp - r.e) < .35 && (r.p - r.sl) * (r.tp - r.sl) > 0;
  return { J: J1, marche: med(last), lues: K.length, calls: T.filter(r => !r.x && frais(r) && place(r)).sort((x, y) => RG[x.k] - RG[y.k] || x.t - y.t || (x.k === 'e' ? x.d - y.d : 0)) };
}
const cle = r => `${r.k === 'e' ? '' : r.k + '-'}${r.s}-${r.t / H}`;
function ticket(L, m, qui) {
  const mot = r => court(r) ? 'Vendre' : 'Acheter';
  return { title: L.map(r => `${mot(r)} ${r.s}`).join(', '), body: [`@${qui} ${L.length > 1 ? `${L.length} calls` : 'Un call'} à prendre.${m < EC.mk ? ` Panique : le marché a perdu ${num(-m * 100, 0)} % en 24 h.` : ''}`, '', ...L.flatMap(r => { const v = court(r), h = r.k === 'd' ? 4 : 2, d = r.k === 'd' ? r.p - r.e : 0, sl = r.sl + d, tp = r.tp + d, z = taille(r, 1, 0, 'n'); return [`### ${mot(r)} ${r.s}`, v ? '- Tu gagnes si le prix **baisse** (short).' : '- Tu gagnes si le prix **monte** (long).', `- **Entrée** : ${usd(r.p)}, avant ${heure(r.t + h * H)}`, `- **TP** : ${usd(tp)} (${pc(tp / r.p - 1)})`, `- **SL** : ${usd(sl)} (${pc(sl / r.p - 1)})`, `- **À fermer au plus tard** : ${heure(r.t + (v ? CT.mx : 24) * H)}`, `- **Taille en Normal** : ${num(z.v * 100, 0)} % de ton capital${z.lx > 1 ? `, avec un levier ×${z.lx} en marge isolée` : ''}. SL touché : environ −${num(z.perte * 100, 1)} % du capital.`, `<!-- ${cle(r)} -->`, '']; }), 'L\'app affiche la taille exacte pour ton compte : https://korroai.github.io/boussole-trading/', '', 'Rien n\'est garanti. N\'investis que ce que tu peux perdre.'].join('\n') };
}
async function gh(path, body) { const r = await fetch(`${process.env.GITHUB_API_URL}/repos/${process.env.GITHUB_REPOSITORY}/${path}`, { method: body ? 'POST' : 'GET', headers: { authorization: `Bearer ${process.env.GH_TOKEN}`, accept: 'application/vnd.github+json' }, body: body && JSON.stringify(body) }); if (!r.ok) throw Error(`GitHub ${r.status} ${path}`); return r.json(); }
async function main() {
  const qui = process.env.GITHUB_REPOSITORY_OWNER, deja = (await gh('issues?state=all&per_page=100')).filter(i => i.user.login === 'github-actions[bot]');
  const envoyer = t => gh('issues', { ...t, assignees: [qui] });
  try {
    let J0; try { J0 = JSON.parse(fs.readFileSync(FJ, 'utf8')); } catch (e) { if (e.code !== 'ENOENT') throw e; J0 = jneuf(); }
    const A = await analyse(Date.now(), binance, J0), J = A.J, etat = j => JSON.stringify([j.C, j.A]) + j.trous.length; if (etat(J) !== etat(J0) || J.h - J0.h >= 12 * H || !fs.existsSync(FJ)) fs.writeFileSync(FJ, JSON.stringify(J, null, 1) + '\n');
    console.log(`Historique : ${J.C.length} calls, ${J.C.filter(c => c.x).length} fermés, compte Normal ×${jbilan(J.C, 'n').x.toFixed(4)}.`); const N = A.calls.filter(r => !deja.some(i => (i.body || '').includes(`<!-- ${cle(r)} -->`)));
    console.log(`Marché ${pc(A.marche)} sur 24 h, ${A.lues} cryptos lues, ${A.calls.length} call(s), ${N.length} nouveau(x).`);
    if (N.length) await envoyer(ticket(N, A.marche, qui));
    if (!deja.some(i => i.title === 'Test des alertes')) await envoyer({ title: 'Test des alertes', body: `@${qui} Si tu lis ceci dans tes e-mails, les alertes marchent.\n\nLe marché fait ${pc(A.marche)} sur 24 h. ${A.calls.length ? '' : 'Rien à prendre.'}\n\nhttps://korroai.github.io/boussole-trading/` });
  } catch (e) {
    console.error(e); process.exitCode = 1; // une panne se signale une fois par jour au plus
    if (!deja.some(i => i.title === 'Alertes en panne' && Date.now() - Date.parse(i.created_at) < 24 * H)) await envoyer({ title: 'Alertes en panne', body: `@${qui} Le robot n'a pas pu vérifier le marché : ${e.message}. Il réessaie à chaque passage. En attendant, regarde l'app toi-même.` });
  }
}
if (require.main === module) main(); module.exports = { analyse, ticket };
