# Crackrr Common Issues & Diagnostic Signatures

## 1. React 19 Hydration Mismatch
- **Symptoms**: `Hydration failed because the server-rendered HTML didn't match the client` or `In HTML, <button> cannot be a descendant of <button>`.
- **Cause**: Interactive elements nested inside other interactive elements, or SSR rendering non-deterministic content.
- **Fix**: Replace nested `<button>` with an unnested sibling `<div>` layout or separate action buttons. See `tests/unit/practice-markup.test.ts` for reference invariants.

## 2. Next.js 16 Route Params Unawaited
- **Symptoms**: `Error: Route "[param]" used params.slug without awaiting it`.
- **Cause**: In Next.js 16, `params` and `searchParams` are Promises in Server Components.
- **Fix**: Declare `params: Promise<{ slug: string }>` and invoke `const { slug } = await params;` before reading.

## 3. Prisma Connection Timeout / Socket Drop (P1001)
- **Symptoms**: `PrismaClientInitializationError: Can't reach database server at ...` or `57P01: admin_shutdown`.
- **Cause**: Ephemeral network disconnection or serverless connection pool spike.
- **Fix**: Wrap database queries in `withDatabaseRetry(...)` from `@/lib/server/db/resilience`. Ensure `pg.Pool` has bounded connection timeouts (5000ms).

## 4. KaTeX Parse Error in JEE Questions
- **Symptoms**: `ParseError: KaTeX parse error: Expected 'EOF', got '\buildrel' at position...`
- **Cause**: Plain-TeX macros or unescaped reaction arrows in chemistry/physics PYQs.
- **Fix**: Run input through LaTeX normalization helpers before passing to KaTeX renderer. Converts `\buildrel` to `\xrightarrow{}`, fixes unclosed delimiters, and balances math tags.

## 5. Clerk Auth UNAUTHORIZED or ONBOARDING_REQUIRED
- **Symptoms**: Server Action throws `UNAUTHORIZED` or `ONBOARDING_REQUIRED`.
- **Cause**: User is either not logged in, or has not completed the onboarding flow in `app/onboarding`.
- **Fix**: Ensure test fixtures create a `UserProfile` with `onboardingCompleted: true`, or redirect client to `/onboarding`.
