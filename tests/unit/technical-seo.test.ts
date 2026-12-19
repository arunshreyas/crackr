import { test, describe } from 'node:test';
import assert from 'node:assert';
import {
  siteConfig,
  absoluteUrl,
  constructMetadata,
  noIndexMetadata,
} from '../../lib/seo/site';
import {
  getOrganizationSchema,
  getWebSiteSchema,
  getSoftwareApplicationSchema,
  getBreadcrumbSchema,
  getFaqSchema,
} from '../../lib/seo/schema';
import sitemap from '../../app/sitemap';
import robots from '../../app/robots';

describe('Technical SEO — URL & Metadata Architecture', () => {
  test('absoluteUrl produces normalized canonical URLs', () => {
    const base = siteConfig.url.replace(/\/+$/, '');
    assert.strictEqual(absoluteUrl('/'), base);
    assert.strictEqual(absoluteUrl(''), base);
    assert.strictEqual(absoluteUrl('/privacy'), `${base}/privacy`);
    assert.strictEqual(absoluteUrl('terms'), `${base}/terms`);
    assert.strictEqual(absoluteUrl('/nested/subpath'), `${base}/nested/subpath`);
  });

  test('constructMetadata builds valid OpenGraph and Twitter cards for indexable pages', () => {
    const meta = constructMetadata({
      title: 'Practice Mechanics',
      description: 'Master JEE Mechanics with instant feedback.',
      path: '/practice/mechanics',
    });

    assert.strictEqual(meta.title, 'Practice Mechanics');
    assert.strictEqual(meta.description, 'Master JEE Mechanics with instant feedback.');
    assert.ok(meta.alternates?.canonical);
    assert.strictEqual(meta.alternates.canonical, absoluteUrl('/practice/mechanics'));

    // Verify homepage uses absolute title to avoid template duplication
    const homeMeta = constructMetadata({ path: '/' });
    assert.deepStrictEqual(homeMeta.title, {
      absolute: 'Crackrr — JEE MCQ Practice & Diagnostic Mastery',
    });

    // OpenGraph assertions
    assert.ok(meta.openGraph);
    const og = meta.openGraph as Record<string, unknown>;
    assert.strictEqual(og.title, 'Practice Mechanics | Crackrr');
    assert.strictEqual(og.url, absoluteUrl('/practice/mechanics'));
    assert.strictEqual(og.siteName, 'Crackrr');
    assert.strictEqual(og.type, 'website');
    assert.ok(Array.isArray(og.images));

    // Twitter assertions
    assert.ok(meta.twitter);
    const tw = meta.twitter as Record<string, unknown>;
    assert.strictEqual(tw.card, 'summary_large_image');
    assert.strictEqual(tw.creator, '@crackrrapp');

    // Robots allow index
    const robotsObj = meta.robots as Record<string, unknown>;
    assert.strictEqual(robotsObj.index, true);
    assert.strictEqual(robotsObj.follow, true);
  });

  test('noIndexMetadata strictly blocks indexing on private routes', () => {
    const meta = noIndexMetadata('Student Dashboard');
    assert.strictEqual(meta.title, 'Student Dashboard | Crackrr');

    const robotsObj = meta.robots as Record<string, unknown>;
    assert.strictEqual(robotsObj.index, false);
    assert.strictEqual(robotsObj.follow, false);
    assert.strictEqual(robotsObj.nocache, true);

    const googleBot = robotsObj.googleBot as Record<string, unknown>;
    assert.strictEqual(googleBot.index, false);
    assert.strictEqual(googleBot.follow, false);
    assert.strictEqual(googleBot.noimageindex, true);
  });
});

describe('Technical SEO — Structured Data (JSON-LD) Invariants', () => {
  test('Organization schema adheres to Schema.org standard', () => {
    const org = getOrganizationSchema();
    assert.strictEqual(org['@context'], 'https://schema.org');
    assert.strictEqual(org['@type'], 'Organization');
    assert.strictEqual(org.name, 'Crackrr');
    assert.strictEqual(org.url, siteConfig.url);
    assert.ok(org.logo);
    assert.ok(org.email);
  });

  test('WebSite schema is correctly typed and links to Organization', () => {
    const site = getWebSiteSchema();
    assert.strictEqual(site['@context'], 'https://schema.org');
    assert.strictEqual(site['@type'], 'WebSite');
    assert.strictEqual(site.url, siteConfig.url);
    assert.strictEqual(site.inLanguage, 'en-US');
    assert.ok(site.publisher);
  });

  test('SoftwareApplication schema defines category and free pricing', () => {
    const app = getSoftwareApplicationSchema();
    assert.strictEqual(app['@context'], 'https://schema.org');
    assert.strictEqual(app['@type'], 'SoftwareApplication');
    assert.strictEqual(app.applicationCategory, 'EducationalApplication');
    assert.strictEqual(app.offers.price, '0');
  });

  test('BreadcrumbList schema structures multi-tier navigation', () => {
    const breadcrumb = getBreadcrumbSchema([
      { name: 'Home', path: '/' },
      { name: 'Privacy Policy', path: '/privacy' },
    ]);

    assert.strictEqual(breadcrumb['@context'], 'https://schema.org');
    assert.strictEqual(breadcrumb['@type'], 'BreadcrumbList');
    assert.strictEqual(breadcrumb.itemListElement.length, 2);
    assert.strictEqual(breadcrumb.itemListElement[0].position, 1);
    assert.strictEqual(breadcrumb.itemListElement[0].name, 'Home');
    assert.strictEqual(breadcrumb.itemListElement[1].position, 2);
    assert.strictEqual(breadcrumb.itemListElement[1].name, 'Privacy Policy');
    assert.strictEqual(breadcrumb.itemListElement[1].item, absoluteUrl('/privacy'));
  });

  test('FAQPage schema matches real educational question items', () => {
    const faq = getFaqSchema([
      {
        question: 'What syllabus does Crackrr cover?',
        answer: 'Crackrr covers JEE Main & Advanced Physics, Chemistry, and Math.',
      },
    ]);

    assert.strictEqual(faq['@context'], 'https://schema.org');
    assert.strictEqual(faq['@type'], 'FAQPage');
    assert.strictEqual(faq.mainEntity.length, 1);
    assert.strictEqual(faq.mainEntity[0]['@type'], 'Question');
    assert.strictEqual(faq.mainEntity[0].name, 'What syllabus does Crackrr cover?');
    assert.strictEqual(
      faq.mainEntity[0].acceptedAnswer.text,
      'Crackrr covers JEE Main & Advanced Physics, Chemistry, and Math.'
    );
  });
});

describe('Technical SEO — Sitemap & Robots Invariants', () => {
  test('Sitemap includes only canonical public routes and excludes auth routes', () => {
    const entries = sitemap();
    const urls = entries.map((e) => e.url);

    // Public routes must exist
    assert.ok(urls.includes(absoluteUrl('/')));
    assert.ok(urls.includes(absoluteUrl('/privacy')));
    assert.ok(urls.includes(absoluteUrl('/terms')));

    // Auth and private routes MUST NOT be in sitemap
    assert.strictEqual(urls.includes(absoluteUrl('/sign-in')), false);
    assert.strictEqual(urls.includes(absoluteUrl('/sign-up')), false);
    assert.strictEqual(urls.includes(absoluteUrl('/dashboard')), false);
    assert.strictEqual(urls.includes(absoluteUrl('/practice')), false);
    assert.strictEqual(urls.includes(absoluteUrl('/revision')), false);
    assert.strictEqual(urls.includes(absoluteUrl('/notes')), false);

    // Priorities must be within [0, 1]
    for (const entry of entries) {
      assert.ok(entry.priority !== undefined && entry.priority >= 0 && entry.priority <= 1);
    }
  });

  test('Robots protects all private dashboards and auth pages while allowing public routes', () => {
    const result = robots();
    assert.ok(result.rules);

    // Flatten rules
    const rulesArray = Array.isArray(result.rules) ? result.rules : [result.rules];
    const rule = rulesArray[0];

    assert.strictEqual(rule.userAgent, '*');

    const allowList = Array.isArray(rule.allow) ? rule.allow : [rule.allow];
    const disallowList = Array.isArray(rule.disallow) ? rule.disallow : [rule.disallow];

    // Allowed public paths
    assert.ok(allowList.includes('/'));
    assert.ok(allowList.includes('/privacy'));
    assert.ok(allowList.includes('/terms'));

    // Disallowed private paths
    assert.ok(disallowList.includes('/dashboard'));
    assert.ok(disallowList.includes('/practice'));
    assert.ok(disallowList.includes('/progress'));
    assert.ok(disallowList.includes('/profile'));
    assert.ok(disallowList.includes('/settings'));
    assert.ok(disallowList.includes('/onboarding'));
    assert.ok(disallowList.includes('/revision'));
    assert.ok(disallowList.includes('/notes'));
    assert.ok(disallowList.includes('/ranks'));
    assert.ok(disallowList.includes('/leaderboard'));
    assert.ok(disallowList.includes('/sign-in'));
    assert.ok(disallowList.includes('/sign-up'));
    assert.ok(disallowList.includes('/api/'));

    // Critical: do NOT disallow /_next/ (breaks rendering in Googlebot)
    assert.strictEqual(disallowList.includes('/_next/'), false);

    // Sitemap URL must be specified
    assert.strictEqual(result.sitemap, `${siteConfig.url}/sitemap.xml`);
  });
});
