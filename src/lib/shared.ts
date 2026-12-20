// Data for share links: decode the link, then look the artists up again by id. Cached for a day.
import { cacheLife } from 'next/cache';
import { artistsById } from './itunes';
import { readMatchCode, readSignCode } from './link';

export type SharedArtist = { id: number; name: string; art: string; v: { energy: number; bright: number; depth: number } };

export async function sharedSign(code: string) {
  'use cache';
  cacheLife('days');
  const l = readSignCode(code);
  if (!l) return null;
  const found = await artistsById(l.ids);
  const artists: SharedArtist[] = found.map(a => { const [energy, bright, depth] = l.vibes[l.ids.indexOf(a.id)]; return { id: a.id, name: a.name, art: a.art, v: { energy, bright, depth } }; });
  if (!artists.length) return null;
  const avg = (k: 'energy' | 'bright' | 'depth') => artists.reduce((t, a) => t + a.v[k], 0) / artists.length;
  return { sign: l.sign, rising: l.rising, ids: l.ids, artists, vibe: { energy: avg('energy'), bright: avg('bright'), depth: avg('depth') } };
}

export async function sharedMatch(code: string) {
  'use cache';
  cacheLife('days');
  const l = readMatchCode(code);
  if (!l) return null;
  const [me, them] = await Promise.all([artistsById(l.me), artistsById(l.them)]);
  if (!me.length || !them.length) return null;
  // the person who shared it usually left their own name as "You"
  const myName = l.myName === 'You' ? 'Your friend' : l.myName;
  return { ...l, myName, me: me.map(a => ({ id: a.id, name: a.name, art: a.art })), them: them.map(a => ({ id: a.id, name: a.name, art: a.art })) };
}

export const siteHost = () => process.env.NEXT_PUBLIC_SITE_URL?.replace(/^https?:\/\//, '') || process.env.VERCEL_PROJECT_PRODUCTION_URL || 'localhost:3270';
