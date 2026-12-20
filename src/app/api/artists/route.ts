import { artistsById, searchArtists } from '@/lib/itunes';

export async function GET(req: Request) {
  const sp = new URL(req.url).searchParams;
  // ?ids=1,2,3 looks artists up by id (used when a share link pre-fills "Do our playlists match?")
  const ids = (sp.get('ids') ?? '').split(',').map(Number).filter(n => n > 0).slice(0, 5);
  if (ids.length) return Response.json({ artists: await artistsById(ids) });
  const q = sp.get('q')?.trim() ?? '';
  if (q.length < 2) return Response.json({ artists: [] });
  const artists = await searchArtists(q.slice(0, 60));
  return Response.json({ artists });
}
