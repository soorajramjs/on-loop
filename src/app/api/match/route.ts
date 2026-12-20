import { matchArtists } from '@/lib/itunes';
import { similarity } from '@/lib/screenshot';

// Gets only the short names read from a screenshot (the image never leaves the browser).
export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as { names?: unknown };
  const names = (Array.isArray(body.names) ? body.names : [])
    .filter((n): n is string => typeof n === 'string').map(n => n.trim().slice(0, 40)).filter(n => n.length >= 2).slice(0, 10);
  if (!names.length) return Response.json({ artists: [], tried: 0 });
  return Response.json(await matchArtists(names, similarity));
}
