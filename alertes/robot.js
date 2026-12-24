// Vérifie le marché et ouvre un ticket GitHub (donc un e-mail) quand Éclair donne un achat. Même règle que l'app.
const { EC, ecSize, atr24, panics } = require('./ecl.js'), { achat, marche } = require('./listes.json'), H = 36e5, HOSTS = ['https://data-api.binance.vision', 'https://api.binance.com'];
const num = (x, n) => x.toLocaleString('fr-FR', { minimumFractionDigits: n, maximumFractionDigits: n }), usd = x => num(x, x >= 1000 ? 0 : x >= 1 ? 2 : Math.min(9, 2 - Math.floor(Math.log10(x)))) + ' $', pc = x => (x > 0 ? '+' : '−') + num(Math.abs(x) * 100, 1) + ' %', heure = t => new Date(t).toLocaleString('fr-FR', { timeZone: 'Europe/Paris', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
async function bougies(s, n) { let err; for (const h of HOSTS) for (let k = 0; k < 2; k++) try { const r = await fetch(`${h}/api/v3/klines?symbol=${s}USDT&interval=1h&limit=${n}`, { signal: AbortSignal.timeout(15e3) }); if (r.status === 400) return []; if (!r.ok) throw Error(`${s} ${r.status}`); return await r.json(); } catch (e) { err = e; } throw err; }
async function analyse(now = Date.now(), lire = bougies) {
  const b = {}, q = [...marche]; await Promise.all([...Array(6)].map(async () => { let s; while (s = q.shift()) { const R = (await lire(s, achat.includes(s) ? 220 : 100)).filter(x => +x[0] + H <= now); if (R.length < 30 || R.at(-1)[0] < now - 3 * H) continue; const o = {}; ['t', 'o', 'h', 'l', 'c'].forEach((k, i) => o[k] = R.map(x => +x[i])); b[s] = o; } }));
  const K = Object.keys(b); if (K.length < 30 || !b.BTC) throw Error(`Prix manquants : ${K.length} cryptos lues`);
  const ix = {}; for (const s of K) ix[s] = new Map(b[s].t.map((t, i) => [t, i]));
  const med = t => { const a = []; for (const s of K) { const i = ix[s].get(t); if (i >= 24 && t - b[s].t[i - 24] === 24 * H) a.push(b[s].c[i] / b[s].c[i - 24] - 1); } a.sort((x, y) => x - y); return a.length >= 10 ? a[a.length >> 1] : 0; };
  const last = b.BTC.t.at(-1), T = []; for (const s of achat) if (b[s]) { b[s].atr = atr24(b[s]); T.push(...panics(s, b[s], med, last - 70 * H).map(r => ({ ...r, p: b[s].c.at(-1) }))); }
  return { marche: med(last), lues: K.length, calls: T.filter(r => !r.x && now - r.t < 2 * H && r.p > r.sl && r.p < r.e + .5 * (r.tp - r.e)).sort((x, y) => x.d - y.d).slice(0, EC.max) };
}
const cle = r => `${r.s}-${r.t / H}`;
function ticket(L, m, qui) {
  let libre = 1 - EC.part; // part gardée en euros par l'app
  L = L.map(r => { const z = ecSize(1 - r.sl / r.p, 1, libre, EC.lv.n); if (z) libre -= z.m; return { ...r, z }; });
  return { title: `Éclair : acheter ${L.map(r => r.s).join(', ')}`, body: [`@${qui} Panique : le marché a perdu ${num(-m * 100, 0)} % en 24 h.`, '', ...L.flatMap(r => [`### Acheter ${r.s}`, `- **Entrée** : ${usd(r.p)}, avant ${heure(r.t + 2 * H)}`, `- **TP** : ${usd(r.tp)} (${pc(r.tp / r.p - 1)})`, `- **SL** : ${usd(r.sl)} (${pc(r.sl / r.p - 1)})`, `- **Sortie au plus tard** : ${heure(r.t + EC.mx * H)}`, r.z ? `- **Taille en Normal** : ${num(r.z.v * 100, 0)} % du capital, levier ×${r.z.lx}, marge isolée` : '- **Taille** : plus assez d\'euros libres, à ne pas prendre', `<!-- ${cle(r)} -->`, '']), 'Heure de Paris. Vérifie que le call est toujours là dans l\'app avant d\'acheter : https://korroai.github.io/boussole-trading/', '', 'Environ un trade sur cinq perd, et il perd plus gros qu\'un gagnant ne rapporte. Ce message ne garantit rien.'].join('\n') };
}
async function gh(path, body) { const r = await fetch(`${process.env.GITHUB_API_URL}/repos/${process.env.GITHUB_REPOSITORY}/${path}`, { method: body ? 'POST' : 'GET', headers: { authorization: `Bearer ${process.env.GH_TOKEN}`, accept: 'application/vnd.github+json' }, body: body && JSON.stringify(body) }); if (!r.ok) throw Error(`GitHub ${r.status} ${path}`); return r.json(); }
async function main() {
  const qui = process.env.GITHUB_REPOSITORY_OWNER, deja = (await gh('issues?state=all&per_page=100')).filter(i => i.user.login === 'github-actions[bot]');
  const envoyer = t => gh('issues', { ...t, assignees: [qui] });
  try {
    const A = await analyse(), N = A.calls.filter(r => !deja.some(i => (i.body || '').includes(`<!-- ${cle(r)} -->`)));
    console.log(`Marché ${pc(A.marche)} sur 24 h, ${A.lues} cryptos lues, ${A.calls.length} call(s), ${N.length} nouveau(x).`);
    if (N.length) await envoyer(ticket(N, A.marche, qui));
    if (!deja.some(i => i.title === 'Test des alertes')) await envoyer({ title: 'Test des alertes', body: `@${qui} Si tu lis ceci dans tes e-mails, les alertes marchent.\n\nLe marché fait ${pc(A.marche)} sur 24 h. ${A.calls.length ? '' : 'Rien à acheter.'}\n\nhttps://korroai.github.io/boussole-trading/` });
  } catch (e) {
    console.error(e); process.exitCode = 1; // une panne se signale une fois par jour au plus
    if (!deja.some(i => i.title === 'Alertes en panne' && Date.now() - Date.parse(i.created_at) < 24 * H)) await envoyer({ title: 'Alertes en panne', body: `@${qui} Le robot n'a pas pu vérifier le marché : ${e.message}. Il réessaie à chaque passage. En attendant, regarde l'app toi-même.` });
  }
}
if (require.main === module) main(); module.exports = { analyse, ticket };
