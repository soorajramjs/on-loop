// The read engine: five artists in, a playlist sign out. Facts come from the catalogue; only the artists' sound can come from Switchboard.
import type { Artist, ArtistFacts, FiveRole, Read, Receipt, Song, Mood } from './types';
import { SIGNS, SIGN_KEYS, type SignKey } from './signs';
import { vibesFor, type Vibe } from './vibe';
import { songsFor } from './moods';
import { artistSongs } from './itunes';
import { listenersFor, norm } from './kworb';

const NOW = new Date().getFullYear();

// iTunes India genre labels that tell us the language
const LANG: Record<string, string> = {
  Tamil: 'Tamil', Telugu: 'Telugu', Malayalam: 'Malayalam', Kannada: 'Kannada', Bollywood: 'Hindi',
  Punjabi: 'Punjabi', Bengali: 'Bengali', Marathi: 'Marathi', Gujarati: 'Gujarati', Bhojpuri: 'Bhojpuri',
  'Punjabi Pop': 'Punjabi', 'K-Pop': 'Korean', 'J-Pop': 'Japanese', Anime: 'Japanese', Latin: 'Spanish', 'Latin Urban': 'Spanish',
  Reggaeton: 'Spanish', 'Pop Latino': 'Spanish', Arabic: 'Arabic',
};
// labels that are Indian but don't say which language
const INDIAN_VAGUE = new Set(['Indian', 'Indian Pop', 'Indian Classical', 'Carnatic', 'Hindustani', 'Devotional & Spiritual', 'Ghazals', 'Sufi']);
// labels that say nothing about language
const NEUTRAL = new Set(['Soundtrack', 'Original Score', 'Music', 'Instrumental', 'Worldwide', 'World', 'New Age']);
export const INDIAN_LANGS = new Set(['Tamil', 'Telugu', 'Malayalam', 'Kannada', 'Hindi', 'Punjabi', 'Bengali', 'Marathi', 'Gujarati', 'Bhojpuri', 'Indian']);

// labels like "Punjabi Pop" or "Tamil Film" carry the language inside them
const langFromLabel = (g: string) => LANG[g] ?? Object.entries(LANG).find(([k]) => k.length > 4 && g.includes(k))?.[1];

// When the store only says "Rock" or "Pop", the song titles often give the language away
// ("Dil Mere", "Yeh Zindagi Hai"). Only words that aren't also English or Spanish are listed.
const TITLE_WORDS: [string, RegExp][] = [
  ['Hindi', /\b(dil|mere|meri|mera|tum|tera|teri|tere|hai|hain|yeh|woh|kabhi|zindagi|yaar|pyaar|pyar|ishq|mohabbat|khuda|saath|sapne|raat|aankhein|jaana|jaane|kya|nahi|nahin|hum|mujhe|tujhe|kaise|kaisey|baatein|aaj|khudi|manzil|safar|aakhri|bandey|bande|chalo|suno|phir|dost|dard|mein|aur|jaan|jahan|duniya|tujhse|mujhse)\b/i],
  ['Punjabi', /\b(kudi|munda|jatt|sohneya|mainu|tainu|jind|yaara|gabru|nachdi)\b/i],
  ['Tamil', /\b(kadhal|nenjam|unnai|ennai|penne|kanne|naan|enna|illai|uyire|anbe|kannamma)\b/i],
];
function languageFromTitles(songs: Song[]): string | null {
  if (songs.length < 3) return null;
  const hits = TITLE_WORDS.map(([lang, re]) => [lang, songs.filter(s => re.test(s.title)).length] as const).sort((a, b) => b[1] - a[1]);
  return hits[0][1] >= Math.max(2, songs.length * .3) ? hits[0][0] : null;
}

export function languageOf(songs: Song[], artistGenre: string) {
  const l = languageFromLabels(songs, artistGenre);
  return l === 'English' || l === 'Indian' ? languageFromTitles(songs) ?? l : l;
}

function languageFromLabels(songs: Song[], artistGenre: string) {
  const votes = new Map<string, number>();
  let vague = 0, western = 0;
  // songs come best-known first, so earlier songs weigh a little more
  [artistGenre, ...songs.map(s => s.genre)].forEach((g, i) => {
    const w = 1 + Math.max(0, 10 - i) / 20;
    const l = langFromLabel(g);
    if (l) votes.set(l, (votes.get(l) ?? 0) + w);
    else if (INDIAN_VAGUE.has(g)) vague += w;
    else if (g && !NEUTRAL.has(g)) western += w;
  });
  let best = [...votes.entries()].sort((a, b) => b[1] - a[1])[0];
  // "Bollywood" is stamped on any film song, so a Punjabi (or other) artist with a few film songs still counts as their own language
  if (best?.[0] === 'Hindi') {
    const other = [...votes.entries()].filter(([l]) => l !== 'Hindi').sort((a, b) => b[1] - a[1])[0];
    if (other && other[1] >= best[1] * .4) best = other;
  }
  const total = (best ? [...votes.values()].reduce((x, y) => x + y, 0) : 0) + vague + western;
  const nonWestern = total - western;
  // a quarter of an artist's catalogue in Indian / other-language labels is enough: western labels like "Pop" are often just shelf tags
  if (best && (nonWestern >= total * .25)) return INDIAN_LANGS.has(best[0]) || best[1] >= western * .5 ? best[0] : 'English';
  if (nonWestern >= total * .25 && vague) return 'Indian';
  if (western) return 'English';
  return best?.[0] ?? 'Indian';
}

const pctile = (xs: number[], p: number) => { const s = [...xs].sort((a, b) => a - b); return s.length ? s[Math.floor((s.length - 1) * p)] : 0; };
// film songs: "(From …)" in the title, a soundtrack album, or Apple's Bollywood / Soundtrack label
const isFilm = (s: Song) => /\(from\s+["“]/i.test(s.title) || /soundtrack|motion picture|\(from\s/i.test(s.album ?? '') || /^(bollywood|soundtrack)$/i.test(s.genre);

async function factsFor(a: Artist): Promise<ArtistFacts> {
  const songs = (await artistSongs(a.id)).filter(s => s.year > 1900);
  const years = songs.map(s => s.year);
  const { known, hit } = await listenersFor(a.name);
  return {
    ...a,
    art: a.art || songs[0]?.art || '',
    language: languageOf(songs, a.genre),
    // an artist's era: the 25th-percentile release year (late reissues and new singles drag the median forward)
    year: pctile(years, .25) || NOW,
    firstYear: years.length ? Math.min(...years) : NOW,
    filmShare: songs.length ? songs.filter(isFilm).length / songs.length : 0,
    listeners: known ? hit?.listeners ?? null : null,
    topSong: songs.find(s => s.preview) ?? null,
    // keep rank for the deep-cut line
    ...(hit ? { rank: hit.rank } : {}),
    ...(known ? {} : { noData: true }),
  } as ArtistFacts;
}

export const listOf = (xs: string[]) => xs.length <= 1 ? (xs[0] ?? '') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`;
const W = ['None', 'One', 'Two', 'Three', 'Four', 'All five'];
const M = (n: number) => n >= 1e6 ? `${Math.round(n / 1e6)} million` : `${Math.round(n / 1e3)},000`;

type F = ArtistFacts & { rank?: number; noData?: boolean; v: Vibe };

type V3 = [number, number, number];
const age = (y: number) => Math.max(0, Math.min(1, (NOW - y - 12) / 18)); // 12 years old → 0, 30 → 1
// the six sound signs, as directions in (energy, brightness, depth)
const SOUND: [SignKey, V3][] = [
  ['romantic', [-1, -1, -.2]], ['thinker', [-.6, -.6, 1.2]], ['daydreamer', [-1, 1, 0]],
  ['spark', [1, 1, -.6]], ['storm', [1, -1, .1]], ['maximalist', [1, -.1, 1.1]],
];
// how far x (steps from a typical five) leans towards each sound sign
function soundScores(x: V3) {
  return Object.fromEntries(SOUND.map(([k, v]) => [k, (x[0] * v[0] + x[1] * v[1] + x[2] * v[2]) / Math.hypot(...v)])) as Record<'romantic' | 'thinker' | 'daydreamer' | 'spark' | 'storm' | 'maximalist', number>;
}
// one artist's own sign scores: their sound, plus the facts that can hold for one artist
function artistScores(a: F, haveListeners: boolean): Record<SignKey, number> {
  // single artists are rated in whole steps, so they swing wider than an average of five
  const x: V3 = [(a.v.energy - .55) / .4, (a.v.bright - .55) / .4, (a.v.depth - .55) / .4];
  return {
    ...soundScores(x),
    loyal: age(a.year) >= .7 ? 1.1 * age(a.year) : 0,
    trendsetter: a.year >= NOW - 5 ? .95 : 0,
    storyteller: a.filmShare >= .3 ? .8 + a.filmShare * .4 : 0,
    crowd: haveListeners && (a.rank ?? 99999) <= 100 ? .75 + .4 * Math.max(0, x[1]) - .3 * Math.max(0, x[2]) : 0,
    digger: haveListeners && a.listeners === null ? .85 : 0,
    explorer: 0,
  };
}
const topOf = (sc: Record<SignKey, number>) => SIGN_KEYS.reduce((b, k) => sc[k] > sc[b] ? k : b, SIGN_KEYS[0]);
// a typical five's averages and spread, from 40 very different test fives
const TYPICAL = { energy: [.553, .192], bright: [.527, .179], depth: [.6, .177] } as const;
const phi = (z: number) => 1 / (1 + Math.exp(-1.702 * z)); // share of fives below z

/** Song of the week: picked for the sign, in your languages, rotating every Monday. */
const SIGN_MOOD: Record<SignKey, Mood> = {
  romantic: 'falling for someone', spark: 'just vibing', storm: 'grinding at work', thinker: 'new city',
  explorer: 'new city', loyal: 'just vibing', crowd: 'just vibing', storyteller: 'falling for someone',
  daydreamer: 'just vibing', maximalist: 'grinding at work', digger: 'new city', trendsetter: 'just vibing',
};
const weekNo = () => Math.floor((Date.now() / 864e5 + 3) / 7); // weeks since 1970, turning over on Monday

export async function readMusic(input: Artist[]): Promise<Read> {
  const facts = await Promise.all(input.slice(0, 5).map(factsFor));
  const vibes = await vibesFor(facts.map(a => ({ name: a.name, genre: a.genre, language: a.language, filmShare: a.filmShare })));
  const A = facts.map((a, i) => ({ ...a, v: vibes[i] })) as F[];
  const haveListeners = !A.some(a => a.noData);

  // languages
  const langCount = new Map<string, number>();
  A.forEach(a => langCount.set(a.language, (langCount.get(a.language) ?? 0) + 1));
  const languages = [...langCount.entries()].sort((a, b) => b[1] - a[1]).map(([name, n]) => ({ name, share: n / A.length }));
  const top = languages[0];

  // rarity
  const rarityOf = (a: F) => (a.listeners === null ? -1 : a.listeners);
  const deepCut = haveListeners ? [...A].sort((a, b) => rarityOf(a) - rarityOf(b))[0] : null;
  const rare = A.filter(a => a.listeners === null || (a.rank ?? 99999) > 2500).length;
  const big = A.filter(a => (a.rank ?? 99999) <= 300).length;
  const filmCount = A.filter(a => a.filmShare >= 0.3).length;
  const genres = [...new Set(A.map(a => a.genre).filter(g => g && !NEUTRAL.has(g)))];

  // the playlist's sound
  const avg = (k: 'energy' | 'bright' | 'depth') => A.reduce((s, a) => s + a.v[k], 0) / A.length;
  const E = avg('energy'), B = avg('bright'), D = avg('depth');
  const srcs = new Set(A.map(a => a.v.src));
  const vibe = { energy: E, bright: B, depth: D, source: (srcs.size > 1 ? 'mixed' : [...srcs][0]) as Read['vibe']['source'] };

  // Every sign gets a score; the top one is your sign, the next is your B-side.
  // Sound signs grow with how far your five sit from the middle in their direction (x is measured in
  // steps from a typical five). Context signs grow with how strongly the fact holds (old artists, film
  // music, big names, rare names, new names, many languages). A loud, clear sound beats a weak fact,
  // and a strong fact beats a middling sound. Tuned on 40 very different fives so all twelve come up.
  const x: V3 = [(E - .55) / .25, (B - .55) / .25, (D - .55) / .25];
  const step = (n: number, from: number) => Math.max(0, n - from) / (5 - from);
  const oldness = A.reduce((t, a) => t + age(a.year), 0);
  const fresh = A.filter(a => a.year >= NOW - 5).length;
  const score: Record<SignKey, number> = {
    ...soundScores(x),
    loyal: 1.35 * step(oldness, 2),
    trendsetter: 1.45 * step(fresh, 2),
    // classic film music (old and film-heavy) leans to Storyteller over plain sound
    storyteller: 1.05 * step(filmCount, 2) + (filmCount >= 4 ? .2 * step(oldness, 2) : 0),
    // big names alone aren't enough: the sound has to be bright and easy too
    crowd: haveListeners ? step(big, 3) * (.75 + .25 * x[1] - .25 * x[2]) : 0,
    digger: haveListeners ? 1.25 * step(rare, 2) : 0,
    explorer: languages.length >= 5 ? 1.35 : languages.length === 4 ? .95 : languages.length === 3 ? .6 : 0,
  };
  const ranked = SIGN_KEYS.map(k => [k, score[k]] as const).sort((a, b) => b[1] - a[1]);
  const sign = ranked[0][1] > .2 ? ranked[0][0] : (B >= .55 ? 'daydreamer' : 'romantic');
  const rising = ranked.find(([k]) => k !== sign)![0];

  // why we think so: the two artists that pull hardest towards your sign, how your sound compares, then language
  const receipts: Receipt[] = [];
  const pair = (fn: (a: F) => number) => [...A].sort((a, b) => fn(b) - fn(a)).slice(0, 2);
  const two = (xs: F[]) => xs.map(a => a.name).join(' and ');
  const sound: Partial<Record<SignKey, [(a: F) => number, string]>> = {
    romantic: [a => -a.v.energy - a.v.bright * .6, 'slow, melodic and made for late nights.'],
    spark: [a => a.v.energy + a.v.bright, 'loud, bright and impossible to sit through.'],
    storm: [a => a.v.energy - a.v.bright, 'loud, heavy and all feeling.'],
    thinker: [a => a.v.depth - a.v.energy * .3, 'songs you have to hear twice to really get.'],
    daydreamer: [a => a.v.bright - a.v.energy, 'easy, warm and never in a hurry.'],
    maximalist: [a => a.v.energy + a.v.depth, 'big, layered and built to be played loud.'],
  };
  const s = sound[sign];
  if (s) { const p = pair(s[0]); receipts.push({ art: p[0].art, line: `${two(p)}: ${s[1]}` }); }
  if (sign === 'loyal') { const p = A.filter(a => a.year <= NOW - 15); receipts.push({ art: p[0]?.art ?? A[0].art, line: `${p.length === 5 ? 'All five of your artists have' : `${W[p.length]} of your five have`} been around for over 15 years, and you're still here.` }); }
  if (sign === 'crowd') { const p = [...A].sort((a, b) => (b.listeners ?? 0) - (a.listeners ?? 0))[0]; receipts.push({ art: p.art, line: `${p.name} alone pulls ${M(p.listeners ?? 0)} listeners a month. You like what the world likes.` }); }
  if (sign === 'storyteller') { const p = A.filter(a => a.filmShare >= .3); receipts.push({ art: p[0].art, line: `${listOf(p.map(a => a.name))} make music for films. You came for the songs and stayed for the story.` }); }
  if (sign === 'digger') { const p = A.filter(a => a.listeners === null || (a.rank ?? 99999) > 2500); receipts.push({ art: p[0].art, line: `${listOf(p.map(a => a.name))}: none of them in the world's top 2,500 artists. You found them anyway.` }); }
  if (sign === 'trendsetter') { const p = A.filter(a => a.year >= NOW - 5); receipts.push({ art: p[0].art, line: `${listOf(p.map(a => a.name))} only really got going in the last few years. You got there early.` }); }
  const styles = genres.filter(g => !langFromLabel(g) && !INDIAN_VAGUE.has(g));
  if (sign === 'explorer' && styles.length >= 3) receipts.push({ art: A[1]?.art ?? A[0].art, line: `${listOf(styles.slice(0, 4))}, all in one top five.` });
  // where your sound sits against other fives: the one meter furthest from typical
  const axes = [
    ['energy', 'Louder', 'Calmer'], ['bright', 'Brighter', 'More bittersweet'], ['depth', 'More layered', 'Simpler and catchier'],
  ] as const;
  const zs = axes.map(([k, hi, lo]) => { const z = (vibe[k] - TYPICAL[k][0]) / TYPICAL[k][1]; return { k, z, word: z > 0 ? hi : lo }; });
  const far = zs.sort((a, b) => Math.abs(b.z) - Math.abs(a.z))[0];
  if (Math.abs(far.z) >= .8) {
    const n = Math.min(9, Math.round(phi(Math.abs(far.z)) * 10));
    const lead = [...A].sort((a, b) => (b.v[far.k] - a.v[far.k]) * Math.sign(far.z))[0];
    receipts.push({ art: lead.art, line: `${far.word} than about ${n} in 10 top fives, and ${lead.name} is a big part of why.` });
  }
  receipts.push({
    art: A.find(a => a.language === top.name)!.art,
    line: languages.length === 1 ? `Your playlist only speaks ${top.name}.` : `Your playlist speaks ${listOf(languages.map(l => l.name))}.`,
  });
  if (receipts.length < 3 && filmCount >= 1 && sign !== 'storyteller') receipts.push({ art: A.find(a => a.filmShare >= .3)!.art, line: `${W[filmCount]} of your five ${filmCount === 1 ? 'makes' : 'make'} film music.` });

  // your five, one by one: each artist's own sign, and the part they play in yours
  const own = A.map(a => artistScores(a, haveListeners));
  // an explorer's heart is whoever brings a language nobody else in the five speaks
  A.forEach((a, i) => { own[i].explorer = langCount.get(a.language) === 1 ? 1 + (INDIAN_LANGS.has(a.language) ? 0 : .1) : 0; });
  const pick = (fn: (i: number) => number, not: number[]) => A.map((_, i) => i).filter(i => !not.includes(i)).sort((p, q) => fn(q) - fn(p))[0];
  const heart = pick(i => own[i][sign], []);
  const bside = pick(i => own[i][rising], [heart]);
  // the odd one out: furthest in sound from the other four
  const dist = (i: number) => { const o = A.filter((_, j) => j !== i); const m = (k: 'energy' | 'bright' | 'depth') => o.reduce((t, a) => t + a.v[k], 0) / o.length; return Math.hypot(A[i].v.energy - m('energy'), A[i].v.bright - m('bright'), A[i].v.depth - m('depth')); };
  const odd = pick(dist, [heart, bside]);
  const oddWord = () => {
    const o = A.filter((_, j) => j !== odd), a = A[odd];
    const d = (['energy', 'bright', 'depth'] as const).map(k => [k, a.v[k] - o.reduce((t, b) => t + b.v[k], 0) / o.length] as const).sort((p, q) => Math.abs(q[1]) - Math.abs(p[1]))[0];
    return ({ energy: ['loudest', 'calmest'], bright: ['brightest', 'darkest'], depth: ['most layered', 'simplest'] } as const)[d[0]][d[1] > 0 ? 0 : 1];
  };
  const RS = SIGNS[rising];
  const short = (k: SignKey) => SIGNS[k].title.replace(/^The /, '');
  const five: FiveRole[] = A.map((a, i) => {
    const mine = topOf(own[i]);
    const role = i === heart ? 'heart' : i === bside ? 'bside' : i === odd && dist(odd) > .25 ? 'odd' : null;
    const line = role === 'heart' ? (sign === 'explorer' ? `The only one in ${a.language}. That's the Restless Explorer in you.` : `The most ${short(sign)} of your five. This is where your sign comes from.`)
      : role === 'bside' ? `Pulls you towards your B-side, ${RS.title}.`
      : role === 'odd' ? `The odd one out: the ${oddWord()} of your five. Every ${short(sign)} keeps one.`
      : mine === sign ? `Backs up your ${short(sign)} side.`
      : `Adds a little ${short(mine)} to the mix.`;
    return { name: a.name, art: a.art, sign: mine, role, line };
  });

  // song of the week
  const pool = await songsFor(SIGN_MOOD[sign], languages.map(l => l.name), []).catch(() => [] as Song[]);
  // in your languages, and not by an artist you already picked, when there's a choice
  const mine = new Set(languages.map(l => l.name));
  // a song's genre tag names its language, says it's Western, or (Soundtrack, Indian) says nothing
  const songLang = (p: Song) => langFromLabel(p.genre) ?? (NEUTRAL.has(p.genre) || INDIAN_VAGUE.has(p.genre) ? null : 'English');
  const fits = pool.filter(p => { const l = songLang(p); return (l === null || mine.has(l)) && !A.some(a => norm(a.name) === norm(p.artist.split(/,|&/)[0])); });
  const inTop = fits.filter(p => { const l = songLang(p); return l === top.name || (l === null && INDIAN_LANGS.has(top.name)); });
  const list = inTop.length ? inTop : fits.length ? fits : pool;
  const weekSong = list.length ? list[weekNo() % list.length] : null;

  const soundtrack = A.find(a => a.topSong?.preview)?.topSong ?? null;
  return { sign, rising, receipts: receipts.slice(0, 3), five, weekSong, vibe, artists: A, languages, deepCut, filmCount, genres, soundtrack };
}
