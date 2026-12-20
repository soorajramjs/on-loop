// Short share links. Nothing is stored: the link itself carries the result.
//   sign:  /s/<sign><b-side><15 sound digits>.<artist ids>
//   match: /m/<score><my sign><their sign>.<my ids>.<their ids>.<names>
// Artist names and covers are looked up again from Apple by id when the link is opened.
import { SIGN_KEYS, type SignKey } from './signs';

export type SignLink = { sign: SignKey; rising: SignKey; ids: number[]; vibes: [number, number, number][] };
export type MatchLink = { score: number; mine: SignKey; theirs: SignKey; me: number[]; them: number[]; myName: string; theirName: string };

const k2c = (k: SignKey) => SIGN_KEYS.indexOf(k).toString(36);
const c2k = (c: string) => SIGN_KEYS[parseInt(c, 36)] as SignKey | undefined;
const ids2s = (ids: number[]) => ids.map(i => i.toString(36)).join('-');
const s2ids = (s: string) => s.split('-').map(x => parseInt(x, 36)).filter(n => Number.isFinite(n) && n > 0).slice(0, 5);
const b64 = (s: string) => btoa(unescape(encodeURIComponent(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64 = (s: string) => decodeURIComponent(escape(atob(s.replace(/-/g, '+').replace(/_/g, '/'))));

export function signCode(r: { sign: SignKey; rising: SignKey; artists: { id: number; v?: { energy: number; bright: number; depth: number } }[] }) {
  const v = r.artists.map(a => [a.v?.energy ?? .5, a.v?.bright ?? .5, a.v?.depth ?? .5].map(n => Math.round(Math.max(0, Math.min(1, n)) * 35).toString(36)).join('')).join('');
  return `${k2c(r.sign)}${k2c(r.rising)}${v}.${ids2s(r.artists.map(a => a.id))}`;
}

export function readSignCode(code: string): SignLink | null {
  const m = /^([0-9a-z])([0-9a-z])([0-9a-z]{3,15})\.([0-9a-z-]+)$/.exec(code);
  if (!m) return null;
  const sign = c2k(m[1]), rising = c2k(m[2]), ids = s2ids(m[4]);
  if (!sign || !rising || !ids.length || m[3].length !== ids.length * 3) return null;
  const vibes = ids.map((_, i) => [0, 1, 2].map(j => parseInt(m[3][i * 3 + j], 36) / 35) as [number, number, number]);
  return { sign, rising, ids, vibes };
}

export function matchCode(m: { score: number; me: { sign: SignKey; name: string; artists: { id: number }[] }; them: { sign: SignKey; name: string; artists: { id: number }[] } }) {
  return `${Math.max(0, Math.min(99, m.score)).toString(36).padStart(2, '0')}${k2c(m.me.sign)}${k2c(m.them.sign)}.${ids2s(m.me.artists.map(a => a.id))}.${ids2s(m.them.artists.map(a => a.id))}.${b64(`${m.me.name}|${m.them.name}`.slice(0, 60))}`;
}

export function readMatchCode(code: string): MatchLink | null {
  const m = /^([0-9a-z]{2})([0-9a-z])([0-9a-z])\.([0-9a-z-]+)\.([0-9a-z-]+)\.([A-Za-z0-9_-]*)$/.exec(code);
  if (!m) return null;
  const mine = c2k(m[2]), theirs = c2k(m[3]), me = s2ids(m[4]), them = s2ids(m[5]);
  if (!mine || !theirs || !me.length || !them.length) return null;
  let names = ['You', 'Them'];
  try { names = unb64(m[6]).split('|'); } catch { /* keep defaults */ }
  return { score: Math.min(99, parseInt(m[1], 36)), mine, theirs, me, them, myName: (names[0] || 'You').slice(0, 24), theirName: (names[1] || 'Them').slice(0, 24) };
}

export const verdictFor = (score: number) => score >= 85 ? 'Same playlist, different phones.' : score >= 72 ? 'You\'d share earphones without asking.'
  : score >= 58 ? 'You\'d agree on the road-trip playlist. Mostly.' : score >= 44 ? 'You\'d fight over the aux, and both secretly enjoy it.'
  : 'Opposites. You\'ll each have a lot to play the other.';
