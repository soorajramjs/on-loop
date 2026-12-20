'use client';
/* eslint-disable @next/next/no-img-element */
import { useEffect, useState } from 'react';
import gsap from 'gsap';
export type CardData = { kicker: string; title: string; subtitle?: string; covers: string[]; stats: { n: string; label: string }[]; color: string; shareText: string };

const loadImg = (src: string) => new Promise<HTMLImageElement | null>(r => { const i = new Image(); i.crossOrigin = 'anonymous'; i.onload = () => r(i); i.onerror = () => r(null); i.src = src; });
function rr(x: CanvasRenderingContext2D, X: number, Y: number, w: number, h: number, r: number) {
  x.beginPath(); x.moveTo(X + r, Y); x.arcTo(X + w, Y, X + w, Y + h, r); x.arcTo(X + w, Y + h, X, Y + h, r); x.arcTo(X, Y + h, X, Y, r); x.arcTo(X, Y, X + w, Y, r); x.closePath();
}
function wrap(x: CanvasRenderingContext2D, text: string, max: number) {
  const words = text.split(' '), lines: string[] = []; let line = '';
  for (const w of words) { const t = line ? line + ' ' + w : w; if (x.measureText(t).width > max && line) { lines.push(line); line = w; } else line = t; }
  if (line) lines.push(line); return lines;
}

export { rr, wrap, loadImg };

export async function makeCard(card: CardData): Promise<Blob | null> {
  await document.fonts.ready;
  const tight = getComputedStyle(document.documentElement).getPropertyValue('--font-tight') || 'sans-serif';
  const body = getComputedStyle(document.documentElement).getPropertyValue('--font-inter') || 'sans-serif';
  const c = document.createElement('canvas'); c.width = 1080; c.height = 1920; const x = c.getContext('2d')!;
  const one = card.covers.length === 1, px = one ? '600x600bb' : '400x400bb';
  const imgs = await Promise.all(card.covers.map(a => loadImg(a.replace(/\d+x\d+bb/, px))));
  const accent = card.color;

  x.fillStyle = '#0d0d0d'; x.fillRect(0, 0, 1080, 1920);
  if (imgs[0]) { x.save(); x.filter = 'blur(80px) saturate(1.4)'; x.globalAlpha = .55; x.drawImage(imgs[0], -300, -200, 1680, 1680); x.restore(); }
  const g = x.createLinearGradient(0, 0, 0, 1920); g.addColorStop(0, 'rgba(13,13,13,.2)'); g.addColorStop(.6, 'rgba(13,13,13,.88)'); g.addColorStop(1, '#0d0d0d'); x.fillStyle = g; x.fillRect(0, 0, 1080, 1920);
  // logo
  x.strokeStyle = '#ff5a1f'; x.lineWidth = 10; x.beginPath(); x.arc(100, 120, 22, 0, Math.PI * 2); x.stroke(); x.fillStyle = '#ff5a1f'; x.beginPath(); x.arc(124, 96, 9, 0, Math.PI * 2); x.fill();
  x.fillStyle = '#fff'; x.font = `800 46px ${tight}`; x.fillText('on loop', 140, 136);
  x.fillStyle = 'rgba(255,255,255,.6)'; x.font = `500 26px ${body}`; x.fillText('by Sooraj Ram', 142, 176);
  // fanned covers
  const n = imgs.length, mid = (n - 1) / 2;
  const half = one ? 250 : 170;
  imgs.forEach((im, i) => { x.save(); x.translate(540 + (i - mid) * 150, (one ? 500 : 520) + Math.abs(i - mid) * 30); x.rotate(one ? -.04 : (i - mid) * .12); x.shadowColor = 'rgba(0,0,0,.6)'; x.shadowBlur = 40; x.shadowOffsetY = 20; rr(x, -half, -half, half * 2, half * 2, 24); x.fillStyle = '#222'; x.fill(); x.clip(); if (im) x.drawImage(im, -half, -half, half * 2, half * 2); x.restore(); });
  // text is laid out from the bottom up, so a long title never runs into the stats or the footer
  const stats = card.stats.slice(0, 3);
  const statsTop = 1630 - (stats.length - 1) * 102;
  let size = 132;
  x.font = `900 ${size}px ${tight}`;
  let lines = wrap(x, card.title, 900);
  if (lines.length > 2) { size = 112; x.font = `900 ${size}px ${tight}`; lines = wrap(x, card.title, 900); }
  lines = lines.slice(0, 3);
  const lh = size * .97;
  const subY = statsTop - 100;
  const titleLast = card.subtitle ? subY - 78 : statsTop - 112;
  const titleFirst = titleLast - (lines.length - 1) * lh;
  x.fillStyle = 'rgba(255,255,255,.75)'; x.font = `700 40px ${tight}`; x.fillText(card.kicker, 90, titleFirst - size * .85 - 24);
  x.fillStyle = '#fff'; x.font = `900 ${size}px ${tight}`;
  lines.forEach((l, i) => x.fillText(l, 84, titleFirst + i * lh));
  if (card.subtitle) { x.fillStyle = 'rgba(255,255,255,.8)'; x.font = `600 40px ${body}`; let t = card.subtitle; while (x.measureText(t).width > 900 && t.length > 4) t = t.slice(0, -2); x.fillText(t === card.subtitle ? t : t + '…', 90, subY); }
  // stats
  stats.forEach((s, i) => {
    const y = statsTop + i * 102; x.fillStyle = 'rgba(255,255,255,.14)'; x.fillRect(90, y - 70, 900, 2);
    x.fillStyle = accent; x.font = `900 56px ${tight}`; x.fillText(s.n, 90, y); const w = x.measureText(s.n).width;
    x.fillStyle = '#fff'; x.font = `500 38px ${body}`; let label = s.label; while (x.measureText(label).width > 860 - w && label.length > 4) label = label.slice(0, -2); x.fillText(label === s.label ? label : label + '…', 90 + w + 24, y);
  });
  rr(x, 90, 1700, 900, 120, 60); x.fillStyle = '#fff'; x.fill();
  x.fillStyle = '#111'; x.font = `800 44px ${tight}`; x.fillText("What's on your loop?", 140, 1774);
  x.font = `600 34px ${body}`; x.fillStyle = '#666'; x.textAlign = 'right'; x.fillText(location.host, 950, 1772); x.textAlign = 'left';
  return new Promise(r => c.toBlob(b => r(b), 'image/png'));
}

/** `make` draws the card; it must be stable (useCallback) so the card isn't redrawn on every render. */
export default function Share({ make, shareText, link, onClose }: { make: () => Promise<Blob | null>; shareText: string; link?: string; onClose: () => void }) {
  const [url, setUrl] = useState<string | null>(null);
  const [blob, setBlob] = useState<Blob | null>(null);
  const [note, setNote] = useState('');
  const [copied, setCopied] = useState(false);
  const message = `${shareText} ${link ?? location.origin}`;
  async function copy() {
    if (!link) return;
    await navigator.clipboard?.writeText(link).catch(() => {});
    setCopied(true); setTimeout(() => setCopied(false), 1800);
  }
  useEffect(() => {
    gsap.fromTo('.modal-in', { y: 30, opacity: 0 }, { y: 0, opacity: 1, duration: .5, ease: 'power3.out' });
    let u = '';
    make().then(b => { if (!b) return; setBlob(b); u = URL.createObjectURL(b); setUrl(u); });
    return () => { if (u) URL.revokeObjectURL(u); };
  }, [make]);

  async function share() {
    if (!blob) return;
    const file = new File([blob], 'on-loop.png', { type: 'image/png' });
    if (navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file], title: 'My music on loop', text: message }).catch(() => {}); }
    else { await navigator.clipboard?.writeText(message).catch(() => {}); setNote('Copied a message with the link. Paste it with your card.'); }
  }

  return (
    <div className="modal" onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="modal-in">
        <button className="mclose" onClick={onClose} aria-label="Close">✕</button>
        <div className="cardprev">{url ? <img src={url} alt="Your On Loop card" /> : <div className="cardwait">Making your card…</div>}</div>
        <div className="mside">
          <h3>Your card is ready</h3>
          <p>Story-sized (1080 × 1920), made for Instagram, WhatsApp status or a group chat.</p>
          <a className="play" href={url ?? undefined} download="on-loop.png" aria-disabled={!url}>Download card</a>
          <button className="ghost" onClick={share} disabled={!blob}>Share…</button>
          {link && (
            <div className="linkbox">
              <span>Or send the link</span>
              <div className="linkrow">
                <input readOnly value={link.replace(/^https?:\/\//, '')} onFocus={e => e.target.select()} aria-label="Share link" />
                <button onClick={copy}>{copied ? 'Copied' : 'Copy link'}</button>
              </div>
              <a className="wa" href={`https://wa.me/?text=${encodeURIComponent(message)}`} target="_blank" rel="noopener noreferrer">
                <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden><path fill="currentColor" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8s-.4-.1-.6.1-.7.8-.8 1-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.3-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6a2.7 2.7 0 0 0 1.8-1.3 2.2 2.2 0 0 0 .1-1.3c0-.1-.2-.2-.5-.3z" /></svg>
                Send on WhatsApp
              </a>
              <p className="fine">Whoever opens it sees your result and can check if your playlists match. Nothing is stored: the link carries it.</p>
            </div>
          )}
          {note && <p className="fine">{note}</p>}
        </div>
      </div>
    </div>
  );
}
