import { matchRead } from '@/lib/match';
import type { Artist } from '@/lib/types';

type Body = { me?: Artist[]; them?: Artist[]; myName?: string; theirName?: string };
const clean = (xs: Artist[] = []) => xs.filter(a => a && Number.isFinite(a.id) && a.name).slice(0, 5);

export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as Body;
  const me = clean(body.me), them = clean(body.them);
  if (me.length < 3 || them.length < 3) return Response.json({ error: 'Add at least three artists on each side.' }, { status: 400 });
  try {
    return Response.json(await matchRead(me, them, body.myName?.slice(0, 24) ?? null, body.theirName?.slice(0, 24) ?? null));
  } catch {
    return Response.json({ error: "We couldn't reach the music catalogue. Try again in a minute." }, { status: 502 });
  }
}
