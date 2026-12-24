// Vérifie le marché et ouvre un ticket GitHub (donc un e-mail) quand la règle donne un call. Mêmes règles que l'app.
const { EC, atr24, panics } = require('./ecl.js'), { CT, derive, pieges, taille } = require('./ct.js'), LISTES = require('./listes.json'), H = 36e5, HOSTS = ['https://data-api.binance.vision', 'https://api.binance.com'];
const num = (x, n) => x.toLocaleString('fr-FR', { minimumFractionDigits: n, maximumFractionDigits: n }), usd = x => num(x, x >= 1000 ? 0 : x >= 1 ? 2 : Math.min(9, 2 - Math.floor(Math.log10(x)))) + ' $', pc = x => (x > 0 ? '+' : '−') + num(Math.abs(x) * 100, 1) + ' %', heure = t => new Date(t).toLocaleString('fr-FR', { timeZone: 'Europe/Paris', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
async function bougies(s, n) { let err; for (const h of HOSTS) for (let k = 0; k < 2; k++) try { const r = await fetch(`${h}/api/v3/klines?symbol=${s}USDT&interval=1h&limit=${n}`, { signal: AbortSignal.timeout(15e3) }); if (r.status === 400) return []; if (!r.ok) throw Error(`${s} ${r.status}`); return await r.json(); } catch (e) { err = e; } throw err; }
async function analyse(now = Date.now(), lire = bougies) {
  const an = '' + new Date(now).getUTCFullYear(), liste = LISTES[an] || LISTES[Object.keys(LISTES).filter(k => +k).at(-1)], b = {}, q = [...LISTES.marche];
  await Promise.all([...Array(6)].map(async () => { let s; while (s = q.shift()) { const R = (await lire(s, liste.includes(s) ? 1000 : 100)).filter(x => +x[0] + H <= now); if (R.length < 30 || R.at(-1)[0] < now - 3 * H) continue; const o = {}; ['t', 'o', 'h', 'l', 'c'].forEach((k, i) => o[k] = R.map(x => +x[i])); b[s] = o; } }));
  const K = Object.keys(b); if (K.length < 30 || !b.BTC) throw Error(`Prix manquants : ${K.length} cryptos lues`);
  const ix = {}; for (const s of K) ix[s] = new Map(b[s].t.map((t, i) => [t, i]));
  const med = t => { const a = []; for (const s of K) { const i = ix[s].get(t); if (i >= 24 && t - b[s].t[i - 24] === 24 * H) a.push(b[s].c[i] / b[s].c[i - 24] - 1); } a.sort((x, y) => x - y); return a.length >= 10 ? a[a.length >> 1] : 0; };
  const last = b.BTC.t.at(-1), T = [];
  for (const s of liste) { const x = b[s]; if (!x) continue; const p = x.c.at(-1); x.atr = atr24(x); T.push(...panics(s, x, med, last - 70 * H).map(r => ({ ...r, k: 'e', p }))); if (x.c.length >= 780) T.push(...derive(s, x, x.t[760]).map(r => ({ ...r, p }))); }
  T.push(...pieges(b, liste, last - 230 * H).T.map(r => ({ ...r, p: b[r.s].c.at(-1) })));
  const RG = { e: 0, p: 1, d: 2 }, frais = r => now - r.t < (r.k === 'd' ? 3 : 2) * H, place = r => (r.p - r.e) / (r.tp - r.e) < .35 && (r.p - r.sl) * (r.tp - r.sl) > 0;
  return { marche: med(last), lues: K.length, calls: T.filter(r => !r.x && frais(r) && place(r)).sort((x, y) => RG[x.k] - RG[y.k] || x.t - y.t) };
}
const cle = r => `${r.k === 'e' ? '' : r.k + '-'}${r.s}-${r.t / H}`;
function ticket(L, m, qui) {
  const mot = r => r.k === 'd' ? 'Vendre' : 'Acheter';
  return { title: L.map(r => `${mot(r)} ${r.s}`).join(', '), body: [`@${qui} ${L.length > 1 ? `${L.length} calls` : 'Un call'} à prendre.${m < EC.mk ? ` Panique : le marché a perdu ${num(-m * 100, 0)} % en 24 h.` : ''}`, '', ...L.flatMap(r => { const v = r.k === 'd', d = v ? r.p - r.e : 0, sl = r.sl + d, tp = r.tp + d, z = taille(r, 1, 0, 'n'); return [`### ${mot(r)} ${r.s}`, v ? '- Tu gagnes si le prix **baisse** (short).' : '- Tu gagnes si le prix **monte** (long).', `- **Entrée** : ${usd(r.p)}, avant ${heure(r.t + (v ? 4 : 2) * H)}`, `- **TP** : ${usd(tp)} (${pc(tp / r.p - 1)})`, `- **SL** : ${usd(sl)} (${pc(sl / r.p - 1)})`, `- **À fermer au plus tard** : ${heure(r.t + (v ? CT.mx : 24) * H)}`, `- **Taille en Normal** : ${num(z.v * 100, 0)} % de ton capital${z.lx > 1 ? `, avec un levier ×${z.lx} en marge isolée` : ''}. SL touché : environ −${num(z.perte * 100, 1)} % du capital.`, `<!-- ${cle(r)} -->`, '']; }), 'L\'app affiche la taille exacte pour ton compte : https://korroai.github.io/boussole-trading/', '', 'Rien n\'est garanti. N\'investis que ce que tu peux perdre.'].join('\n') };
}
async function gh(path, body) { const r = await fetch(`${process.env.GITHUB_API_URL}/repos/${process.env.GITHUB_REPOSITORY}/${path}`, { method: body ? 'POST' : 'GET', headers: { authorization: `Bearer ${process.env.GH_TOKEN}`, accept: 'application/vnd.github+json' }, body: body && JSON.stringify(body) }); if (!r.ok) throw Error(`GitHub ${r.status} ${path}`); return r.json(); }
async function main() {
  const qui = process.env.GITHUB_REPOSITORY_OWNER, deja = (await gh('issues?state=all&per_page=100')).filter(i => i.user.login === 'github-actions[bot]');
  const envoyer = t => gh('issues', { ...t, assignees: [qui] });
  try {
    const A = await analyse(), N = A.calls.filter(r => !deja.some(i => (i.body || '').includes(`<!-- ${cle(r)} -->`)));
    console.log(`Marché ${pc(A.marche)} sur 24 h, ${A.lues} cryptos lues, ${A.calls.length} call(s), ${N.length} nouveau(x).`);
    if (N.length) await envoyer(ticket(N, A.marche, qui));
    if (!deja.some(i => i.title === 'Test des alertes')) await envoyer({ title: 'Test des alertes', body: `@${qui} Si tu lis ceci dans tes e-mails, les alertes marchent.\n\nLe marché fait ${pc(A.marche)} sur 24 h. ${A.calls.length ? '' : 'Rien à prendre.'}\n\nhttps://korroai.github.io/boussole-trading/` });
  } catch (e) {
    console.error(e); process.exitCode = 1; // une panne se signale une fois par jour au plus
    if (!deja.some(i => i.title === 'Alertes en panne' && Date.now() - Date.parse(i.created_at) < 24 * H)) await envoyer({ title: 'Alertes en panne', body: `@${qui} Le robot n'a pas pu vérifier le marché : ${e.message}. Il réessaie à chaque passage. En attendant, regarde l'app toi-même.` });
  }
}
if (require.main === module) main(); module.exports = { analyse, ticket };
