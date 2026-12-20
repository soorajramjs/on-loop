import { readSong } from '@/lib/nowplaying';

export async function POST(req: Request) {
  const { id } = (await req.json().catch(() => ({}))) as { id?: number };
  if (!Number.isFinite(id)) return Response.json({ error: 'Pick a song first.' }, { status: 400 });
  try {
    const read = await readSong(Number(id));
    return read ? Response.json(read) : Response.json({ error: "We couldn't find that song." }, { status: 404 });
  } catch {
    return Response.json({ error: "We couldn't reach the music catalogue. Try again in a minute." }, { status: 502 });
  }
}
