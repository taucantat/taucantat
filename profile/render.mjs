import fs from 'node:fs';
import crypto from 'node:crypto';
import sharp from 'sharp';
import subsetFont from 'subset-font';
import * as si from 'simple-icons';

const cfg = JSON.parse(fs.readFileSync('profile/config.json'));
const sample = !fs.existsSync('profile/data/github.json');
const data = sample ? {
  days: Array.from({ length: 364 }, (_, i) => [new Date(Date.UTC(2026, 0, 1 + i)).toISOString().slice(0, 10), (i * 7919) % 11 > 6 ? (i % 5) + 1 : 0]),
  stats: { Commits: 120, PRs: 8, Issues: 4, Stars: 3, Repos: 6 }, lang: { JavaScript: 60, HTML: 25, Lua: 15 }
} : JSON.parse(fs.readFileSync('profile/data/github.json'));
data.total ??= data.days.reduce((s, d) => s + d[1], 0);

const themes = {
  light: { card: '#FBF3EC', line: '#EAD3CC', ink: '#1E0B0C', dim: '#7A5E5A', sq: ['#F1E2DD', '#F7C6BF', '#F08A80', '#E1141A', '#9A0B10'] },
  dark: { card: '#140A0B', line: '#2E1A1C', ink: '#FBF3EC', dim: '#A98F8B', sq: ['#24100F', '#5A0D12', '#9A1218', '#E1141A', '#FF5A5E'] }
};
const font = fs.readFileSync('node_modules/@fontsource/jetbrains-mono/files/jetbrains-mono-latin-400-normal.woff2');
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const rect = (x, y, s, fill, delay) => `<rect x="${x}" y="${y}" width="${s}" height="${s}" rx="${s / 5}" fill="${fill}"${delay == null ? '' : ` class="p" style="animation-delay:${delay.toFixed(2)}s"`}/>`;
const text = (x, y, s, fill, size = 22, extra = '') => `<text x="${x}" y="${y}" font-size="${size}" fill="${fill}" ${extra}>${esc(s)}</text>`;
const icon = (name, x, y, t) => {
  const key = { Git: 'siGit', GitHub: 'siGithub', 'Node.js': 'siNodedotjs', Claude: 'siClaude', Facebook: 'siFacebook', TikTok: 'siTiktok' }[name];
  return si[key] ? `<path transform="translate(${x} ${y}) scale(1.5)" d="${si[key].path}" fill="${t.ink}"/>`
    : `<rect x="${x + 1}" y="${y + 1}" width="34" height="34" rx="7" fill="none" stroke="${t.ink}" stroke-width="2"/>` + text(x + 18, y + 25, name === 'Email' ? '@' : name[0], t.ink, 20, 'text-anchor="middle"');
};

async function card(file, w, h, body, t, label) {
  const letters = body.replace(/<[^>]+>/g, '') + '&<>"…';
  const f = (await subsetFont(font, letters, { targetFormat: 'woff2' })).toString('base64');
  fs.writeFileSync(`profile/cards/${file}.svg`, `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><style>@font-face{font-family:J;src:url(data:font/woff2;base64,${f})}text{font-family:J,monospace}
.p{transform-box:fill-box;transform-origin:center;animation:p 12s infinite backwards}@keyframes p{0%{opacity:0;transform:scale(0)}5%,92%{opacity:1;transform:scale(1)}97%,100%{opacity:0}}
@media(prefers-reduced-motion:reduce){.p{animation:none}}</style><rect x="1" y="1" width="${w - 2}" height="${h - 2}" rx="18" fill="${t.card}" stroke="${t.line}"/>${body}${label ? text(w - 20, h - 14, 'Sample data', t.dim, 14, 'text-anchor="end"') : ''}</svg>`);
}

const glyphs = { A:'01110 10001 10001 11111 10001 10001 10001',B:'11110 10001 11110 10001 10001 10001 11110',C:'01111 10000 10000 10000 10000 10000 01111',D:'11110 10001 10001 10001 10001 10001 11110',E:'11111 10000 11110 10000 10000 10000 11111',G:'01111 10000 10000 10111 10001 10001 01110',H:'10001 10001 11111 10001 10001 10001 10001',I:'11111 00100 00100 00100 00100 00100 11111',K:'10001 10010 11100 10010 10001 10001 10001',M:'10001 11011 10101 10001 10001 10001 10001',N:'10001 11001 10101 10011 10001 10001 10001',O:'01110 10001 10001 10001 10001 10001 01110',T:'11111 00100 00100 00100 00100 00100 00100',U:'10001 10001 10001 10001 10001 10001 01110',Y:'10001 01010 00100 00100 00100 00100 00100' };

if (!fs.existsSync('profile/avatar.jpg')) throw new Error('Thieu anh: hay chep anh vao profile/avatar.jpg');
const face = await sharp('profile/avatar.jpg').rotate().resize(40, 40, { fit: 'cover', position: 'attention' }).grayscale().normalise().raw().toBuffer({ resolveWithObject: true });
const px = i => face.data[i * face.info.channels];
const corner = [0, 39, 40, 79].reduce((s, i) => s + px(i), 0) / 4;
fs.mkdirSync('profile/cards', { recursive: true });

for (const [mode, t] of Object.entries(themes)) {
  const save = (n, w, h, body, l) => card(`${n}-${mode}`, w, h, body, t, l);
  let b = '';
  for (let i = 0; i < 1600; i++) {
    const v = px(i), bg = Math.abs(v - corner) < 18;
    const level = bg ? 0 : 1 + Math.min(3, Math.floor((mode === 'dark' ? v : 255 - v) / 64));
    b += rect(30 + (i % 40) * 9, 30 + Math.floor(i / 40) * 9, 8, t.sq[level], (i % 40 + Math.floor(i / 40)) * 0.02);
  }
  const letters = [...cfg.name.toUpperCase()];
  if (letters.every(c => glyphs[c])) {
    const s = Math.min(18, Math.floor(800 / (letters.length * 6)));
    for (let col = 0; col < letters.length * 6 - 1; col++) for (let row = 0; row < 7; row++) {
      const on = col % 6 < 5 && glyphs[letters[Math.floor(col / 6)]].split(' ')[row][col % 6] === '1';
      b += rect(440 + col * s, 100 + row * s, s - 3, t.sq[on ? 3 : 0], on ? 0.5 + col * 0.06 : null);
    }
  } else b += text(440, 200, cfg.name, t.ink, 90);
  b += text(440, 290, cfg.role, t.ink, 30) + text(440, 335, cfg.location, t.dim, 24);
  await save('header', 1280, 420, b);

  const ah = 90 + cfg.about.length * 54;
  b = text(40, 46, 'git log --graph', t.dim) + `<line x1="50" y1="84" x2="50" y2="${ah - 42}" stroke="${t.sq[2]}" stroke-width="3"/>`;
  cfg.about.forEach(([m, when], i) => {
    const y = 90 + i * 54, hash = crypto.createHash('sha1').update(m + when).digest('hex').slice(0, 7);
    b += rect(42, y - 14, 16, t.sq[3], i * 0.6) + text(80, y, hash, t.sq[3]) + text(190, y, (i ? '' : '(HEAD -> main) ') + m, t.ink) + text(1240, y, when, t.dim, 18, 'text-anchor="end"');
  });
  await save('about', 1280, ah, b);

  b = '';
  cfg.stack.forEach((n, i) => {
    const x = 24 + (i % 8) * 156, y = 24 + Math.floor(i / 8) * 130;
    b += `<g class="p" style="animation-delay:${i * 0.15}s"><rect x="${x}" y="${y}" width="140" height="114" rx="14" fill="${t.sq[0]}"/>${icon(n, x + 52, y + 22, t)}${text(x + 70, y + 94, n, t.ink, 16, 'text-anchor="middle"')}</g>`;
  });
  await save('stack', 1280, 32 + Math.ceil(cfg.stack.length / 8) * 130, b);

  b = text(30, 44, 'Stats', t.ink, 24);
  const max = Math.log(1 + Math.max(...Object.values(data.stats), 1));
  Object.entries(data.stats).forEach(([k, v], i) => {
    const x = 45 + i * 115, n = v ? Math.max(1, Math.round(Math.log(1 + v) / max * 8)) : 0;
    for (let j = 0; j < n; j++) b += rect(x + 24, 290 - j * 25, 22, t.sq[3], i * 0.2 + j * 0.1);
    b += text(x + 35, 280 - n * 25 + 8, v, t.ink, 20, 'text-anchor="middle"') + text(x + 35, 335, k, t.dim, 16, 'text-anchor="middle"');
  });
  await save('stats', 630, 370, b, sample);

  b = text(30, 44, 'Languages', t.ink, 24);
  const sum = Object.values(data.lang).reduce((a, c) => a + c, 0);
  const top = Object.entries(data.lang).sort((a, c) => c[1] - a[1]).slice(0, 5);
  let n = 0, acc = 0;
  const colors = [t.sq[3], t.sq[4], t.sq[2], t.sq[1], t.dim];
  top.forEach(([k, v], i) => {
    acc += v;
    for (; n < Math.round(acc / sum * 100); n++) b += rect(30 + (n % 10) * 27, 70 + Math.floor(n / 10) * 27, 23, colors[i], n * 0.03);
    b += rect(330, 80 + i * 40, 18, colors[i]) + text(360, 96 + i * 40, `${k} ${Math.round(v / sum * 100)}%`, t.ink, 18);
  });
  for (; n < 100; n++) b += rect(30 + (n % 10) * 27, 70 + Math.floor(n / 10) * 27, 23, t.sq[0]);
  await save('languages', 630, 370, b, sample);

  let run = 0, best = 0, end = 0;
  data.days.forEach((d, i) => { run = d[1] ? run + 1 : 0; if (run > best) { best = run; end = i; } });
  let cur = 0, i = data.days.length - 1;
  if (!data.days[i]?.[1]) i--;
  while (data.days[i]?.[1]) { cur++; i--; }
  const start = new Date(data.days[0][0]).getUTCDay();
  b = text(30, 44, `${data.total} contributions in the last year`, t.ink, 24);
  data.days.forEach(([, c], k) => {
    const p = k + start, hot = best && k > end - best && k <= end;
    b += rect(30 + Math.floor(p / 7) * 23, 70 + (p % 7) * 23, 19, t.sq[c ? Math.min(4, Math.ceil(c / 3)) : 0], hot ? (k - (end - best)) * 0.2 : null);
  });
  const range = best ? `, ${data.days[end - best + 1][0]} to ${data.days[end][0]}` : '';
  b += text(30, 264, `Current streak: ${cur} days`, t.ink, 20) + text(30, 296, `Longest streak: ${best} days${range}`, t.dim, 20);
  await save('streak', 1280, 320, b, sample);

  const p = cfg.project;
  await save('project', 1280, 140, text(40, 56, p.name, t.sq[3], 30) + text(40, 100, p.text, t.ink) + [0, 1, 2, 3, 4].map(k => rect(1100 + k * 28, 56, 22, t.sq[k], k * 0.2)).join(''));
  for (const [name] of cfg.links) await save(`link-${name.toLowerCase()}`, 290, 80, icon(name, 40, 22, t) + text(100, 48, name, t.ink));
  await save('footer', 1280, 150, text(40, 46, 'git push origin main', t.ink) + Array.from({ length: 48 }, (_, k) => rect(40 + k * 25, 68, 20, t.sq[3], k * 0.08)).join('') + `<g class="p" style="animation-delay:4s">${text(40, 125, 'Everything up-to-date', t.dim)}</g>`);
}

const pic = (n, width, alt) => `<picture><source media="(prefers-color-scheme: dark)" srcset="profile/cards/${n}-dark.svg"><img src="profile/cards/${n}-light.svg" width="${width}" alt="${esc(alt)}"></picture>`;
const readme = [
  pic('header', '100%', `${cfg.name}, ${cfg.role}, ${cfg.location}`),
  pic('about', '100%', cfg.about.map(a => a[0]).join('; ')),
  pic('stack', '100%', cfg.stack.join(', ')),
  pic('stats', '49%', 'GitHub stats') + '\n' + pic('languages', '49%', 'Languages'),
  pic('streak', '100%', 'Contribution streak'),
  `<a href="${cfg.project.url}">${pic('project', '100%', cfg.project.name)}</a>`,
  cfg.links.map(([n, url]) => `<a href="${url}">${pic('link-' + n.toLowerCase(), '23%', n)}</a>`).join('\n'),
  pic('footer', '100%', 'Everything up-to-date')
].join('\n\n') + '\n';
fs.writeFileSync('README.md', readme);
fs.mkdirSync('profile/data', { recursive: true });
fs.writeFileSync('profile/data/preview.html', ['light', 'dark'].map(m => `<div style="width:850px;margin:auto;padding:20px;background:${m === 'dark' ? '#0d1117' : '#fff'}">${readme.replace(/<source[^>]*>/g, '').replace(/profile\/cards\/([\w-]+)-light/g, `../cards/$1-${m}`)}</div>`).join(''));
console.log('Xong. Mo profile/data/preview.html de xem.');
