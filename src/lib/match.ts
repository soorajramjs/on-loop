// "Do our playlists match?": one person enters both fives (theirs, and the ones they asked the other person for).
// Facts come from the catalogue; Switchboard only writes the pair line and the questions, and both are checked.
import type { Artist, ArtistFacts, MatchRead, Read, Side, Song } from './types';
import { readMusic, listOf } from './read';
import { SIGNS } from './signs';
import { songsFor } from './moods';
import { norm } from './kworb';
import { askJSON } from './switchboard';

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
/** "You play" / "Priya plays" */
const does = (who: string, you: string, they: string) => (who === 'You' ? `You ${you}` : `${who} ${they}`);

function side(r: Read, name: string): Side {
  return { name, sign: r.sign, artists: r.artists, languages: r.languages.map(l => l.name), vibe: { energy: r.vibe.energy, bright: r.vibe.bright, depth: r.vibe.depth } };
}

const fame = (a: ArtistFacts) => a.listeners ?? 0;
const dist = (a: ArtistFacts, v: Side['vibe']) => a.v ? Math.abs(a.v.energy - v.energy) + Math.abs(a.v.bright - v.bright) + Math.abs(a.v.depth - v.depth) : 0;

export async function matchRead(meIn: Artist[], themIn: Artist[], myName: string | null, theirName: string | null): Promise<MatchRead> {
  const [mr, tr] = await Promise.all([readMusic(meIn), readMusic(themIn)]);
  const me = side(mr, 'You'), them = side(tr, theirName?.trim() || 'Them');
  const They = them.name;
  const A = SIGNS[me.sign], B = SIGNS[them.sign];

  // --- score: sound 35%, languages 25%, shared artists 20%, how the signs get on 20%
  const gap = { energy: Math.abs(me.vibe.energy - them.vibe.energy), bright: Math.abs(me.vibe.bright - them.vibe.bright), depth: Math.abs(me.vibe.depth - them.vibe.depth) };
  const sound = Math.max(0, 1 - (gap.energy + gap.bright + gap.depth) / 1.2);
  const sharedL = me.languages.filter(l => them.languages.includes(l));
  const lang = sharedL.length / new Set([...me.languages, ...them.languages]).size;
  const sharedA = me.artists.filter(a => them.artists.some(b => b.id === a.id));
  const rel = me.sign === them.sign ? 'same' : A.match === them.sign || B.match === me.sign ? 'match' : A.clash === them.sign || B.clash === me.sign ? 'clash' : 'other';
  const signs = { same: .85, match: 1, clash: .15, other: .55 }[rel];
  const score = Math.round(30 + (sound * .35 + lang * .25 + Math.min(1, sharedA.length / 2) * .2 + signs * .2) * 68);
  const verdict = score >= 85 ? 'Same playlist, different phones.' : score >= 72 ? 'You\'d share earphones without asking.'
    : score >= 58 ? 'You\'d agree on the road-trip playlist. Mostly.' : score >= 44 ? 'You\'d fight over the aux, and both secretly enjoy it.'
    : 'Opposites. You\'ll each have a lot to play the other.';

  // --- where you meet, where you don't
  const meet: string[] = sharedA.map(a => `You both picked ${a.name}.`);
  if (sharedL.length) meet.push(`You both listen in ${listOf(sharedL)}.`);
  const level = (v: number, lo: string, hi: string) => (v >= .55 ? hi : v <= .45 ? lo : null);
  const sameE = gap.energy < .12 && level((me.vibe.energy + them.vibe.energy) / 2, 'calm', 'loud');
  if (sameE) meet.push(`You both like it ${sameE}.`);
  const sameB = gap.bright < .12 && level((me.vibe.bright + them.vibe.bright) / 2, 'bittersweet', 'bright');
  if (sameB) meet.push(`Same mood: you both lean ${sameB}.`);
  if (!meet.length) meet.push('Not much overlap yet. That\'s what the questions are for.');

  const apart: string[] = [];
  if (gap.energy >= .12) apart.push(`${does(me.vibe.energy > them.vibe.energy ? 'You' : They, 'play', 'plays')} it louder.`);
  if (gap.bright >= .12) { const br = me.vibe.bright > them.vibe.bright ? 'You' : They; apart.push(`${does(br, 'go', 'goes')} for brighter songs, ${br === 'You' ? They : 'you'} for bittersweet ones.`); }
  const onlyThem = them.languages.filter(l => !me.languages.includes(l)), onlyMe = me.languages.filter(l => !them.languages.includes(l));
  if (onlyThem.length) apart.push(`${does(They, 'listen', 'listens')} in ${listOf(onlyThem)}. You don't, yet.`);
  if (onlyMe.length) apart.push(`You listen in ${listOf(onlyMe)}. ${They === 'Them' ? 'They don\'t' : `${They} doesn't`}, yet.`);
  if (!apart.length) apart.push('Honestly, not much. Your fives sound alike.');

  // --- road trip
  const auxMe = me.vibe.energy + me.vibe.bright >= them.vibe.energy + them.vibe.bright;
  const auxWho = auxMe ? 'You' : They;
  const myOdd = [...me.artists].filter(a => !sharedA.includes(a)).sort((a, b) => dist(b, them.vibe) - dist(a, them.vibe))[0] ?? me.artists[0];
  const theirOdd = [...them.artists].filter(a => !sharedA.some(s => s.id === a.id)).sort((a, b) => dist(b, me.vibe) - dist(a, me.vibe))[0] ?? them.artists[0];
  const auxPool = (auxMe ? me : them).artists.filter(a => a.id !== myOdd.id && a.id !== theirOdd.id);
  const auxPick = [...(auxPool.length ? auxPool : (auxMe ? me : them).artists)].sort((a, b) => (b.v?.energy ?? 0) - (a.v?.energy ?? 0))[0];
  const roadTrip = {
    aux: `${auxWho} ${auxWho === 'You' ? 'get' : 'gets'} the aux, and ${auxPick.name} is on in the first ten minutes.`,
    fight: `The skip-button fight: ${myOdd.name} vs ${theirOdd.name}.`,
  };

  // --- a song for the two of you: shared language first
  const langs = sharedL.length ? sharedL : [me.languages[0], them.languages[0]];
  const pool = await songsFor('falling for someone', langs, []).catch(() => [] as Song[]);
  const song = pool.find(p => !me.artists.concat(them.artists).some(a => norm(a.name) === norm(p.artist.split(/,|&/)[0]))) ?? pool[0] ?? null;

  // --- pair line and questions: Switchboard, checked; templates otherwise
  const pairTitle = `${A.title} × ${B.title}`;
  let pairLine = rel === 'same' ? `You're both ${A.title.replace(/^The /, '')}s. Nobody has to explain their playlist.`
    : rel === 'match' ? `${A.title} and ${B.title} are each other's best match. ${sharedA.length ? `${sharedA[0].name} already proves it.` : 'Now trade a song each.'}`
    : rel === 'clash' ? `Opposites on paper. ${does(They, 'bring', 'brings')} the ${B.traits[0].toLowerCase()} side; you bring the ${A.traits[0].toLowerCase()} one.`
    : `${cap(A.traits[0].toLowerCase())} meets ${B.traits[0].toLowerCase()}. ${sharedA.length ? `${sharedA[0].name} is where you start.` : 'Start with one song each.'}`;
  // their artists you don't share come first, so the questions are about something new
  const fresh = them.artists.filter(a => !sharedA.some(s => s.id === a.id));
  const tByFame = [...(fresh.length >= 2 ? fresh : them.artists)].sort((a, b) => fame(b) - fame(a));
  const rare = [...tByFame].sort((a, b) => fame(a) - fame(b))[0];
  const questions = [
    `What's the first ${tByFame[0].name} song you'd play me?`,
    rare && rare.id !== tByFame[0].id ? `How did you find ${rare.name}?` : `Which ${tByFame[1]?.name ?? tByFame[0].name} song takes you back to school?`,
    sharedA.length ? `Which ${sharedA[0].name} song would you pick for us?` : onlyThem.length ? `Which ${onlyThem[0]} song should I start with?` : `Which ${tByFame[2]?.name ?? tByFame[0].name} song do you know every word of?`,
  ];

  const describe = (s: Side) => s.artists.map(a => `${a.name} (${a.language})`).join(', ');
  const ai = await askJSON<{ pair_line?: string; questions?: string[] }>(
    'You help two people who have just started talking get to know each other through music. ' +
    'Write the way a friend texts: plain, warm, everyday English. No astrology words, no clichés like "match made in heaven", no emojis, no exclamation marks, ' +
    'and none of these words: orbit, journey, vibe, soundscape, emotional, complement, resonate, tapestry, shadows, maps, era, sonic.\n' +
    'Return JSON only: {"pair_line": string, "questions": [string, string, string]}.\n' +
    '- pair_line: one sentence, at most 22 words, about how their two tastes fit together. Name at least one artist from either list.\n' +
    '- questions: exactly 3 questions person A could ask person B to start a real conversation. Each names one artist from B\'s list, ' +
    'is about a memory, a first song, a lyric, a concert or a moment, is at most 16 words, and is not a yes/no question.\n' +
    'Good examples of the tone: "Which <artist> song did you play on repeat after a breakup?", "What was the first <artist> song you knew every word of?" (use the real artist names, and write your own questions, not these)',
    `Person A's five: ${describe(me)}.\nPerson B's five: ${describe(them)}.\n` +
    `A's playlist sign: ${A.title} (${A.traits.join(', ')}). B's: ${B.title} (${B.traits.join(', ')}).` +
    (sharedA.length ? `\nThey share: ${sharedA.map(a => a.name).join(', ')}.` : ''),
    { maxTokens: 300 },
  );
  // keep AI text only if it's short, emoji-free and names a real artist from the lists
  const names = [...me.artists, ...them.artists].map(a => a.name.toLowerCase());
  const theirs = them.artists.map(a => a.name.toLowerCase());
  const ok = (t: unknown, max: number, pool: string[]): t is string =>
    typeof t === 'string' && t.length > 10 && t.length <= max && !/\p{Extended_Pictographic}/u.test(t) && !/!|astrolog|zodiac|match made|\b(orbit|journey|vibes?|soundscape|emotional|complement|resonat|tapestry|shadows|maps?|era|sonic)\b/i.test(t) && pool.some(n => t.toLowerCase().includes(n));
  let usedAI = false;
  // a line that says "both" or "share" may only name artists that really are on both lists
  const sharedNames = sharedA.map(x => x.name.toLowerCase());
  const honest = (t: string) => !/\b(both|share|shared|same)\b/i.test(t) || names.filter(n => t.toLowerCase().includes(n)).every(n => sharedNames.includes(n));
  if (ok(ai?.pair_line, 180, names) && honest(ai!.pair_line!)) { pairLine = ai!.pair_line!.trim(); usedAI = true; }
  const yesNo = /^(do|did|does|have|has|are|is|was|were|can|could|would|will)\s+you\b/i;
  const aiQ = (ai?.questions ?? []).filter(q => ok(q, 120, theirs) && q.trim().endsWith('?') && !yesNo.test(q.trim()));
  // keep the good AI questions and fill any gap with a template about a different artist
  if (aiQ.length) {
    const named = (q: string) => theirs.find(n => q.toLowerCase().includes(n));
    const picked = aiQ.slice(0, 3).map(q => q.trim());
    for (const t of questions) if (picked.length < 3 && !picked.some(p => named(p) === named(t))) picked.push(t);
    for (const t of questions) if (picked.length < 3 && !picked.includes(t)) picked.push(t);
    questions.splice(0, 3, ...picked); usedAI = true;
  }

  return { me, them, score, verdict, pairTitle, pairLine, meet: meet.slice(0, 4), apart: apart.slice(0, 4), questions, song, roadTrip, ai: usedAI };
}
