import { redirect } from 'next/navigation';
import type { Metadata } from 'next';
import { noIndexMetadata } from '@/lib/seo/site';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = noIndexMetadata('Ranks');

export default function RanksPage() {
  redirect('/profile');
}
