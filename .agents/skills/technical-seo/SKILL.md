---
name: technical-seo
description: >-
  Procedure for managing Crackrr's technical SEO, JSON-LD Schema.org structured data,
  sitemaps, robots.txt, metadata, and dynamic OpenGraph assets. Use when adding public routes
  or optimizing SEO performance.
---

# Technical SEO & Structured Data Workflow

This skill guides the implementation, validation, and maintenance of technical SEO, Schema.org JSON-LD structured data, and search engine discoverability in Crackrr.

## Activation Triggers
Activate this skill whenever:
- Adding or updating public landing pages or documentation.
- Modifying `lib/seo/schema.ts`, `lib/seo/site.ts`, `app/sitemap.ts`, or `app/robots.ts`.
- Implementing or verifying Schema.org JSON-LD markup.
- Adding OpenGraph and Twitter card metadata.

---

## Step-by-Step Procedure

### Step 1: Route Privacy & Indexing Classification
1. Determine whether the route is public or private:
   - **Public Routes**: `/`, `/privacy`, `/terms`, `/sitemap.xml`, `/robots.txt`. Must be listed in `isPublicRoute` in `proxy.ts` and allowed in `app/robots.ts`.
   - **Private Dashboard Routes**: `/dashboard`, `/practice`, `/revision`, `/notes`, `/leaderboard`, `/ranks`, `/settings`, `/onboarding`. Must be blocked from web crawlers in `app/robots.ts` and protected by Clerk.

### Step 2: Configure Route Metadata
Define Next.js 16 metadata in `page.tsx` or `layout.tsx`:
```typescript
import { Metadata } from 'next';
import { defaultMetadata } from '@/lib/seo/site';

export const metadata: Metadata = {
  ...defaultMetadata,
  title: 'JEE Mains Practice & Question Bank | Crackrr',
  description: 'Practice curated JEE Mains questions with instant step-by-step solutions...',
  alternates: {
    canonical: 'https://crackrr.in/practice',
  },
};
```

### Step 3: Inject Structured Data (JSON-LD)
1. Use helpers from `lib/seo/schema.ts` to generate valid Schema.org objects:
   - `getWebSiteSchema()`: Connects search action and organization details.
   - `getSoftwareApplicationSchema()`: Defines education app category, ratings, and free access.
   - `getBreadcrumbListSchema(items)`: Defines structured navigation hierarchy.
   - `getFAQPageSchema(items)`: Formats real questions and answers for rich search results.
2. Embed the JSON-LD script using the `<script type="application/ld+json">` helper in `components/seo/`.
3. Consult [Schema Templates Reference](./references/schema-templates.md).

### Step 4: Verify Sitemap & Robots Invariants
1. Ensure `app/sitemap.ts` includes all canonical public pages with accurate `lastModified` dates.
2. Ensure `app/robots.ts` explicitly disallows crawling of private user paths:
   ```typescript
   disallow: ['/dashboard/', '/practice/', '/revision/', '/notes/', '/settings/', '/api/']
   ```

### Step 5: Run Automated SEO Verification Tests
Execute the technical SEO test suite:
```bash
npx tsx --test tests/unit/technical-seo.test.ts
npm run build
```

---

## Quality Gates
- `tests/unit/technical-seo.test.ts` passes 100%.
- All public pages have canonical URLs and valid OpenGraph tags.
- Robots.txt protects private authenticated pages while allowing public ones.
- Schema.org JSON-LD contains no undefined properties or broken types.

---

## Failure Handling
- **Missing schema fields**: Ensure `url`, `@context`, and `@type` are non-null strings.
- **Robots.txt blocking public routes**: Check regex paths in `app/robots.ts`.
