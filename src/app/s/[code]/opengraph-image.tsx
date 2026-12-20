/* eslint-disable @next/next/no-img-element */
import { ImageResponse } from 'next/og';
import { SIGNS } from '@/lib/signs';
import { sharedSign } from '@/lib/shared';
import { Brand, OG, ogFonts, small } from '@/lib/og';

export const size = OG;
export const contentType = 'image/png';
export const alt = 'A playlist sign on On Loop';

export default async function Image({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const [d, F] = await Promise.all([sharedSign(code), ogFonts()]);
  const S = d ? SIGNS[d.sign] : null, R = d ? SIGNS[d.rising] : null;
  return new ImageResponse(
    <div style={{ width: '100%', height: '100%', display: 'flex', background: '#0d0d0d', padding: 56, fontFamily: F.sans }}>
      <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', width: 640 }}>
        <Brand />
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <span style={{ color: S?.color ?? '#ff5a1f', fontSize: 22, fontWeight: 700, letterSpacing: 4 }}>MY PLAYLIST SIGN</span>
          <span style={{ color: '#f4f1ea', fontSize: 104, lineHeight: 1, marginTop: 14, fontFamily: F.serif }}>{S?.title ?? 'On Loop'}</span>
          {S && <span style={{ color: 'rgba(255,255,255,.75)', fontSize: 26, marginTop: 22 }}>{S.traits.join('  ·  ')}</span>}
          {R && <span style={{ color: 'rgba(255,255,255,.6)', fontSize: 24, marginTop: 12 }}>B-side: {R.title}</span>}
        </div>
        <span style={{ color: '#fff', fontSize: 26, fontWeight: 700 }}>What&apos;s your playlist sign?</span>
      </div>
      <div style={{ display: 'flex', flexWrap: 'wrap', alignContent: 'center', justifyContent: 'center', gap: 14, flex: 1 }}>
        {(d?.artists ?? []).map(a => <img key={a.id} src={small(a.art)} width={160} height={160} style={{ borderRadius: 16, border: `3px solid ${S?.color ?? '#333'}` }} alt="" />)}
      </div>
    </div>,
    { ...OG, fonts: F.fonts },
  );
}
