// Turns the text lines read from a music-app screenshot into likely artist names.
// Runs in the browser (no network): only the short candidate names are sent to the server to check.

export type OcrWord = { text: string; conf: number; x0: number; y0: number; h: number };
export type OcrLine = { text: string; conf: number; x0: number; y0: number; h: number; words?: OcrWord[] };

// app chrome, headers and buttons that are never artists
const UI = new Set([
  'home', 'search', 'your library', 'library', 'premium', 'create', 'explore', 'samples', 'shuffle', 'play', 'download', 'downloaded',
  'liked songs', 'recently played', 'history', 'playlist', 'playlists', 'songs', 'song', 'albums', 'album', 'artists', 'artist',
  'podcasts', 'today', 'yesterday', 'this week', 'last week', 'earlier', 'add to playlist', 'sort', 'filter', 'edit', 'share',
  'following', 'follow', 'followers', 'likes', 'views', 'more', 'see all', 'show all', 'now playing', 'up next', 'lyrics', 'related',
  'my music', 'my library', 'jiosaavn', 'spotify', 'youtube music', 'apple music', 'gaana', 'wynk', 'amazon music', 'pro', 'music',
  'single', 'ep', 'video', 'official video', 'remix', 'mix', 'radio', 'top songs', 'new releases', 'for you', 'listen now', 'browse',
  'find', 'alexa', 'now', 'tamil', 'hindi', 'telugu', 'malayalam', 'kannada', 'punjabi', 'english', 'bengali', 'marathi', 'bollywood', 'various artists',
]);

// single words from the UI list, to drop lines like "Shuffle Download" or "Home Search Your Library"
const UI_WORDS = new Set([...UI].flatMap(u => u.split(' ')).concat(['your', 'all', 'new', 'top']));

export const normName = (s: string) =>
  s.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();

/** Clean one OCR line: drop icons, times, counts and the explicit "E" badge. */
function clean(t: string) {
  return t
    .replace(/[|¦⋮“”"‘’`~^*_=<>{}\[\]]/g, ' ')
    .replace(/\b\d{1,2}:\d{2}(:\d{2})?\b/g, ' ')           // 3:21
    .replace(/\b\d+(\.\d+)?\s*[KkMmBb]?\s*(views|plays|likes|songs|min|hr|hours?)\b/gi, ' ')
    .replace(/^\s*[^A-Za-z0-9\u0080-\uffff]+/, '')          // leading icons
    .replace(/^\s*E\s+(?=[A-Z])/, '')                         // explicit badge
    .replace(/\b[lI]l(?=[a-z])/g, 'Il')                       // OCR reads a capital I as l: llaiyaraaja
    .replace(/[«»]+\s*$/, '')
    .replace(/\s+/g, ' ')
    .trim();
}

// "Artist · Album", "Artist • 3:21", "Artist - Album": what follows the dot is rarely an artist
const DOT = /\s+[•·∙●|«»]\s+|\s*[•«»·]\s*|\s+[-–—]\s+/;
// "Artist, Artist & Artist feat. Artist": every part is an artist
const JOIN = /,\s+|\s+&\s+|\s+x\s+|\s+(?:feat\.?|ft\.?|featuring|with)\s+/i;

const keep = (p: string) => {
  const n = normName(p);
  if (n.replace(/ /g, '').length < 3 || p.length > 40 || UI.has(n)) return false;
  if (/^(.)\1+$/.test(n.replace(/ /g, ''))) return false;              // 'qqq', 'ooo': icons
  if (n.split(' ').every(w => UI_WORDS.has(w))) return false;      // a row of buttons
  const letters = (p.match(/[A-Za-z\u0080-\uffff]/g) ?? []).length;
  if (letters < Math.max(2, p.length * .6)) return false;          // mostly digits or symbols
  if (n.split(' ').length > 5) return false;                        // a sentence, not a name
  return true;
};

/** Split a line into names with a weight: the main artist counts most, an album after "·" barely at all. */
function pieces(raw: string): { name: string; w: number }[] {
  const parts = raw.replace(/…/g, '...').split(DOT);
  const out: { name: string; w: number }[] = [];
  parts.forEach((part, i) => {
    part.split(JOIN).forEach((p, j) => {
      const cut = /\.{2,}(\s+\S{1,3})*\s*$/.test(p);                               // "Homesic…": cut off, can't be trusted
      const name = clean(p).replace(/[.\-–—:;,]+$/g, '').replace(/^[.\-–—:;,]+/g, '').trim();
      if (cut || !keep(name)) return;
      out.push({ name, w: i === 0 ? (j === 0 ? 1 : .6) : .15 });
    });
  });
  return out;
}

const median = (xs: number[]) => { const s = [...xs].sort((a, b) => a - b); return s[Math.floor(s.length / 2)] ?? 0; };

/**
 * Real screenshots carry row numbers, cover art text and icons. The song text sits in one column,
 * so keep confident words that start at that column's left edge, and rebuild each line from them.
 */
export function tidy(raw: OcrLine[]): OcrLine[] {
  if (!raw.some(l => l.words?.length)) return raw;
  const sure = raw.flatMap(l => l.words ?? []).filter(w => w.conf >= 80 && /[A-Za-z]{2,}/.test(w.text));
  if (sure.length < 6) return raw;
  // the left edge most lines start at
  const starts = new Map<number, number>();
  raw.forEach(l => { const w = (l.words ?? []).find(w => w.conf >= 80 && /[A-Za-z]/.test(w.text)); if (w) { const k = Math.round(w.x0 / 12); starts.set(k, (starts.get(k) ?? 0) + 1); } });
  const [col, hits] = [...starts.entries()].sort((a, b) => b[1] - a[1])[0];
  const edge = col * 12 - 24;
  const useCol = hits >= 4;
  return raw.map(l => {
    // icons read as short junk ('QQ', 'oO', 'ee'), so short words must be read with real confidence
    const all = (l.words ?? []).filter(w => (!useCol || w.x0 >= edge) && /\S/.test(w.text));
    const short = (w: OcrWord) => w.text.replace(/\W/g, '').length <= 3;
    const ws = all.filter((w, i) => {
      if (!short(w)) return w.conf >= 55;
      const next = all[i + 1];
      return w.conf >= 85 || (w.conf >= 55 && !!next && !short(next) && next.conf >= 55);  // "A Day", not a stray "QQ"
    });
    return { ...l, text: ws.map(w => w.text).join(' '), conf: ws.length ? 90 : 0, y0: ws.length ? Math.min(...ws.map(w => w.y0)) : l.y0, h: ws.length ? median(ws.map(w => w.h)) : 0 };
  }).filter(l => l.text);
}

/**
 * Every music app lays a song out as a tight pair: title, then the artist just below it,
 * with a bigger gap before the next song. So the second line of each pair is the artist.
 * Lines that stand alone (headers, tabs) count for little.
 */
export function artistCandidates(raw: OcrLine[], max = 10): string[] {
  const lines = tidy(raw).filter(l => l.text && l.conf >= 40).sort((a, b) => a.y0 - b.y0);
  if (!lines.length) return [];
  const medH = median(lines.map(l => l.h)) || 1;
  const groups: OcrLine[][] = [];
  for (const l of lines) {
    const g = groups[groups.length - 1], prev = g?.[g.length - 1];
    if (prev && l.y0 - prev.y0 < medH * 2.2) g.push(l); else groups.push([l]);
  }
  const paired = groups.filter(g => g.length >= 2).length >= 2;

  const score = new Map<string, { name: string; n: number; first: number }>();
  let i = 0;
  for (const g of groups) g.forEach((l, k) => {
    // title line → barely counts; the line(s) under it → the artist
    const role = !paired ? .6 : g.length === 1 ? .3 : k === 0 ? .1 : 1;
    for (const { name, w } of pieces(l.text)) {
      const key = normName(name), v = role * w;
      const s = score.get(key);
      if (s) s.n += v; else score.set(key, { name, n: v, first: i });
    }
    i++;
  });
  // fold misread copies of one name ("ADay To Remember", "Day To Remember") into the best-read one
  const ranked = [...score.values()].sort((a, b) => b.n - a.n || a.first - b.first);
  const merged: typeof ranked = [];
  const tight = (x: string) => normName(x).replace(/ /g, '');
  for (const c of ranked) {
    const twin = merged.find(m => similarity(tight(m.name), tight(c.name)) >= .7 || (tight(c.name).length >= 6 && tight(m.name).includes(tight(c.name))));
    if (twin) twin.n += c.n; else merged.push({ ...c });
  }
  // only names that showed up on an artist line are worth checking; titles and albums stop here
  return merged.sort((a, b) => b.n - a.n || a.first - b.first).filter(c => c.n >= .5).slice(0, max).map(c => c.name);
}

/** How alike two names are, 0..1 (OCR drops or swaps letters). */
export function similarity(a: string, b: string) {
  a = normName(a); b = normName(b);
  if (a === b) return 1;
  if (!a || !b) return 0;
  const m = a.length, n = b.length, d = Array.from({ length: m + 1 }, (_, i) => [i, ...Array(n).fill(0)]);
  for (let j = 1; j <= n; j++) d[0][j] = j;
  for (let i = 1; i <= m; i++) for (let j = 1; j <= n; j++)
    d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return 1 - d[m][n] / Math.max(m, n);
}
