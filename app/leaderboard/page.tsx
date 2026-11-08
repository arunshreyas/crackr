import { redirect } from 'next/navigation';
import type { Metadata } from 'next';
import { noIndexMetadata } from '@/lib/seo/site';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = noIndexMetadata('Leaderboard');

export default function LeaderboardPage() {
  redirect('/profile');
}
