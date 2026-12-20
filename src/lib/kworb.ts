// Spotify monthly listeners for the top 5,000 artists worldwide, from kworb.net's public pages.
// kworb is an unofficial mirror (robots.txt allows all). We read it at most once a day and cache it.
const PAGES = ['https://kworb.net/spotify/listeners.html', 'https://kworb.net/spotify/listeners2.html'];

export const norm = (s: string) =>
  s.toLowerCase().replace(/ł/g, 'l').replace(/ø/g, 'o').replace(/æ/g, 'ae').replace(/ß/g, 'ss').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/&amp;/g, '&').replace(/[^a-z0-9]+/g, ' ').trim();

let memo: { at: number; map: Map<string, { listeners: number; rank: number }> } | null = null;

export async function listenerMap() {
  if (memo && Date.now() - memo.at < 6 * 3600 * 1000) return memo.map;
  const map = new Map<string, { listeners: number; rank: number }>();
  for (const url of PAGES) {
    try {
      const res = await fetch(url, { next: { revalidate: 86400 } });
      if (!res.ok) continue;
      const html = await res.text();
      const row = /<tr><td>(\d+)<\/td><td class="text"><div><a [^>]*>([^<]+)<\/a><\/div><\/td><td>([\d,]+)<\/td>/g;
      let m: RegExpExecArray | null;
      while ((m = row.exec(html))) map.set(norm(m[2]), { rank: +m[1], listeners: +m[3].replace(/,/g, '') });
    } catch { /* kworb down: reads still work, just without rarity */ }
  }
  if (map.size) memo = { at: Date.now(), map };
  return map;
}

export async function listenersFor(name: string) {
  const map = await listenerMap();
  return { known: map.size > 0, hit: map.get(norm(name)) ?? null };
}
