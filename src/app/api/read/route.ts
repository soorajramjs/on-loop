import { readMusic } from '@/lib/read';
import type { Artist } from '@/lib/types';

export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as { artists?: Artist[] };
  const artists = (body.artists ?? []).filter(a => a && Number.isFinite(a.id) && a.name).slice(0, 5);
  if (artists.length < 3) return Response.json({ error: 'Add at least three artists.' }, { status: 400 });
  try {
    return Response.json(await readMusic(artists));
  } catch {
    return Response.json({ error: "We couldn't reach the music catalogue. Try again in a minute." }, { status: 502 });
  }
}
