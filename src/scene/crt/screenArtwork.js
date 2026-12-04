import { i18n, titleOf } from '../../i18n.js';

export function drawIdle(ctx, { width: w, height: h }, standby) {
  ctx.fillStyle = '#050505';
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = 'rgba(234,232,227,0.045)';
  for (let i = 0; i < 48; i += 1) {
    ctx.fillRect(Math.random() * w, Math.random() * h, 2, 1);
  }
  const y = (performance.now() * 0.05) % h;
  ctx.fillStyle = 'rgba(234,232,227,0.05)';
  ctx.fillRect(0, y, w, 3);
  const vg = ctx.createRadialGradient(w / 2, h / 2, w * 0.08, w / 2, h / 2, w * 0.62);
  vg.addColorStop(0, 'rgba(0,0,0,0)');
  vg.addColorStop(1, 'rgba(0,0,0,0.72)');
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, w, h);
  if (standby) {
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '500 58px "JetBrains Mono", "Microsoft YaHei", sans-serif';
    ctx.fillStyle = '#b1aa99';
    ctx.fillText(i18n.t('standby'), w / 2, h / 2);
  }
}

export function drawFallback(ctx, { width: w, height: h }, entry, time) {
  ctx.fillStyle = '#070708';
  ctx.fillRect(0, 0, w, h);

  const x1 = w * (0.38 + Math.sin(time * 0.17) * 0.16);
  const y1 = h * (0.46 + Math.cos(time * 0.13) * 0.1);
  const g1 = ctx.createRadialGradient(x1, y1, 20, x1, y1, w * 0.55);
  g1.addColorStop(0, 'rgba(196,168,126,0.42)');
  g1.addColorStop(0.5, 'rgba(92,64,42,0.14)');
  g1.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g1;
  ctx.fillRect(0, 0, w, h);

  const x2 = w * (0.68 + Math.sin(time * 0.09 + 1.7) * 0.08);
  const y2 = h * (0.32 + Math.cos(time * 0.11) * 0.08);
  const g2 = ctx.createRadialGradient(x2, y2, 10, x2, y2, w * 0.32);
  g2.addColorStop(0, 'rgba(160,176,184,0.16)');
  g2.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g2;
  ctx.fillRect(0, 0, w, h);

  ctx.fillStyle = 'rgba(234,232,227,0.05)';
  ctx.fillRect(0, h * (0.42 + Math.sin(time * 0.23) * 0.28), w, 2);

  const vg = ctx.createRadialGradient(w / 2, h / 2, h * 0.18, w / 2, h / 2, h * 0.75);
  vg.addColorStop(0, 'rgba(0,0,0,0)');
  vg.addColorStop(1, 'rgba(0,0,0,0.7)');
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, w, h);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#EAE8E3';
  ctx.font = '500 68px "Cormorant Garamond", serif';
  wrapTitle(ctx, titleOf(entry), w / 2, h * 0.46, w * 0.72);
  ctx.font = '400 18px "JetBrains Mono", monospace';
  ctx.fillStyle = '#6E6D6A';
  ctx.fillText(i18n.t('procedural'), w / 2, h * 0.78);
}

function wrapTitle(ctx, title, x, y, maxWidth) {
  const words = title.includes(' ') ? title.split(' ') : [...title];
  const joiner = title.includes(' ') ? ' ' : '';
  const lines = [];
  let line = '';
  for (const word of words) {
    const test = line ? `${line}${joiner}${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else line = test;
  }
  if (line) lines.push(line);
  const lineHeight = 74;
  const start = y - ((lines.length - 1) * lineHeight) / 2;
  lines.forEach((text, i) => ctx.fillText(text, x, start + i * lineHeight));
}
