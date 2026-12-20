import { Suspense } from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { SIGNS } from '@/lib/signs';
import { readSignCode } from '@/lib/link';
import { sharedSign } from '@/lib/shared';
import { SharedSign } from '@/components/Shared';

export async function generateMetadata({ params }: { params: Promise<{ code: string }> }): Promise<Metadata> {
  const l = readSignCode((await params).code);
  if (!l) return {};
  const S = SIGNS[l.sign];
  const title = `My playlist sign: ${S.title}`;
  const description = `${S.line} What's yours?`;
  return { title: `${title} · On Loop`, description, openGraph: { title, description, type: 'website' }, twitter: { card: 'summary_large_image', title, description } };
}

async function Body({ params }: { params: Promise<{ code: string }> }) {
  const d = await sharedSign((await params).code);
  if (!d) notFound();
  return <SharedSign d={d} />;
}

export default function Page({ params }: { params: Promise<{ code: string }> }) {
  return <Suspense fallback={null}><Body params={params} /></Suspense>;
}
