import { findSongs } from '@/lib/nowplaying';

// ?q= a song name or a share link (Spotify, YouTube, YouTube Music, Apple Music, JioSaavn)
export async function GET(req: Request) {
  const q = new URL(req.url).searchParams.get('q')?.trim().slice(0, 300) ?? '';
  if (q.length < 2) return Response.json({ songs: [], from: null });
  try { return Response.json(await findSongs(q)); } catch { return Response.json({ songs: [], from: null }); }
}
