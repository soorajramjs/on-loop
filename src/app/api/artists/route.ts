import { searchArtists } from '@/lib/itunes';

export async function GET(req: Request) {
  const q = new URL(req.url).searchParams.get('q')?.trim() ?? '';
  if (q.length < 2) return Response.json({ artists: [] });
  const artists = await searchArtists(q.slice(0, 60));
  return Response.json({ artists });
}
