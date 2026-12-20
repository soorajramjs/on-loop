// The share card for "Do our playlists match?": two cards leaning on each other, and the score.
import type { MatchRead, Side } from '@/lib/types';
import { SIGNS } from '@/lib/signs';
import { loadImg, rr, wrap } from './Share';

function glyph(x: CanvasRenderingContext2D, path: string, cx: number, cy: number, size: number, color: string) {
  x.save(); x.translate(cx - size / 2, cy - size / 2); x.scale(size / 24, size / 24); x.fillStyle = color; x.fill(new Path2D(path), 'evenodd'); x.restore();
}

/** one card, drawn centred at (0,0), 400 × 640 */
function card(x: CanvasRenderingContext2D, s: Side, art: HTMLImageElement | null, serif: string, tight: string) {
  const S = SIGNS[s.sign], w = 400, h = 640, L = -w / 2, T = -h / 2;
  x.save(); x.shadowColor = 'rgba(0,0,0,.55)'; x.shadowBlur = 50; x.shadowOffsetY = 24; rr(x, L, T, w, h, 26); x.fillStyle = '#141416'; x.fill(); x.restore();
  rr(x, L, T, w, h, 26); x.lineWidth = 4; x.strokeStyle = S.color; x.stroke();
  rr(x, L + 14, T + 14, w - 28, h - 28, 16); x.lineWidth = 1.5; x.strokeStyle = S.color + '77'; x.stroke();
  x.textAlign = 'center';
  x.fillStyle = S.color; x.font = `700 20px ${tight}`; x.fillText(S.numeral.split('').join(' '), 0, T + 56);
  x.beginPath(); x.arc(0, T + 104, 30, 0, Math.PI * 2); x.fillStyle = S.color; x.fill(); glyph(x, S.glyph, 0, T + 104, 32, S.ink);
  // arched window
  const ww = 260, wh = 270, wx = -ww / 2, wy = T + 152;
  const arch = () => { x.beginPath(); x.moveTo(wx, wy + ww / 2); x.arc(0, wy + ww / 2, ww / 2, Math.PI, 0); x.lineTo(wx + ww, wy + wh); x.lineTo(wx, wy + wh); x.closePath(); };
  x.save(); arch(); x.clip(); x.fillStyle = '#222'; x.fillRect(wx, wy, ww, wh); if (art) { const z = Math.max(ww, wh); x.drawImage(art, -z / 2, wy + (wh - z) / 2, z, z); } x.restore();
  arch(); x.lineWidth = 2.5; x.strokeStyle = S.color; x.stroke();
  // name
  x.fillStyle = 'rgba(255,255,255,.7)'; x.font = `italic 400 26px ${serif}`; x.fillText('The', 0, wy + wh + 50);
  x.fillStyle = '#fff'; x.font = `400 50px ${serif}`;
  wrap(x, S.title.replace(/^The /, ''), w - 60).slice(0, 2).forEach((l, i) => x.fillText(l, 0, wy + wh + 100 + i * 50));
  x.textAlign = 'left';
}

export async function makePairCard(m: MatchRead): Promise<Blob | null> {
  await document.fonts.ready;
  const css = (v: string, f: string) => getComputedStyle(document.documentElement).getPropertyValue(v) || f;
  const tight = css('--font-tight', 'sans-serif'), body = css('--font-inter', 'sans-serif'), serif = css('--font-serif', 'serif');
  const c = document.createElement('canvas'); c.width = 1080; c.height = 1920; const x = c.getContext('2d')!;
  const [a1, a2] = await Promise.all([m.me, m.them].map(s => loadImg((s.artists[0]?.art ?? '').replace(/\d+x\d+bb/, '600x600bb'))));

  x.fillStyle = '#0d0d0e'; x.fillRect(0, 0, 1080, 1920);
  const g1 = x.createRadialGradient(250, 760, 10, 250, 760, 700); g1.addColorStop(0, SIGNS[m.me.sign].color + '30'); g1.addColorStop(1, 'rgba(13,13,14,0)');
  const g2 = x.createRadialGradient(830, 760, 10, 830, 760, 700); g2.addColorStop(0, SIGNS[m.them.sign].color + '30'); g2.addColorStop(1, 'rgba(13,13,14,0)');
  x.fillStyle = g1; x.fillRect(0, 0, 1080, 1920); x.fillStyle = g2; x.fillRect(0, 0, 1080, 1920);

  // logo
  x.strokeStyle = '#ff5a1f'; x.lineWidth = 8; x.beginPath(); x.arc(106, 116, 18, 0, Math.PI * 2); x.stroke(); x.fillStyle = '#ff5a1f'; x.beginPath(); x.arc(126, 96, 7, 0, Math.PI * 2); x.fill();
  x.fillStyle = '#fff'; x.font = `800 40px ${tight}`; x.fillText('on loop', 140, 130);
  x.fillStyle = 'rgba(255,255,255,.55)'; x.font = `500 24px ${body}`; x.fillText('by Sooraj Ram', 142, 166);
  x.textAlign = 'center'; x.fillStyle = 'rgba(255,255,255,.6)'; x.font = `700 28px ${tight}`; x.fillText('D O   O U R   P L A Y L I S T S   M A T C H ?', 540, 250);

  // two cards, leaning in
  x.save(); x.translate(345, 720); x.rotate(-.1); card(x, m.me, a1, serif, tight); x.restore();
  x.save(); x.translate(735, 740); x.rotate(.1); card(x, m.them, a2, serif, tight); x.restore();
  x.textAlign = 'center'; x.fillStyle = 'rgba(255,255,255,.85)'; x.font = `600 34px ${body}`;
  x.fillText('You', 300, 1110); x.fillText(m.them.name, 780, 1130);

  // score
  x.fillStyle = '#fff'; x.font = `400 260px ${serif}`; x.fillText(`${m.score}%`, 540, 1420);
  x.font = `400 54px ${serif}`;
  wrap(x, m.verdict, 900).slice(0, 2).forEach((l, i) => x.fillText(l, 540, 1510 + i * 62));
  x.fillStyle = 'rgba(255,255,255,.55)'; x.font = `500 30px ${body}`; x.fillText(m.pairTitle, 540, 1650);
  x.textAlign = 'left';

  rr(x, 90, 1740, 900, 110, 55); x.fillStyle = '#fff'; x.fill();
  x.fillStyle = '#111'; x.font = `800 40px ${tight}`; x.fillText('Do your playlists match?', 140, 1808);
  x.textAlign = 'right'; x.font = `600 28px ${body}`; x.fillStyle = '#666'; x.fillText(location.host, 940, 1806); x.textAlign = 'left';
  return new Promise(r => c.toBlob(b => r(b), 'image/png'));
}
