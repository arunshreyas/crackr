import type { MetadataRoute } from 'next';
import { siteConfig } from '@/lib/seo/site';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: ['/', '/privacy', '/terms', '/opengraph-image'],
        disallow: [
          '/dashboard',
          '/practice',
          '/progress',
          '/profile',
          '/settings',
          '/onboarding',
          '/revision',
          '/notes',
          '/ranks',
          '/leaderboard',
          '/sign-in',
          '/sign-up',
          '/api/',
        ],
      },
    ],
    sitemap: `${siteConfig.url}/sitemap.xml`,
  };
}
