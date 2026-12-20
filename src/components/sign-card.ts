// The share card for a playlist sign: 1080 × 1920, the sign name over the sound print.
import type { Read } from '@/lib/types';
import { SIGNS } from '@/lib/signs';
import { METERS, soundRings } from '@/lib/soundprint';
import { loadImg, rr, wrap } from './Share';

const MID = { energy: .5, bright: .5, depth: .5 };
const pos = (v: number) => Math.max(.06, Math.min(.94, .5 + (v - .5) * 1.8));

export async function makeSignCard(read: Read): Promise<Blob | null> {
  await document.fonts.ready;
  const css = (v: string, f: string) => getComputedStyle(document.documentElement).getPropertyValue(v) || f;
  const tight = css('--font-tight', 'sans-serif'), body = css('--font-inter', 'sans-serif'), serif = css('--font-serif', 'serif');
  const S = SIGNS[read.sign], B = SIGNS[read.rising];
  const c = document.createElement('canvas'); c.width = 1080; c.height = 1920; const x = c.getContext('2d')!;
  const imgs = await Promise.all(read.artists.map(a => loadImg(a.art.replace(/\d+x\d+bb/, '300x300bb'))));

  x.fillStyle = '#0b0b0c'; x.fillRect(0, 0, 1080, 1920);
  const wash = x.createRadialGradient(900, 160, 20, 900, 160, 1000); wash.addColorStop(0, S.color + '3a'); wash.addColorStop(1, 'rgba(11,11,12,0)');
  x.fillStyle = wash; x.fillRect(0, 0, 1080, 1920);

  // logo
  x.strokeStyle = '#ff5a1f'; x.lineWidth = 8; x.beginPath(); x.arc(106, 116, 18, 0, Math.PI * 2); x.stroke(); x.fillStyle = '#ff5a1f'; x.beginPath(); x.arc(126, 96, 7, 0, Math.PI * 2); x.fill();
  x.fillStyle = '#fff'; x.font = `800 40px ${tight}`; x.fillText('on loop', 140, 130);
  x.fillStyle = 'rgba(255,255,255,.55)'; x.font = `500 24px ${body}`; x.fillText('by Sooraj Ram', 142, 166);

  // sign name
  x.fillStyle = S.color; x.font = `700 30px ${tight}`; x.fillText('M Y   P L A Y L I S T   S I G N', 90, 250);
  let size = 150; x.font = `400 ${size}px ${serif}`;
  let lines = wrap(x, S.title, 900);
  if (lines.length > 2) { size = 124; x.font = `400 ${size}px ${serif}`; lines = wrap(x, S.title, 900); }
  x.fillStyle = '#fff';
  lines.slice(0, 3).forEach((l, i) => x.fillText(l, 84, 250 + size * .95 + i * size * .9));
  const y = 250 + size * .95 + (Math.min(3, lines.length) - 1) * size * .9 + 70;
  x.fillStyle = 'rgba(255,255,255,.75)'; x.font = `500 34px ${body}`;
  x.fillText(S.traits.join('  ·  '), 90, y);

  // the sleeve: sound print, artists, meters
  const top = y + 60, L = 90, W = 900, H = 1640 - top;
  rr(x, L, top, W, H, 14); x.fillStyle = '#121214'; x.fill(); x.lineWidth = 2; x.strokeStyle = '#2a2a2e'; x.stroke();
  x.fillStyle = '#8c8c86'; x.font = `700 22px ${tight}`; x.fillText('S O U N D   P R I N T', L + 40, top + 56);
  x.textAlign = 'right'; x.fillText(`${read.artists.length}  A R T I S T S`, L + W - 40, top + 56); x.textAlign = 'left';
  const ps = Math.min(520, H - 480), px = 540 - ps / 2, py = top + 80;
  const rings = soundRings(read.artists.map(a => a.v ?? MID), ps);
  rings.forEach((r, i) => {
    x.beginPath(); r.forEach(([a, b], j) => (j ? x.lineTo(px + a, py + b) : x.moveTo(px + a, py + b))); x.closePath();
    x.globalAlpha = .45 + (i / rings.length) * .55; x.strokeStyle = S.color; x.lineWidth = i === rings.length - 1 ? 4 : 3; x.stroke();
  });
  x.globalAlpha = 1; x.fillStyle = S.color; x.beginPath(); x.arc(540, py + ps / 2, 12, 0, Math.PI * 2); x.fill();

  // artists
  const ay = py + ps + 30, sz = 130, gap = (W - 80 - sz * 5) / 4;
  imgs.forEach((im, i) => {
    const ax = L + 40 + i * (sz + gap);
    x.save(); rr(x, ax, ay, sz, sz, 8); x.clip(); x.fillStyle = '#222'; x.fillRect(ax, ay, sz, sz); if (im) x.drawImage(im, ax, ay, sz, sz); x.restore();
  });
  // meters
  let my = ay + sz + 60;
  for (const m of METERS) {
    x.fillStyle = '#a3a39c'; x.font = `500 26px ${body}`; x.fillText(m.left, L + 40, my + 9);
    x.textAlign = 'right'; x.fillText(m.right, L + W - 40, my + 9); x.textAlign = 'left';
    const bx = L + 230, bw = W - 230 - 180;
    x.fillStyle = '#2e2e33'; x.fillRect(bx, my - 2, bw, 4);
    x.fillStyle = S.color; x.beginPath(); x.arc(bx + bw * pos(read.vibe[m.key]), my, 13, 0, Math.PI * 2); x.fill();
    my += 58;
  }

  // B-side
  x.fillStyle = 'rgba(255,255,255,.85)'; x.font = `500 34px ${body}`;
  x.fillText('B-side: ', 90, 1690); const w = x.measureText('B-side: ').width;
  x.font = `italic 400 44px ${serif}`; x.fillStyle = B.color; x.fillText(B.title, 90 + w, 1692);

  // footer
  rr(x, 90, 1740, 900, 110, 55); x.fillStyle = '#fff'; x.fill();
  x.fillStyle = '#111'; x.font = `800 40px ${tight}`; x.fillText("What's your playlist sign?", 140, 1808);
  x.textAlign = 'right'; x.font = `600 28px ${body}`; x.fillStyle = '#666'; x.fillText(location.host, 940, 1806); x.textAlign = 'left';
  return new Promise(r => c.toBlob(b => r(b), 'image/png'));
}
