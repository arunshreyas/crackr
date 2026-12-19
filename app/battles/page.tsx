import { notFound, redirect } from 'next/navigation';
import { getAuthenticatedUser } from '@/lib/server/auth';
import { noIndexMetadata } from '@/lib/seo/site';
import Arena from './Arena';
export const dynamic = 'force-dynamic';
export const metadata = noIndexMetadata('Battles');
export default async function Page() {
  if (process.env.PVP_ENABLED !== 'true') notFound();
  const auth = await getAuthenticatedUser();
  if (!auth?.profile.onboardingCompleted) redirect('/onboarding');
  return <Arena username={auth.profile.username} />;
}
