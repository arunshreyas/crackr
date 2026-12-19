import type { NextConfig } from "next";

if (process.env.VERCEL_ENV === "preview" &&
    process.env.VERCEL_GIT_COMMIT_REF === "feat/pvp-completion") {
  for (const key of ["DATABASE_URL", "DIRECT_URL"]) {
    const database = new URL(process.env[key] || "about:blank");
    if (database.username !== "postgres.cnamsyuxjiodqbvgehta" ||
        database.hostname !== "aws-0-eu-west-2.pooler.supabase.com") {
      throw new Error("This preview requires the isolated staging database");
    }
  }
  if (!process.env.CLERK_SECRET_KEY?.startsWith("sk_test_") ||
      !process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY?.startsWith("pk_test_")) {
    throw new Error("This preview requires Clerk development credentials");
  }
}

const nextConfig: NextConfig = {
  outputFileTracingIncludes: { "/*": ["./certs/supabase.crt"] },
  env: {
    NEXT_PUBLIC_CLERK_JS_URL:
      process.env.NEXT_PUBLIC_CLERK_JS_URL ||
      "https://cdn.jsdelivr.net/npm/@clerk/clerk-js@6/dist/clerk.browser.js",
    NEXT_PUBLIC_CLERK_UI_URL:
      process.env.NEXT_PUBLIC_CLERK_UI_URL ||
      "https://cdn.jsdelivr.net/npm/@clerk/ui@1/dist/ui.browser.js",
  },
};

export default nextConfig;
