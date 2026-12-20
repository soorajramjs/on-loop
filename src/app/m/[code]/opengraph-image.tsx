/* eslint-disable @next/next/no-img-element */
import { ImageResponse } from 'next/og';
import { SIGNS } from '@/lib/signs';
import { sharedMatch } from '@/lib/shared';
import { verdictFor } from '@/lib/link';
import { Brand, OG, ogFonts, small } from '@/lib/og';

export const size = OG;
export const contentType = 'image/png';
export const alt = 'A playlist match on On Loop';

export default async function Image({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const [d, F] = await Promise.all([sharedMatch(code), ogFonts()]);
  const font = F.serif;
  const card = (art: string | undefined, color: string, name: string, title: string, tilt: number) => (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', transform: `rotate(${tilt}deg)` }}>
      <div style={{ display: 'flex', width: 200, height: 270, borderRadius: 22, border: `4px solid ${color}`, background: '#141416', padding: 16, flexDirection: 'column', alignItems: 'center' }}>
        {art && <img src={small(art)} width={164} height={164} style={{ borderRadius: 82 }} alt="" />}
        <span style={{ color: '#f4f1ea', fontSize: 26, marginTop: 14, fontFamily: font, textAlign: 'center' }}>{title}</span>
      </div>
      <span style={{ color: 'rgba(255,255,255,.8)', fontSize: 24, marginTop: 14 }}>{name}</span>
    </div>
  );
  return new ImageResponse(
    <div style={{ width: '100%', height: '100%', display: 'flex', background: '#0d0d0d', padding: 56, fontFamily: F.sans }}>
      <div style={{ display: 'flex', gap: 10, alignItems: 'center', width: 480 }}>
        {d && card(d.me[0]?.art, SIGNS[d.mine].color, d.myName, SIGNS[d.mine].title, -6)}
        {d && card(d.them[0]?.art, SIGNS[d.theirs].color, d.theirName, SIGNS[d.theirs].title, 6)}
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', flex: 1, paddingLeft: 40 }}>
        <Brand />
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <span style={{ color: '#ff5a1f', fontSize: 22, fontWeight: 700, letterSpacing: 4 }}>{d ? `${d.myName} & ${d.theirName}`.toUpperCase() : 'DO OUR PLAYLISTS MATCH?'}</span>
          <span style={{ color: '#f4f1ea', fontSize: 150, lineHeight: 1, fontFamily: font }}>{d ? `${d.score}%` : ''}</span>
          <span style={{ color: '#f4f1ea', fontSize: 36, fontFamily: font, marginTop: 6 }}>{d ? verdictFor(d.score) : ''}</span>
        </div>
        <span style={{ color: '#fff', fontSize: 26, fontWeight: 700 }}>Do your playlists match?</span>
      </div>
    </div>,
    { ...OG, fonts: F.fonts },
  );
}
