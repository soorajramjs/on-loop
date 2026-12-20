import { Suspense } from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { readMatchCode, verdictFor } from '@/lib/link';
import { sharedMatch } from '@/lib/shared';
import { SharedMatch } from '@/components/Shared';

export async function generateMetadata({ params }: { params: Promise<{ code: string }> }): Promise<Metadata> {
  const l = readMatchCode((await params).code);
  if (!l) return {};
  const title = `${l.score}% playlist match`;
  const description = `${verdictFor(l.score)} Do your playlists match?`;
  return { title: `${title} · On Loop`, description, openGraph: { title, description, type: 'website' }, twitter: { card: 'summary_large_image', title, description } };
}

async function Body({ params }: { params: Promise<{ code: string }> }) {
  const d = await sharedMatch((await params).code);
  if (!d) notFound();
  return <SharedMatch d={d} />;
}

export default function Page({ params }: { params: Promise<{ code: string }> }) {
  return <Suspense fallback={null}><Body params={params} /></Suspense>;
}
