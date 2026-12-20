// Shared bits for the link-preview images (WhatsApp, iMessage, X…): 1200 x 630.
export const OG = { width: 1200, height: 630 };

// Fonts for the preview images, from Google Fonts. If they can't be reached the default font is used.
async function googleFont(family: string, weight = 400): Promise<ArrayBuffer | null> {
  try {
    const css = await (await fetch(`https://fonts.googleapis.com/css2?family=${family.replace(/ /g, '+')}:wght@${weight}`, { next: { revalidate: 86400 * 30 } })).text();
    const url = /src: url\((.+?)\) format\('(opentype|truetype)'\)/.exec(css)?.[1];
    return url ? await (await fetch(url)).arrayBuffer() : null;
  } catch { return null; }
}

export async function ogFonts() {
  const [serif, sans, bold] = await Promise.all([googleFont('Instrument Serif'), googleFont('Inter Tight', 500), googleFont('Inter Tight', 800)]);
  const fonts = [
    ...(sans ? [{ name: 'Sans', data: sans, weight: 500 as const, style: 'normal' as const }] : []),
    ...(bold ? [{ name: 'Sans', data: bold, weight: 800 as const, style: 'normal' as const }] : []),
    ...(serif ? [{ name: 'Serif', data: serif, weight: 400 as const, style: 'normal' as const }] : []),
  ];
  return { fonts: fonts.length ? fonts : undefined, serif: serif ? 'Serif' : 'sans-serif', sans: sans ? 'Sans' : 'sans-serif' };
}

export function Brand() {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
      <div style={{ width: 30, height: 30, borderRadius: 30, border: '7px solid #ff5a1f', display: 'flex' }} />
      <div style={{ display: 'flex', flexDirection: 'column' }}>
        <span style={{ color: '#fff', fontSize: 30, fontWeight: 800, letterSpacing: -1 }}>on loop</span>
        <span style={{ color: 'rgba(255,255,255,.55)', fontSize: 16 }}>by Sooraj Ram</span>
      </div>
    </div>
  );
}

export const small = (art: string) => art.replace(/\d+x\d+bb/, '300x300bb');
