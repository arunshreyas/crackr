import type { Metadata } from 'next';

export const siteConfig = {
  name: 'Crackrr',
  legalName: 'Crackrr Inc.',
  shortName: 'Crackrr',
  tagline: 'JEE MCQ Practice & Diagnostic Mastery',
  description:
    'Targeted JEE Main & Advanced practice platform with real PYQs, atomic answer validation, chapter-level diagnostics, and gamified progress tracking.',
  url:
    process.env.NEXT_PUBLIC_APP_URL ||
    process.env.NEXT_PUBLIC_SITE_URL ||
    'https://crackrr.vercel.app',
  ogImage: '/opengraph-image',
  twitterHandle: '@crackrrapp',
  supportEmail: 'support@crackrr.app',
  privacyEmail: 'privacy@crackrr.app',
  legalEmail: 'legal@crackrr.app',
  keywords: [
    'JEE Main practice',
    'JEE Advanced questions',
    'JEE PYQs',
    'Physics practice',
    'Chemistry practice',
    'Mathematics practice',
    'JEE mock questions',
    'Smart Revision',
    'Spaced repetition JEE',
    'Weak concept analysis',
    'Crackrr',
  ],
};

/**
 * Normalizes a relative or absolute path into a canonical absolute URL.
 */
export function absoluteUrl(path: string = '/'): string {
  const base = siteConfig.url.replace(/\/+$/, '');
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  if (cleanPath === '/') {
    return base;
  }
  return `${base}${cleanPath}`;
}

export interface ConstructMetadataOptions {
  title?: string;
  description?: string;
  path?: string;
  image?: string;
  noIndex?: boolean;
  keywords?: string[];
  type?: 'website' | 'article';
}

/**
 * Constructs a fully qualified Next.js Metadata object with consistent canonicals,
 * OpenGraph, Twitter cards, and robots directives.
 */
export function constructMetadata({
  title,
  description = siteConfig.description,
  path = '/',
  image = siteConfig.ogImage,
  noIndex = false,
  keywords = siteConfig.keywords,
  type = 'website',
}: ConstructMetadataOptions = {}): Metadata {
  const defaultTitle = `${siteConfig.name} — ${siteConfig.tagline}`;
  const isHome = path === '/' || !title;
  const pageTitle = isHome ? { absolute: defaultTitle } : title;
  const socialTitle = isHome ? defaultTitle : `${title} | ${siteConfig.name}`;
  const canonicalUrl = absoluteUrl(path);
  const imageUrl = image.startsWith('http') ? image : absoluteUrl(image);

  return {
    title: pageTitle,
    description,
    keywords,
    authors: [{ name: 'Crackrr Team' }],
    creator: siteConfig.name,
    publisher: siteConfig.name,
    metadataBase: new URL(siteConfig.url),
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      title: socialTitle,
      description,
      url: canonicalUrl,
      siteName: siteConfig.name,
      locale: 'en_US',
      type,
      images: [
        {
          url: imageUrl,
          width: 1200,
          height: 630,
          alt: `${siteConfig.name} — ${siteConfig.tagline}`,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: socialTitle,
      description,
      creator: siteConfig.twitterHandle,
      images: [imageUrl],
    },
    robots: noIndex
      ? {
          index: false,
          follow: false,
          googleBot: {
            index: false,
            follow: false,
          },
        }
      : {
          index: true,
          follow: true,
          googleBot: {
            index: true,
            follow: true,
            'max-video-preview': -1,
            'max-image-preview': 'large',
            'max-snippet': -1,
          },
        },
  };
}

/**
 * Metadata preset strictly disallowing indexing and following for private,
 * internal, or authenticated routes.
 */
export function noIndexMetadata(
  title?: string,
  description: string = 'Private student workspace on Crackrr.'
): Metadata {
  const pageTitle = title ? `${title} | ${siteConfig.name}` : siteConfig.name;

  return {
    title: pageTitle,
    description,
    robots: {
      index: false,
      follow: false,
      nocache: true,
      googleBot: {
        index: false,
        follow: false,
        noimageindex: true,
      },
    },
  };
}
