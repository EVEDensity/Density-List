import { createHash } from 'node:crypto';
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';

function githubLogin(author) {
  const match = String(author?.profiles?.github || '').match(/github\.com\/([A-Za-z0-9-]+)/i);
  return match?.[1];
}

const boardDir = new URL('../docs/images/boards/', import.meta.url);
const avatars = new Map();

function text(value, lang) {
  if (!value) return '';
  if (typeof value === 'string') return value;
  return value[lang] || value.en || value.zh || '';
}

function escapeXml(value) {
  return String(value).replace(/[&<>"]/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[char]));
}

async function avatar(login) {
  if (avatars.has(login)) return avatars.get(login);
  const response = await fetch(`https://github.com/${login}.png?size=128`);
  if (!response.ok) throw new Error(`Could not load GitHub avatar for ${login}`);
  const bytes = Buffer.from(await response.arrayBuffer());
  const mime = bytes[0] === 0xff && bytes[1] === 0xd8 ? 'image/jpeg' : 'image/png';
  const image = { mime, data: bytes.toString('base64') };
  avatars.set(login, image);
  return image;
}

function head(title, aside) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1300 84" width="1300" height="84" role="img">
<style>
@keyframes tick{0%,45%{opacity:1}55%,100%{opacity:.35}}
.tick{animation:tick 1.6s steps(1) infinite}
@media (prefers-reduced-motion: reduce){*{animation:none!important}}
text{font-family:"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif}
</style>
<defs><clipPath id="board-head"><path d="M22 0H1278Q1300 0 1300 22V84H0V22Q0 0 22 0Z"/></clipPath></defs>
<g clip-path="url(#board-head)">
<rect width="1300" height="84" fill="#F6EFE6"/>
<rect width="8" height="84" fill="#C46A45"/>
<rect class="tick" x="48" y="34" width="14" height="14" fill="#C46A45"/>
<text x="76" y="48" fill="#9C341F" font-size="22" font-weight="700" letter-spacing="3">${escapeXml(title)}</text>
<text x="1180" y="48" fill="#8A8178" font-size="18" text-anchor="end">${escapeXml(aside)}</text>
</g>
</svg>
`;
}

function rowSvg({ rank, name, subtitle, count, image, last }) {
  const clip = last
    ? '<path d="M0 0H1300V102Q1300 124 1278 124H22Q0 124 0 102Z"/>'
    : '<rect width="1300" height="124"/>';
  return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 1300 124" width="1300" height="124" role="img">
<style>
@keyframes sweep{0%,12%{transform:scaleX(0)}34%,76%{transform:scaleX(1)}100%{transform:scaleX(0)}}
.sweep{transform-box:fill-box;transform-origin:left center;animation:sweep 7s cubic-bezier(.6,0,.2,1) infinite}
@media (prefers-reduced-motion: reduce){*{animation:none!important}}
text{font-family:"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif}
</style>
<defs>
<clipPath id="board-card">${clip}</clipPath>
<clipPath id="board-face"><circle cx="164" cy="62" r="32"/></clipPath>
</defs>
<g clip-path="url(#board-card)">
<rect width="1300" height="124" fill="#F6EFE6"/>
<rect width="8" height="124" fill="#C46A45"/>
<text x="48" y="76" fill="#C46A45" font-size="42" font-weight="700">${rank}</text>
<image href="data:${image.mime};base64,${image.data}" x="132" y="30" width="64" height="64" clip-path="url(#board-face)" preserveAspectRatio="xMidYMid slice"/>
<circle cx="164" cy="62" r="32" fill="none" stroke="#E4D9CC" stroke-width="2"/>
<text x="220" y="56" fill="#2A2420" font-size="32" font-weight="650">${escapeXml(name)}</text>
<text x="220" y="88" fill="#8A8178" font-size="18">${escapeXml(subtitle)}</text>
<text x="1180" y="68" fill="#2A2420" font-size="28" font-weight="650" text-anchor="end">${escapeXml(count)}</text>
<rect class="sweep" x="220" y="100" width="180" height="3" fill="#E2B15A"/>
</g>
</svg>
`;
}

const socials = [
  ['github', { zh: 'GitHub', en: 'GitHub' }],
  ['x', { zh: 'X', en: 'X' }],
  ['bilibili', { zh: '哔哩哔哩', en: 'Bilibili' }],
  ['douyin', { zh: '抖音', en: 'Douyin' }],
  ['xiaohongshu', { zh: '小红书', en: 'Xiaohongshu' }],
];

function addPerson(groups, version, label) {
  const login = githubLogin(version.author);
  if (!login) return;
  const key = login.toLowerCase();
  const group = groups.get(key) ?? {
    login,
    name: version.author.name || login,
    href: version.author.profiles.github,
    works: [],
    profiles: {},
  };
  group.works.push(label);
  for (const [profile] of socials) {
    const value = version.author?.profiles?.[profile];
    if (value && !group.profiles[profile]) group.profiles[profile] = value;
  }
  groups.set(key, group);
}

function socialLine(person, lang) {
  return socials.filter(([profile]) => person.profiles?.[profile]).map(([, label]) => label[lang]).join(' · ');
}

function ranked(groups, lang) {
  return [...groups.values()].sort((a, b) => b.works.length - a.works.length || a.name.localeCompare(b.name, lang, { sensitivity: 'base' }));
}

export function leaderboardGroups(reels) {
  return ['zh', 'en'].map(lang => {
    const groups = new Map();
    for (const reel of reels) {
      addPerson(groups, reel.champion, `${reel.id} · ${text(reel.champion.reelTitle, lang)}`);
    }
    return ranked(groups, lang);
  });
}

export function thanksGroups(reels) {
  return ['zh', 'en'].map(lang => {
    const groups = new Map();
    for (const reel of reels) {
      for (const version of reel.versions) {
        const name = version.version === 'original'
          ? text(version.reelTitle, lang)
          : (text(version.displayName, lang) || text(version.reelTitle, lang));
        addPerson(groups, version, `${reel.id} · ${name}`);
      }
    }
    return ranked(groups, lang);
  });
}

const iconDir = new URL('./board-icons/', import.meta.url);
const iconMarks = new Map();
const rowHeight = 124;
const identityPct = 30;
const iconPct = 5;
const countPct = 22;
const rowUnits = 990;
const asideRight = (1180 / 1300) * rowUnits;

async function iconMark(name) {
  if (iconMarks.has(name)) return iconMarks.get(name);
  const raw = (await readFile(new URL(`${name}.svg`, iconDir), 'utf8')).replace(/^\uFEFF/, '');
  const viewBox = raw.match(/viewBox="([^"]+)"/)?.[1] ?? '0 0 24 24';
  const fill = raw.match(/<svg[^>]*\sfill="([^"]+)"/)?.[1];
  const inner = raw.replace(/<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '').replace(/<title>[\s\S]*?<\/title>/g, '');
  const mark = { viewBox, inner: fill ? `<g fill="${fill}">${inner}</g>` : inner };
  iconMarks.set(name, mark);
  return mark;
}

function sliceSvg(width, body, last, corner) {
  const radius = 18;
  const clip = last && corner === 'left'
    ? `<path d="M0 0H${width}V${rowHeight}H${radius}Q0 ${rowHeight} 0 ${rowHeight - radius}Z"/>`
    : last && corner === 'right'
      ? `<path d="M0 0H${width}V${rowHeight - radius}Q${width} ${rowHeight} ${width - radius} ${rowHeight}H0Z"/>`
      : `<rect width="${width}" height="${rowHeight}"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 ${width} ${rowHeight}" width="${width}" height="${rowHeight}" role="img">
<style>
@keyframes sweep{0%,12%{transform:scaleX(0)}34%,76%{transform:scaleX(1)}100%{transform:scaleX(0)}}
.sweep{transform-box:fill-box;transform-origin:left center;animation:sweep 7s cubic-bezier(.6,0,.2,1) infinite}
@media (prefers-reduced-motion: reduce){*{animation:none!important}}
text{font-family:"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif}
</style>
<defs><clipPath id="slice">${clip}</clipPath></defs>
<g clip-path="url(#slice)">
<rect width="${width}" height="${rowHeight}" fill="#F6EFE6"/>
${body}
</g>
</svg>`;
}

function stored(files, prefix, svg) {
  const hash = createHash('sha256').update(svg).digest('hex').slice(0, 8);
  const file = `${prefix}-${hash}.svg`;
  files.set(file, svg);
  return file;
}

function boardImage(file, width, alt, href) {
  const img = `<img src="docs/images/boards/${file}" width="${width}%" alt="${escapeXml(alt)}" align="top">`;
  return href ? `<a href="${escapeXml(href)}">${img}</a>` : img;
}

async function paintThanks(lang, title, aside, people, countOf) {
  const files = new Map();
  const headFile = stored(files, `thanks-head-${lang}`, head(title, aside));
  const iconFiles = new Map();
  const parts = [boardImage(headFile, 99, `${title}${lang === 'zh' ? '，' : ', '}${aside}`)];
  for (const [index, person] of people.entries()) {
    const filled = socials.filter(([profile]) => person.profiles?.[profile]);
    const last = index === people.length - 1;
    const count = countOf(person.works.length, lang);
    const image = await avatar(person.login);
    const identity = sliceSvg(identityPct * 10, `
<rect width="6" height="${rowHeight}" fill="#C46A45"/>
<text x="24" y="74" fill="#C46A45" font-size="34" font-weight="700">${index + 1}</text>
<image href="data:${image.mime};base64,${image.data}" x="82" y="36" width="52" height="52" clip-path="url(#face)" preserveAspectRatio="xMidYMid slice"/>
<circle cx="108" cy="62" r="26" fill="none" stroke="#E4D9CC" stroke-width="2"/>
<text x="148" y="72" fill="#2A2420" font-size="28" font-weight="650">${escapeXml(person.name)}</text>
`, last, 'left').replace('</defs>', '<clipPath id="face"><circle cx="108" cy="62" r="26"/></clipPath></defs>');
    parts.push(boardImage(
      stored(files, `thanks-${lang}-${person.login.toLowerCase()}-id`, identity),
      identityPct,
      person.name,
      person.href,
    ));
    for (const [profile, label] of filled) {
      if (!iconFiles.has(profile)) {
        const mark = await iconMark(profile);
        const tileWidth = iconPct * 10;
        const glyph = 22;
        const tile = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${tileWidth} ${rowHeight}" width="${tileWidth}" height="${rowHeight}" role="img"><rect width="${tileWidth}" height="${rowHeight}" fill="#F6EFE6"/><svg x="4" y="${(rowHeight - glyph) / 2}" width="${glyph}" height="${glyph}" viewBox="${mark.viewBox}">${mark.inner}</svg></svg>`;
        iconFiles.set(profile, stored(files, `thanks-icon-${profile}`, tile));
      }
      parts.push(boardImage(iconFiles.get(profile), iconPct, label[lang], person.profiles[profile]));
    }
    const gapPct = 99 - identityPct - countPct - iconPct * filled.length;
    if (gapPct > 0) {
      const gapWidth = gapPct * 10;
      const bar = Math.max(48, gapWidth - 56);
      const sweep = `<rect class="sweep" x="${(gapWidth - bar) / 2}" y="60" width="${bar}" height="3" fill="#E2B15A" style="animation-delay:${index * 0.9}s"/>`;
      parts.push(boardImage(stored(files, `thanks-gap-${gapPct}`, sliceSvg(gapWidth, sweep, false)), gapPct, ''));
    }
    const countX = asideRight - (rowUnits - countPct * 10);
    const countSvg = sliceSvg(countPct * 10, `<text x="${countX}" y="74" fill="#2A2420" font-size="24" font-weight="650" text-anchor="end">${escapeXml(count)}</text>`, last, 'right');
    parts.push(boardImage(stored(files, `thanks-${lang}-${person.login.toLowerCase()}-count`, countSvg), countPct, count));
  }
  return { files, markup: `<p>${parts.join('')}</p>` };
}

async function paint(kind, lang, title, aside, people, countOf) {
  if (kind === 'thanks') return paintThanks(lang, title, aside, people, countOf);
  const files = new Map();
  files.set(`${kind}-head-${lang}.svg`, head(title, aside));
  const rows = [];
  for (const [index, person] of people.entries()) {
    const count = countOf(person.works.length, lang);
    const svg = rowSvg({
      rank: String(index + 1),
      name: person.name,
      subtitle: person.works.join(' · '),
      count,
      image: await avatar(person.login),
      last: index === people.length - 1,
    });
    const hash = createHash('sha256').update(svg).digest('hex').slice(0, 8);
    const file = `${kind}-${lang}-${person.login.toLowerCase()}-${hash}.svg`;
    files.set(file, svg);
    const comma = lang === 'zh' ? '，' : ', ';
    const alt = [person.name, count, person.works.join(comma)].join(comma);
    rows.push(`<a href="${person.href}"><img src="docs/images/boards/${file}" width="100%" alt="${escapeXml(alt)}" align="top"></a>`);
  }
  const comma = lang === 'zh' ? '，' : ', ';
  const markup = `<p><img src="docs/images/boards/${kind}-head-${lang}.svg" width="100%" alt="${escapeXml(`${title}${comma}${aside}`)}" align="top">${rows.join('')}</p>`;
  return { files, markup };
}

const labels = {
  leaderboard: {
    zh: ['踢馆排行榜', '按当前票数', (n) => n === 1 ? '1 卷' : `${n} 卷`],
    en: ['CHALLENGE BOARD', 'From current votes', (n) => n === 1 ? '1 reel' : `${n} reels`],
  },
  thanks: {
    zh: ['感谢作者', '按提交作品', (n) => n === 1 ? '1 份' : `${n} 份`],
    en: ['THANK YOU', 'By works shared', (n) => n === 1 ? '1 work' : `${n} works`],
  },
};

export async function writeBoards(reels) {
  const written = new Map();
  const markup = { leaderboard: {}, thanks: {} };
  const sets = {
    leaderboard: leaderboardGroups(reels),
    thanks: thanksGroups(reels),
  };
  for (const kind of ['leaderboard', 'thanks']) {
    for (const [index, lang] of ['zh', 'en'].entries()) {
      const [title, aside, countOf] = labels[kind][lang];
      const painted = await paint(kind, lang, title, aside, sets[kind][index], countOf);
      markup[kind][lang] = painted.markup;
      for (const [file, svg] of painted.files) written.set(file, svg);
    }
  }
  await rm(boardDir, { recursive: true, force: true });
  await mkdir(boardDir, { recursive: true });
  for (const [file, svg] of written) await writeFile(new URL(file, boardDir), svg);
  return markup;
}

export function replaceMarked(text, name, body) {
  const start = `<!-- ${name} -->`;
  const end = `<!-- /${name} -->`;
  const pattern = new RegExp(`${start}[\\s\\S]*?${end}`);
  if (!pattern.test(text)) throw new Error(`Missing ${start}`);
  return text.replace(pattern, `${start}\n${body.trim()}\n${end}`);
}
