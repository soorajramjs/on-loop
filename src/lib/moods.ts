// "How are you feeling now?" → songs from the listener's own languages and artists.
import { MOODS, type Mood, type Song } from './types';
import { findSong } from './itunes';
import { norm } from './kworb';

// 1) Free, instant keyword match. Only text that matches nothing goes to Switchboard.
const KEYWORDS: Record<Mood, string[]> = {
  heartbreak: ['breakup', 'broke up', 'break up', 'heartbreak', 'heart broken', 'my ex', 'miss her', 'miss him', 'lonely', 'alone', 'sad', 'cry', 'crying', 'hurt', 'divorce', 'ghosted', 'dumped'],
  'new city': ['moved', 'moving', 'move to', 'new city', 'shifted', 'shifting', 'hostel', 'abroad', 'homesick', 'miss home', 'missing home', 'relocat', 'new place', 'away from home'],
  'grinding at work': ['work', 'deadline', 'office', 'exam', 'study', 'studying', 'boss', 'tired', 'job', 'hustle', 'gym', 'grind', 'interview', 'promotion', 'promoted', 'focus', 'project', 'busy'],
  'falling for someone': ['crush', 'in love', 'love', 'dating', 'date', 'someone new', 'wedding', 'married', 'engaged', 'proposal', 'proposed'],
  'just vibing': ['chill', 'happy', 'weekend', 'vibe', 'vibing', 'relax', 'party', 'trip', 'road trip', 'drive', 'holiday', 'good day', 'great day', 'bored'],
};

export function keywordMood(text: string): Mood | null {
  const t = ` ${text.toLowerCase()} `;
  let best: Mood | null = null, score = 0;
  for (const m of MOODS) { const s = KEYWORDS[m].filter(w => t.includes(w)).length; if (s > score) { score = s; best = m; } }
  return best;
}

// 2) Switchboard (the owner's free-tier AI router, OpenAI-compatible). Fast lane, one word back.
export async function switchboardMood(text: string): Promise<Mood | null> {
  const url = process.env.SWITCHBOARD_URL, key = process.env.SWITCHBOARD_KEY;
  if (!url || !key) return null;
  try {
    const res = await fetch(url.replace(/\/$/, '') + '/chat/completions', {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${key}` },
      body: JSON.stringify({
        model: 'fast', temperature: 0, max_tokens: 8,
        messages: [
          { role: 'system', content: `Classify how the person feels into exactly one of: ${MOODS.join(', ')}. Reply with only that phrase.` },
          { role: 'user', content: text.slice(0, 200) },
        ],
      }),
      signal: AbortSignal.timeout(6000),
    });
    if (!res.ok) return null;
    const out = ((await res.json()).choices?.[0]?.message?.content ?? '').toLowerCase();
    return MOODS.find(m => out.includes(m)) ?? null;
  } catch { return null; }
}

// 3) Hand-picked songs per mood and language. Resolved to real tracks (art + preview) via iTunes, cached for a week.
type Pick = [title: string, artist: string];
const POOL: Record<Mood, Record<string, Pick[]>> = {
  heartbreak: {
    English: [['Someone Like You', 'Adele'], ['Call Out My Name', 'The Weeknd'], ['drivers license', 'Olivia Rodrigo']],
    Hindi: [['Channa Mereya', 'Arijit Singh'], ['Agar Tum Saath Ho', 'Arijit Singh'], ['Tadap Tadap', 'KK']],
    Tamil: [['Kaathalae Kaathalae', 'Govind Vasantha'], ['Kannazhaga', 'Anirudh Ravichander'], ['Po Nee Po', 'Anirudh Ravichander']],
    Punjabi: [['Soch', 'Hardy Sandhu'], ['Qismat', 'Ammy Virk'], ['Mann Bharrya', 'B Praak']],
    Telugu: [['Emai Poyave', 'Sid Sriram'], ['Undiporaadhey', 'Sid Sriram'], ['Adiga Adiga', 'Sid Sriram']],
    Malayalam: [['Jeevamshamayi', 'K. S. Harisankar'], ['Malare', 'Vijay Yesudas'], ['Aaradhike', 'Sooraj Santhosh']],
  },
  'new city': {
    English: [['Home', 'Phillip Phillips'], ['Somewhere Only We Know', 'Keane'], ['Save Your Tears', 'The Weeknd']],
    Hindi: [['Kho Gaye Hum Kahan', 'Prateek Kuhad'], ['Ilahi', 'Arijit Singh'], ['Safarnama', 'Lucky Ali']],
    Tamil: [['Thalli Pogathey', 'Sid Sriram'], ['Megham Karukatha', 'Anirudh Ravichander'], ['Mazhai Kuruvi', 'A.R. Rahman']],
    Punjabi: [['Excuses', 'AP Dhillon'], ['Brown Munde', 'AP Dhillon'], ['Lover', 'Diljit Dosanjh']],
    Telugu: [['Samajavaragamana', 'Sid Sriram'], ['Inkem Inkem Inkem Kaavaale', 'Sid Sriram']],
    Malayalam: [['Uyiril Thodum', 'Sushin Shyam'], ['Cherathukal', 'Sushin Shyam']],
  },
  'grinding at work': {
    English: [['Lose Yourself', 'Eminem'], ['Starboy', 'The Weeknd'], ['Big Dawgs', 'Hanumankind']],
    Hindi: [['Apna Time Aayega', 'Ranveer Singh'], ['Zinda', 'Siddharth Mahadevan'], ['Sultan', 'Sukhwinder Singh']],
    Tamil: [['Vaathi Coming', 'Anirudh Ravichander'], ['Hukum', 'Anirudh Ravichander'], ['Arabic Kuthu', 'Anirudh Ravichander']],
    Punjabi: [['Softly', 'Karan Aujla'], ['On Top', 'Karan Aujla'], ['G.O.A.T.', 'Diljit Dosanjh']],
    Telugu: [['Naatu Naatu', 'Kaala Bhairava'], ['Pushpa Pushpa', 'Devi Sri Prasad']],
    Malayalam: [['Illuminati', 'Sushin Shyam']],
  },
  'falling for someone': {
    English: [['Perfect', 'Ed Sheeran'], ['Die For You', 'The Weeknd'], ['golden hour', 'JVKE']],
    Hindi: [['Kesariya', 'Arijit Singh'], ['Raataan Lambiyan', 'Jubin Nautiyal'], ['Tum Se Hi', 'Mohit Chauhan']],
    Tamil: [['Maruvaarthai', 'Sid Sriram'], ['Munbe Vaa', 'A.R. Rahman'], ['Hayyoda', 'Anirudh Ravichander']],
    Punjabi: [['Lover', 'Diljit Dosanjh'], ['With You', 'AP Dhillon'], ['Kya Baat Ay', 'Harrdy Sandhu']],
    Telugu: [['Inkem Inkem Inkem Kaavaale', 'Sid Sriram'], ['Butta Bomma', 'Armaan Malik'], ['Samajavaragamana', 'Sid Sriram']],
    Malayalam: [['Malare', 'Vijay Yesudas'], ['Aaradhike', 'Sooraj Santhosh']],
  },
  'just vibing': {
    English: [['Blinding Lights', 'The Weeknd'], ['Levitating', 'Dua Lipa'], ['Sunflower', 'Post Malone']],
    Hindi: [['Gallan Goodiyaan', 'Shankar Mahadevan'], ['Badtameez Dil', 'Benny Dayal'], ['Kar Gayi Chull', 'Badshah']],
    Tamil: [['Kaavaalaa', 'Anirudh Ravichander'], ['Naan Gaali', 'Sean Roldan'], ['Aeroplane', 'Paal Dabba']],
    Punjabi: [['Born to Shine', 'Diljit Dosanjh'], ['Summer High', 'AP Dhillon'], ['Lemonade', 'Diljit Dosanjh']],
    Telugu: [['Oo Antava', 'Devi Sri Prasad'], ['Ramuloo Ramulaa', 'Anurag Kulkarni'], ['Butta Bomma', 'Armaan Malik']],
    Malayalam: [['Jimikki Kammal', 'Vineeth Sreenivasan'], ['Kudukku', 'Vineeth Sreenivasan'], ['Illuminati', 'Sushin Shyam']],
  },
};

/** Up to 3 songs for a mood, weighted to the listener's languages, their own artists first. */
export async function songsFor(mood: Mood, languages: string[], artistNames: string[]): Promise<Song[]> {
  const langs = [...languages.filter(l => POOL[mood][l]), 'English'].filter((l, i, a) => a.indexOf(l) === i);
  const mine = new Set(artistNames.map(norm));
  let picks: Pick[] = langs.flatMap(l => POOL[mood][l] ?? []);
  picks = [...picks.filter(p => mine.has(norm(p[1]))), ...picks.filter(p => !mine.has(norm(p[1])))];
  // interleave languages so one language doesn't take all three slots
  const byLang = langs.map(l => (POOL[mood][l] ?? []).filter(p => picks.includes(p)));
  const order: Pick[] = [...picks.filter(p => mine.has(norm(p[1]))).slice(0, 1)];
  for (let i = 0; order.length < 6 && i < 3; i++) for (const list of byLang) if (list[i] && !order.includes(list[i])) order.push(list[i]);
  const found: Song[] = [];
  for (const [t, a] of order) {
    if (found.length === 3) break;
    const s = await findSong(t, a);
    if (s?.preview && !found.some(f => f.title === s.title)) found.push(s);
  }
  return found;
}
