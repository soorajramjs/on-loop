import { keywordMood, songsFor, switchboardMood } from '@/lib/moods';
import { MOODS, type Mood } from '@/lib/types';

export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as { mood?: string; text?: string; languages?: string[]; artists?: string[] };
  const languages = (body.languages ?? []).slice(0, 5), artists = (body.artists ?? []).slice(0, 5);
  let mood = MOODS.find(m => m === body.mood) as Mood | undefined;
  let how: 'picked' | 'keywords' | 'switchboard' | 'fallback' = 'picked';
  if (!mood) {
    const text = (body.text ?? '').trim().slice(0, 200);
    if (!text) return Response.json({ error: 'Tell us in a few words.' }, { status: 400 });
    const k = keywordMood(text);
    if (k) { mood = k; how = 'keywords'; }
    else {
      const s = await switchboardMood(text);
      if (s) { mood = s; how = 'switchboard'; } else { mood = 'just vibing'; how = 'fallback'; }
    }
  }
  const songs = await songsFor(mood, languages, artists);
  return Response.json({ mood, how, songs });
}
