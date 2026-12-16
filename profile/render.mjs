import fs from 'node:fs';
const dir = new URL('.', import.meta.url);
const read = f => JSON.parse(fs.readFileSync(new URL(f, dir)));
const cfg = read('config.json'), icons = read('icons.json'), portrait = read('portrait.json');

function sample() {
  const days = [], start = Date.UTC(2025, 11, 21);
  for (let i = 0; i < 361; i++) {
    const n = (i * 7919 + (i >> 3) * 31) % 17;
    days.push([new Date(start + i * 864e5).toISOString().slice(0, 10), (i > 200 && i < 213) ? 4 + n % 6 : n < 9 ? 0 : n - 8]);
  }
  return { sample: true, commits: 900, prs: 40, issues: 12, stars: 20, repos: 100, days,
    total: days.reduce((a, d) => a + d[1], 0), repoLanguages: {},
    languages: { TypeScript: 70, JavaScript: 12, Python: 10, HTML: 5, CSS: 3 } };
}
const data = fs.existsSync(new URL('data/github.json', dir)) ? read('data/github.json') : sample();

const themes = {
  light: { card:'#FBF3EC', border:'#EAD3CC', text:'#1E0B0C', dim:'#7A5E5A', sq:['#F1E2DD','#F7C6BF','#F08A80','#E1141A','#9A0B10'] },
  dark:  { card:'#140A0B', border:'#2E1A1C', text:'#FBF3EC', dim:'#A98F8B', sq:['#24100F','#5A0D12','#9A1218','#E1141A','#FF5A5E'] },
};
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;' }[c]));
const sq = (x, y, s, fill, delay, extra = '') =>
  `<rect x="${x}" y="${y}" width="${s}" height="${s}" rx="${(s / 5).toFixed(1)}" fill="${fill}"${delay == null ? '' : ` class="p" style="animation-delay:${delay.toFixed(2)}s"`} ${extra}/>`;
const txt = (x, y, s, size, fill, extra = '') => `<text x="${x}" y="${y}" font-size="${size}" fill="${fill}" ${extra}>${esc(s)}</text>`;
const pop = (inner, delay) => `<g class="p" style="animation-delay:${delay.toFixed(2)}s">${inner}</g>`;
const icon = (name, x, y, s, fill) => `<svg x="${x}" y="${y}" width="${s}" height="${s}" viewBox="${icons[name].box}" fill="${fill}">${icons[name].body}</svg>`;
const badge = (w, t) => data.sample ? txt(w - 20, 28, 'Sample data', 14, t.dim, 'text-anchor="end"') : '';

// Resting state is the finished card; the loop fades out near the end and builds again.
const card = (w, h, t, body, label) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(label)}">
<style>text{font-family:'JetBrains Mono',ui-monospace,Menlo,Consolas,monospace}
.p{animation:p 12s infinite both;transform-box:fill-box;transform-origin:center}
@keyframes p{0%{opacity:0;transform:scale(.3)}5%,90%{opacity:1;transform:scale(1)}96%,100%{opacity:0;transform:scale(.3)}}
@media (prefers-reduced-motion:reduce){.p{animation:none}}</style>
<rect x="1" y="1" width="${w - 2}" height="${h - 2}" rx="16" fill="${t.card}" stroke="${t.border}" stroke-width="2"/>${body}</svg>\n`;

const font = { A:['01110','10001','10001','11111','10001','10001','10001'], K:['10001','10010','10100','11000','10100','10010','10001'],
  I:['11111','00100','00100','00100','00100','00100','11111'], R:['11110','10001','10001','11110','10100','10010','10001'],
  U:['10001','10001','10001','10001','10001','10001','01110'] };

const cards = {
  header(t, mode) {
    let b = '';
    const shades = ['#F7C6BF','#F4A8A0','#F08A80','#E84F4D','#E1141A','#9A0B10'];
    // dark mode: light pixels glow, dark pixels recede
    const darkShades = ['#FFB3B5','#FF5A5E','#E1141A','#9A1218','#6E1015','#4A0C10'];
    portrait.forEach((v, i) => { const x = 30 + (i % 40) * 9, y = 30 + Math.floor(i / 40) * 9;
      b += sq(x, y, 8, v === 0 ? t.sq[0] : (mode === 'light' ? shades : darkShades)[v - 1], (i % 40 + Math.floor(i / 40)) * .025); });
    const letters = [...cfg.name.toUpperCase()].filter(c => font[c]);
    const cols = letters.length * 6 + 1, s = Math.min(26, Math.floor(830 / cols)), ox = 420, oy = 40;
    for (let x = 0; x < cols; x++) for (let y = 0; y < 9; y++) b += sq(ox + x * s, oy + y * s, s - 4, t.sq[(x * 7 + y * 3) % 11 === 0 ? 1 : 0]);
    letters.forEach((c, n) => font[c].forEach((row, y) => [...row].forEach((bit, k) => {
      const x = n * 6 + 1 + k; if (bit === '1') b += sq(ox + x * s, oy + (y + 1) * s, s - 4, t.sq[3], .6 + x * .08); })));
    b += txt(ox, 335, cfg.role, 30, t.text, 'font-weight="700"') + sq(ox, 362, 14, t.sq[3]) + txt(ox + 24, 375, cfg.location, 20, t.dim);
    return card(1280, 420, t, b, `${cfg.name}, ${cfg.role}, ${cfg.location}`);
  },
  about(t) {
    const n = cfg.about.length, h = 90 + n * 48;
    let b = sq(28, 28, 14, t.sq[3]) + txt(52, 41, 'about  git log --graph', 20, t.text);
    b += `<rect x="38" y="84" width="3" height="${(n - 1) * 48}" fill="${t.sq[2]}"/>`;
    cfg.about.forEach(([msg, date], i) => {
      let x = 2166136261; for (const c of msg) x = Math.imul(x ^ c.charCodeAt(0), 16777619) >>> 0;
      const y = 84 + i * 48;
      b += pop(sq(32, y - 8, 16, t.sq[3]) + txt(70, y + 6, x.toString(16).padStart(8, '0').slice(0, 7), 18, t.sq[3])
        + txt(170, y + 6, (i === 0 ? '(HEAD -> main) ' : '') + msg, 18, t.text) + txt(1250, y + 6, date, 16, t.dim, 'text-anchor="end"'), .3 + i * .5);
    });
    return card(1280, h, t, b, 'About: ' + cfg.about.map(a => a[0]).join(', '));
  },
  stack(t) {
    let b = sq(28, 28, 14, t.sq[3]) + txt(52, 41, 'stack  ls ~/stack', 20, t.text);
    cfg.stack.forEach((name, i) => { const x = 28 + (i % 8) * 154, y = 66 + Math.floor(i / 8) * 154;
      b += pop(`<rect x="${x}" y="${y}" width="142" height="142" rx="14" fill="${t.sq[0]}"/>` + icon(name, x + 45, y + 28, 52, t.text) + txt(x + 71, y + 118, name, 16, t.text, 'text-anchor="middle"'), .2 + i * .12); });
    const h = 66 + Math.ceil(cfg.stack.length / 8) * 154 + 16;
    return card(1280, h, t, b, 'Stack: ' + cfg.stack.join(', '));
  },
  stats(t) {
    let b = txt(24, 34, 'stats', 20, t.text) + badge(630, t);
    const items = [['commits', data.commits], ['PRs', data.prs], ['issues', data.issues], ['stars', data.stars], ['repos', data.repos]];
    const max = Math.log10(Math.max(...items.map(i => i[1]), 1) + 1);
    items.forEach(([label, v], i) => { const x = 50 + i * 115, n = v ? Math.max(1, Math.round(Math.log10(v + 1) / max * 9)) : 0;
      for (let k = 0; k < n; k++) b += sq(x + 18, 270 - k * 22, 19, t.sq[k > 6 ? 4 : 3], .2 + i * .2 + k * .08) + sq(x + 40, 270 - k * 22, 19, t.sq[2], .24 + i * .2 + k * .08);
      b += txt(x + 39, 282 - n * 22, v, 20, t.text, 'text-anchor="middle" font-weight="700"') + txt(x + 39, 315, label, 15, t.dim, 'text-anchor="middle"'); });
    return card(630, 340, t, b, 'Stats: ' + items.map(i => `${i[1]} ${i[0]}`).join(', '));
  },
  languages(t) {
    let b = txt(24, 34, 'languages', 20, t.text) + badge(630, t);
    const all = Object.entries(data.languages).sort((a, c) => c[1] - a[1]), sum = all.reduce((a, l) => a + l[1], 0) || 1;
    const top = all.slice(0, 4), rest = all.slice(4).reduce((a, l) => a + l[1], 0); if (rest) top.push(['Other', rest]);
    const share = top.map(([n, v]) => [n, v / sum * 100]), counts = share.map(s => Math.floor(s[1]));
    share.map((s, i) => [s[1] % 1, i]).sort((a, c) => c[0] - a[0]).slice(0, top.length ? 100 - counts.reduce((a, c) => a + c, 0) : 0).forEach(([, i]) => counts[i]++);
    const colors = [t.sq[3], t.sq[4], t.sq[2], t.sq[1], t.dim];
    counts.flatMap((c, i) => Array(c).fill(i)).forEach((c, i) => b += sq(24 + (i % 10) * 27, 56 + Math.floor(i / 10) * 27, 23, colors[c], i * .03));
    share.forEach(([n, p], i) => b += sq(320, 90 + i * 44, 18, colors[i]) + txt(350, 105 + i * 44, `${n} ${p.toFixed(1)}%`, 18, t.text));
    return card(630, 340, t, b, 'Languages: ' + share.map(s => `${s[0]} ${s[1].toFixed(1)}%`).join(', '));
  },
  streak(t) {
    let best = [0, 0], run = 0, cur = 0;
    data.days.forEach(([, c], i) => { run = c ? run + 1 : 0; if (run > best[0]) best = [run, i]; });
    let j = data.days.length - 1; if (j >= 0 && !data.days[j][1]) j--; const end = j; while (j >= 0 && data.days[j][1]) { cur++; j--; }
    const range = (len, e) => len ? `${data.days[e - len + 1][0]} to ${data.days[e][0]}` : '-';
    const max = Math.max(...data.days.map(d => d[1]), 1), first = new Date(data.days[0][0]).getUTCDay();
    let b = txt(24, 34, 'streak', 20, t.text) + badge(1280, t);
    data.days.forEach(([, c], i) => { const k = i + first, x = 24 + Math.floor(k / 7) * 17, y = 58 + (k % 7) * 17;
      const hit = best[0] && i > best[1] - best[0] && i <= best[1];
      b += sq(x, y, 14, t.sq[c ? Math.ceil(c / max * 4) : 0]); if (hit) b += sq(x, y, 14, t.sq[4], .5 + (i - best[1] + best[0]) * .2); });
    [['total in last year', data.total, ''], ['current streak', cur + ' days', range(cur, end)], ['longest streak', best[0] + ' days', range(best[0], best[1])]]
      .forEach(([l, v, r], i) => b += txt(975, 64 + i * 58, l, 14, t.dim) + txt(975, 90 + i * 58, v, 24, t.text, 'font-weight="700"') + txt(1100, 89 + i * 58, r.replace(/\d{4}-/g, ''), 13, t.dim));
    return card(1280, 240, t, b, `Contributions: ${data.total}, longest streak ${best[0]} days`);
  },
  'projects-title': t => card(1280, 64, t, sq(28, 25, 14, t.sq[3]) + txt(52, 39, 'projects  ls ~/repos', 20, t.text), 'Projects'),
  footer(t) {
    let b = txt(28, 40, '$ git push origin main', 20, t.text);
    for (let i = 0; i < 50; i++) b += sq(28 + i * 24.5, 58, 20, t.sq[3], .3 + i * .07);
    b += pop(txt(28, 112, 'Everything up-to-date', 18, t.dim), 4);
    return card(1280, 132, t, b, 'git push origin main: Everything up-to-date');
  },
};
cfg.projects.forEach((p, i) => cards[`project-${i + 1}`] = t => {
  const lang = data.repoLanguages[p.repo] || p.language;
  let b = txt(28, 46, p.repo, 26, t.text, 'font-weight="700"') + txt(28, 86, p.text, 17, t.dim);
  if (lang) b += sq(28, 118, 14, t.sq[3], .5) + txt(50, 131, lang, 16, t.text);
  let x = 602; [...p.tags].reverse().forEach((tag, k) => { const w = tag.length * 10 + 22; x -= w;
    b += pop(`<rect x="${x}" y="112" width="${w}" height="28" rx="7" fill="${t.sq[0]}"/>` + txt(x + w / 2, 131, tag, 15, t.text, 'text-anchor="middle"'), .8 + k * .2); x -= 10; });
  return card(630, 166, t, b, `${p.repo}: ${p.text}`);
});
Object.keys(cfg.links).forEach(name => cards[`link-${name.toLowerCase()}`] = t =>
  card(300, 84, t, pop(icon(name, 62, 26, 32, t.sq[3]), .3) + txt(112, 49, name, 22, t.text), name));

fs.mkdirSync(new URL('cards/', dir), { recursive: true });
for (const [name, draw] of Object.entries(cards))
  for (const mode of ['light', 'dark']) fs.writeFileSync(new URL(`cards/${name}-${mode}.svg`, dir), draw(themes[mode], mode));

const pic = (name, width, alt) => `<picture><source media="(prefers-color-scheme: dark)" srcset="profile/cards/${name}-dark.svg"><img src="profile/cards/${name}-light.svg" width="${width}" alt="${esc(alt)}"></picture>`;
const user = `https://github.com/${cfg.username}`;
fs.writeFileSync(new URL('../README.md', dir), [
  pic('header', '100%', `${cfg.name}, ${cfg.role}, ${cfg.location}`),
  pic('about', '100%', 'About: ' + cfg.about.map(a => a[0]).join(', ')),
  pic('stack', '100%', 'Stack: ' + cfg.stack.join(', ')),
  `${pic('stats', '49%', 'GitHub stats')} ${pic('languages', '49%', 'Most used languages')}`,
  pic('streak', '100%', 'Contribution streak'),
  pic('projects-title', '100%', 'Projects'),
  cfg.projects.map((p, i) => `<a href="${user}/${p.repo}">${pic(`project-${i + 1}`, '49%', `${p.repo}: ${p.text}`)}</a>`).join(' '),
  Object.entries(cfg.links).map(([n, u]) => `<a href="${u}">${pic(`link-${n.toLowerCase()}`, '23%', n)}</a>`).join(' '),
  pic('footer', '100%', 'Everything up-to-date'),
].map(s => `<p align="center">${s}</p>`).join('\n') + '\n');
console.log('Rendered', Object.keys(cards).length * 2, 'cards', data.sample ? '(sample data)' : '');
