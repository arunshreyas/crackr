import type { MetadataRoute } from 'next';
import { absoluteUrl } from '@/lib/seo/site';

export default function sitemap(): MetadataRoute.Sitemap {
  // Use reliable document timestamps rather than churning new Date() on every request
  const siteReleaseDate = new Date('2026-10-03T00:00:00.000Z');

  return [
    {
      url: absoluteUrl('/'),
      lastModified: new Date(),
      changeFrequency: 'daily',
      priority: 1.0,
    },
    {
      url: absoluteUrl('/privacy'),
      lastModified: siteReleaseDate,
      changeFrequency: 'monthly',
      priority: 0.3,
    },
    {
      url: absoluteUrl('/terms'),
      lastModified: siteReleaseDate,
      changeFrequency: 'monthly',
      priority: 0.3,
    },
  ];
}
