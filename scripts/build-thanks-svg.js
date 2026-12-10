import { writeFile } from 'node:fs/promises';

const people = [
  {
    file: 'density',
    rank: '1',
    name: 'Density',
    zh: '01 · 无尽泳池 · 02 · 黑玻璃湾',
    en: '01 · Infinite Poolrooms · 02 · Blackglass Sound',
    countZh: '2 份',
    countEn: '2 works',
    github: 'EVEDensity',
    last: false,
  },
  {
    file: 'auraunii',
    rank: '2',
    name: 'auraunii',
    zh: '02 · 风暴灯塔 · 一镜到底',
    en: '02 · Storm Lighthouse · One Take',
    countZh: '1 份',
    countEn: '1 work',
    github: 'auraunii',
    last: false,
  },
  {
    file: 'qwjcool',
    rank: '3',
    name: 'qwjcool',
    zh: '02 · 风暴灯塔',
    en: '02 · Storm Lighthouse',
    countZh: '1 份',
    countEn: '1 work',
    github: 'rqwj',
    last: true,
  },
];

const style = `<style>
@keyframes sweep{0%,12%{transform:scaleX(0)}34%,76%{transform:scaleX(1)}100%{transform:scaleX(0)}}
.sweep{transform-box:fill-box;transform-origin:left center;animation:sweep 7s cubic-bezier(.6,0,.2,1) infinite}
@media (prefers-reduced-motion: reduce){*{animation:none!important}}
text{font-family:"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif}
</style>`;

function head(title, aside) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1300 84" width="1300" height="84" role="img">
<style>
@keyframes tick{0%,45%{opacity:1}55%,100%{opacity:.35}}
.tick{animation:tick 1.6s steps(1) infinite}
@media (prefers-reduced-motion: reduce){*{animation:none!important}}
text{font-family:"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif}
</style>
<defs><clipPath id="thanks-head"><path d="M22 0H1278Q1300 0 1300 22V84H0V22Q0 0 22 0Z"/></clipPath></defs>
<g clip-path="url(#thanks-head)">
<rect width="1300" height="84" fill="#F6EFE6"/>
<rect width="8" height="84" fill="#C46A45"/>
<rect class="tick" x="48" y="34" width="14" height="14" fill="#C46A45"/>
<text x="76" y="48" fill="#9C341F" font-size="22" font-weight="700" letter-spacing="3">${title}</text>
<text x="1180" y="48" fill="#8A8178" font-size="18" text-anchor="end">${aside}</text>
</g>
</svg>
`;
}

function row(person, lang) {
  const data = awaitImage.get(person.github);
  const clip = person.last
    ? '<path d="M0 0H1300V102Q1300 124 1278 124H22Q0 124 0 102Z"/>'
    : '<rect width="1300" height="124"/>';
  const subtitle = lang === 'en' ? person.en : person.zh;
  const count = lang === 'en' ? person.countEn : person.countZh;
  return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 1300 124" width="1300" height="124" role="img">
${style}
<defs>
<clipPath id="thanks-card">${clip}</clipPath>
<clipPath id="thanks-face"><circle cx="164" cy="62" r="32"/></clipPath>
</defs>
<g clip-path="url(#thanks-card)">
<rect width="1300" height="124" fill="#F6EFE6"/>
<rect width="8" height="124" fill="#C46A45"/>
<text x="48" y="76" fill="#C46A45" font-size="42" font-weight="700">${person.rank}</text>
<image href="data:image/png;base64,${data}" x="132" y="30" width="64" height="64" clip-path="url(#thanks-face)" preserveAspectRatio="xMidYMid slice"/>
<circle cx="164" cy="62" r="32" fill="none" stroke="#E4D9CC" stroke-width="2"/>
<text x="220" y="56" fill="#2A2420" font-size="32" font-weight="650">${person.name}</text>
<text x="220" y="88" fill="#8A8178" font-size="18">${subtitle}</text>
<text x="1180" y="68" fill="#2A2420" font-size="28" font-weight="650" text-anchor="end">${count}</text>
<rect class="sweep" x="220" y="100" width="180" height="3" fill="#E2B15A"/>
</g>
</svg>
`;
}

const awaitImage = new Map();
for (const person of people) {
  const response = await fetch(`https://github.com/${person.github}.png?size=128`);
  if (!response.ok) throw new Error(`Could not load GitHub avatar for ${person.github}`);
  awaitImage.set(person.github, Buffer.from(await response.arrayBuffer()).toString('base64'));
}

await writeFile('docs/images/thanks-head.svg', head('感谢作者', '按提交作品'));
await writeFile('docs/images/thanks-head-en.svg', head('THANK YOU', 'By works shared'));
for (const person of people) {
  await writeFile(`docs/images/thanks-row-${person.file}.svg`, row(person, 'zh'));
  await writeFile(`docs/images/thanks-row-${person.file}-en.svg`, row(person, 'en'));
}
