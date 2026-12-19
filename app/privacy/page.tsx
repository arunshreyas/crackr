import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { constructMetadata } from '@/lib/seo/site';
import { getBreadcrumbSchema } from '@/lib/seo/schema';
import { JsonLd } from '@/components/seo/JsonLd';

export const metadata: Metadata = constructMetadata({
  title: 'Privacy Policy',
  description:
    'Understand how Crackrr collects, uses, and protects your practice, diagnostic, and personal data.',
  path: '/privacy',
});

export default function PrivacyPolicyPage() {
  const lastUpdated = 'October 3, 2026';
  const breadcrumbSchema = getBreadcrumbSchema([
    { name: 'Home', path: '/' },
    { name: 'Privacy Policy', path: '/privacy' },
  ]);

  return (
    <div className="min-h-screen bg-[#080A0E] text-zinc-100 flex flex-col justify-between py-12 px-4 sm:px-6 lg:px-8">
      <JsonLd data={breadcrumbSchema} />
      <div className="max-w-3xl mx-auto w-full">
        {/* Header Navigation */}
        <header className="flex items-center justify-between pb-8 mb-8 border-b border-white/[0.08]">
          <Link href="/" className="inline-flex items-center gap-1.5 group" aria-label="Crackrr Home">
            <span className="text-xl font-bold tracking-tight text-white group-hover:text-[#FF9D50] transition-colors">
              crackrr<span className="text-[#FF9D50]">•</span>
            </span>
          </Link>
          <Link
            href="/"
            className="text-xs text-zinc-400 hover:text-white transition-colors"
          >
            ← Back to Home
          </Link>
        </header>

        {/* Breadcrumb Navigation for SEO & Accessibility */}
        <nav aria-label="Breadcrumb" className="mb-6 text-xs text-zinc-500">
          <ol className="flex items-center space-x-2">
            <li>
              <Link href="/" className="hover:text-zinc-300 transition-colors">
                Home
              </Link>
            </li>
            <li>/</li>
            <li className="text-zinc-300 font-medium" aria-current="page">
              Privacy Policy
            </li>
          </ol>
        </nav>

        {/* Content */}
        <main className="space-y-8 text-sm text-zinc-300 leading-relaxed">
          <div>
            <h1 className="text-3xl font-bold text-white tracking-tight">Privacy Policy</h1>
            <p className="text-xs text-zinc-400 mt-2">Last Updated: {lastUpdated}</p>
          </div>

          <section className="space-y-3">
            <h2 className="text-base font-semibold text-white">1. Introduction</h2>
            <p>
              Crackrr (&quot;we&quot;, &quot;our&quot;, or &quot;us&quot;) provides an adaptive practice platform for students preparing for competitive examinations like JEE. This Privacy Policy outlines how we collect, use, disclose, and safeguard your information when you access or use our web application at <code className="text-white font-mono text-xs">crackrr.vercel.app</code>. Use of Crackrr is also governed by our <Link href="/terms" className="text-[#FF9D50] hover:underline">Terms of Service</Link>.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-base font-semibold text-white">2. Information We Collect</h2>
            <p>We collect only the information necessary to provide and personalize your practice experience:</p>
            <ul className="list-disc pl-5 space-y-2 text-zinc-300">
              <li>
                <strong className="text-white">Account Information:</strong> Name, email address, username, and authentication identifiers provided through our authentication provider (Clerk).
              </li>
              <li>
                <strong className="text-white">Academic & Profile Details:</strong> Current grade/class, subject stream (PCM, PCB, etc.), school or coaching institution, and daily practice targets.
              </li>
              <li>
                <strong className="text-white">Practice & Diagnostic Data:</strong> Question attempts, selected options, response times, session durations, accuracy metrics, chapter mastery, XP earned, streaks, and achievement progress.
              </li>
              <li>
                <strong className="text-white">Technical Usage Data:</strong> Standard server logs, device types, browser user-agents, and IP addresses used strictly for security, rate-limiting, and error diagnostics.
              </li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-base font-semibold text-white">3. How We Use Your Information</h2>
            <p>Your data is used strictly for the following purposes:</p>
            <ul className="list-disc pl-5 space-y-2 text-zinc-300">
              <li>Providing, maintaining, and personalizing the practice experience and question recommendations.</li>
              <li>Calculating performance analytics, chapter mastery, and gamification rewards (XP, streaks, ranks).</li>
              <li>Authenticating your identity and preventing unauthorized access or abuse.</li>
              <li>Communicating critical service updates, account notifications, or support responses.</li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-base font-semibold text-white">4. Third-Party Service Providers</h2>
            <p>We rely on trusted third-party cloud infrastructure providers to operate the platform:</p>
            <ul className="list-disc pl-5 space-y-2 text-zinc-300">
              <li>
                <strong className="text-white">Clerk:</strong> User authentication and session management.
              </li>
              <li>
                <strong className="text-white">Vercel:</strong> Cloud hosting, serverless edge compute, and CDN.
              </li>
              <li>
                <strong className="text-white">PostgreSQL:</strong> Secure database storage and persistence.
              </li>
            </ul>
            <p>We do not sell, rent, or monetize student personal information to third parties or advertising networks.</p>
          </section>

          <section className="space-y-3">
            <h2 className="text-base font-semibold text-white">5. Data Retention and Account Deletion</h2>
            <p>
              We retain your personal data for as long as your account remains active. You can permanently delete your entire account and all associated practice history, answers, XP, and personal information at any time directly through your account Settings page (&quot;Danger Zone&quot;). Upon confirmation, your data is permanently removed from our active database and authentication systems.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-base font-semibold text-white">6. Data Security</h2>
            <p>
              We implement industry-standard security measures including HTTPS/TLS encryption in transit, strict server-side authorization checks, database row-level security, and principle-of-least-privilege secret management. However, no internet transmission is 100% secure, and we encourage users to maintain secure login credentials.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-base font-semibold text-white">7. Contact Us</h2>
            <p>
              If you have any questions or concerns regarding this Privacy Policy, please contact us at <code className="text-white font-mono text-xs">privacy@crackrr.app</code>.
            </p>
          </section>
        </main>

        {/* Footer */}
        <footer className="mt-12 pt-6 border-t border-white/[0.08] flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-zinc-500">
          <span>Crackrr • Practice smarter. Get better. Faster.</span>
          <div className="flex items-center gap-4 text-zinc-400">
            <Link href="/" className="hover:text-white transition-colors">
              Home
            </Link>
            <Link href="/terms" className="hover:text-white transition-colors">
              Terms of Service
            </Link>
          </div>
        </footer>
      </div>
    </div>
  );
}
