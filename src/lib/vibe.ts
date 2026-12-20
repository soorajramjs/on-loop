// How each artist sounds, on three scales from 0 to 1 (after Greenberg et al. 2016: arousal, valence, depth):
//   energy  calm → loud and fast
//   bright  bittersweet or dark → happy and upbeat
//   depth   simple and catchy → layered, poetic, complex
// Switchboard rates artists it knows (it works for Tamil, Telugu, Punjabi… where store genres are only a language).
// Without it, or if it fails, genre rules fill in. Ratings are kept in memory per artist.
import { norm } from './kworb';

export type Vibe = { energy: number; bright: number; depth: number; src: 'ai' | 'genre' };
type V3 = [number, number, number];

// genre label → [energy, bright, depth]; first match wins
const GENRE: [RegExp, V3][] = [
  [/metal|hardcore|grunge/i, [.95, .2, .55]],
  [/punk|hard rock/i, [.85, .4, .45]],
  [/hip.?hop|rap|trap|drill/i, [.8, .5, .45]],
  [/dance|electronic|edm|house|techno/i, [.85, .75, .35]],
  [/punjabi|bhangra|reggaeton|latin/i, [.85, .75, .3]],
  [/k-?pop|j-?pop|^pop$|teen/i, [.7, .78, .3]],
  [/alternative|indie|psychedelic|prog/i, [.55, .4, .75]],
  [/rock/i, [.72, .45, .55]],
  [/r&b|soul|funk/i, [.5, .58, .5]],
  [/singer|songwriter|folk|acoustic/i, [.3, .45, .7]],
  [/jazz|blues|classical|carnatic|hindustani|ghazal|sufi|qawwali/i, [.35, .5, .9]],
  [/devotional|spiritual|new age|ambient|instrumental/i, [.25, .55, .7]],
  [/country/i, [.5, .6, .45]],
  [/soundtrack|bollywood|tamil|telugu|malayalam|kannada|indian|film/i, [.6, .55, .5]],
];
const MIDDLE: V3 = [.55, .55, .5];

export function genreVibe(genre: string, filmShare = 0): Vibe {
  const [e, b, d] = GENRE.find(([r]) => r.test(genre))?.[1] ?? MIDDLE;
  // film composers lean melodic and story-led
  return { energy: e, bright: b, depth: Math.min(1, d + filmShare * .1), src: 'genre' };
}

const memo = new Map<string, Vibe>();
const clamp = (n: number) => Math.max(0, Math.min(1, n));

type Ask = { name: string; genre: string; language: string; filmShare: number };

async function askSwitchboard(list: Ask[]): Promise<Map<string, V3>> {
  const out = new Map<string, V3>();
  const url = process.env.SWITCHBOARD_URL, key = process.env.SWITCHBOARD_KEY;
  if (!url || !key || !list.length) return out;
  try {
    const res = await fetch(url.replace(/\/$/, '') + '/chat/completions', {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${key}` },
      body: JSON.stringify({
        model: 'json', temperature: 0, max_tokens: 400,
        messages: [
          { role: 'system', content:
            'You rate how a music artist typically sounds, judging by their best-known songs. For each artist give three whole numbers from 1 to 5: ' +
            'energy (1 calm and slow, 5 loud and fast), brightness (1 sad, dark or bittersweet, 5 happy and upbeat), ' +
            'depth (1 simple and catchy, 5 layered, poetic or complex). If you do not know an artist, use 0 for all three. ' +
            'Use the whole range and compare against these fixed points (energy, brightness, depth): Arijit Singh 2,2,3; Lata Mangeshkar 2,3,4; ' +
            'Kishore Kumar 3,4,3; Taylor Swift 3,4,3; Dua Lipa 4,5,2; Karan Aujla 4,3,2; Metallica 5,1,3; Bon Iver 1,2,5; Radiohead 2,1,5; ' +
            'Coldplay 3,4,2; Norah Jones 1,3,3; Queen 4,4,4; A.R. Rahman 3,3,5; Bad Bunny 4,4,2; Phoebe Bridgers 1,1,4. ' +
            'Reply with JSON only: {"artists":[{"name":"...","energy":n,"brightness":n,"depth":n}]}' },
          { role: 'user', content: list.map(a => `${a.name} (${a.language}${a.genre ? `, ${a.genre}` : ''}${a.filmShare >= .3 ? ', film music' : ''})`).join('\n') },
        ],
      }),
      signal: AbortSignal.timeout(9000),
    });
    if (!res.ok) return out;
    const text: string = (await res.json()).choices?.[0]?.message?.content ?? '';
    const json = JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1)) as { artists?: { name: string; energy: number; brightness: number; depth: number }[] };
    for (const r of json.artists ?? []) {
      const v = [r.energy, r.brightness, r.depth].map(Number);
      if (v.every(n => n >= 1 && n <= 5)) out.set(norm(r.name), v.map(n => (n - 1) / 4) as V3);
    }
  } catch { /* fall back to genres */ }
  return out;
}

export async function vibesFor(artists: Ask[]): Promise<Vibe[]> {
  const missing = artists.filter(a => !memo.has(norm(a.name)));
  const rated = await askSwitchboard(missing);
  for (const a of missing) {
    const r = rated.get(norm(a.name));
    // only remember AI ratings; genre guesses get another chance at AI next time
    if (r) memo.set(norm(a.name), { energy: clamp(r[0]), bright: clamp(r[1]), depth: clamp(r[2]), src: 'ai' });
  }
  return artists.map(a => memo.get(norm(a.name)) ?? genreVibe(a.genre, a.filmShare));
}
