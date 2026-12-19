'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useAuth, UserButton } from '@clerk/nextjs';

export function LandingNavbar() {
  const { isSignedIn, isLoaded } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <header className="fixed top-5 inset-x-0 mx-auto z-50 w-[92%] max-w-4xl transition-all">
      <div className="rounded-full bg-[#0c0e14]/80 backdrop-blur-xl border border-white/[0.08] shadow-xl shadow-black/50 px-5 sm:px-6 h-12 flex items-center justify-between">
        {/* Brand Logo */}
        <Link href="/" className="flex items-center gap-1.5 group" aria-label="Crackrr Home">
          <span className="font-semibold text-base tracking-tight text-white flex items-center group-hover:text-[#ff9e4f] transition-colors">
            crackrr<span className="text-[#ff9e4f] ml-0.5">•</span>
          </span>
        </Link>

        {/* Desktop Navigation Links */}
        <nav aria-label="Primary Navigation" className="hidden md:flex items-center gap-8 text-xs sm:text-sm text-zinc-400 font-normal">
          <a
            href="#practice"
            className="hover:text-white transition-colors duration-150"
          >
            Practice
          </a>
          <a
            href="#how-it-works"
            className="hover:text-white transition-colors duration-150"
          >
            How it works
          </a>
          <a
            href="#features"
            className="hover:text-white transition-colors duration-150"
          >
            Features
          </a>
          <a
            href="#faq"
            className="hover:text-white transition-colors duration-150"
          >
            FAQ
          </a>
        </nav>

        {/* Desktop Actions */}
        <div className="hidden md:flex items-center gap-4">
          {isLoaded && isSignedIn ? (
            <>
              <Link
                href="/dashboard"
                className="inline-flex items-center justify-center gap-1 text-xs sm:text-sm font-medium px-4 py-1.5 rounded-full bg-[#ff9e4f] text-[#080a0e] hover:bg-[#ffaa66] transition-all"
              >
                <span>Dashboard</span>
                <span className="text-xs">→</span>
              </Link>
              <UserButton />
            </>
          ) : (
            <>
              <Link
                href="/sign-in"
                className="text-xs sm:text-sm text-zinc-400 hover:text-white transition-colors"
              >
                Log in
              </Link>
              <Link
                href="/sign-up"
                className="inline-flex items-center justify-center gap-1 text-xs sm:text-sm font-medium px-4 py-1.5 rounded-full bg-[#ff9e4f] text-[#080a0e] hover:bg-[#ffaa66] transition-all"
              >
                <span>Get started</span>
                <span className="text-xs">→</span>
              </Link>
            </>
          )}
        </div>

        {/* Mobile Menu Button */}
        <button
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          className="md:hidden p-1 text-zinc-400 hover:text-white rounded-full focus:outline-none"
          aria-label="Toggle Menu"
          aria-expanded={mobileMenuOpen}
        >
          <svg
            className="w-5 h-5"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            {mobileMenuOpen ? (
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="1.5"
                d="M6 18L18 6M6 6l12 12"
              />
            ) : (
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="1.5"
                d="M4 6h16M4 12h16M4 18h16"
              />
            )}
          </svg>
        </button>
      </div>

      {/* Mobile Dropdown */}
      {mobileMenuOpen && (
        <div className="md:hidden mt-2 rounded-2xl border border-white/[0.08] bg-[#0c0e14]/95 backdrop-blur-2xl p-5 space-y-3 shadow-2xl">
          <a
            href="#practice"
            onClick={() => setMobileMenuOpen(false)}
            className="block text-sm text-zinc-300 hover:text-white py-1"
          >
            Practice
          </a>
          <a
            href="#how-it-works"
            onClick={() => setMobileMenuOpen(false)}
            className="block text-sm text-zinc-300 hover:text-white py-1"
          >
            How it works
          </a>
          <a
            href="#features"
            onClick={() => setMobileMenuOpen(false)}
            className="block text-sm text-zinc-300 hover:text-white py-1"
          >
            Features
          </a>
          <a
            href="#faq"
            onClick={() => setMobileMenuOpen(false)}
            className="block text-sm text-zinc-300 hover:text-white py-1"
          >
            FAQ
          </a>
          <div className="pt-3 border-t border-white/[0.08] flex items-center justify-between">
            {isLoaded && isSignedIn ? (
              <>
                <Link
                  href="/dashboard"
                  onClick={() => setMobileMenuOpen(false)}
                  className="text-xs font-semibold py-1.5 px-4 rounded-full bg-[#ff9e4f] text-[#080a0e]"
                >
                  Dashboard →
                </Link>
                <UserButton />
              </>
            ) : (
              <>
                <Link
                  href="/sign-in"
                  className="text-sm text-zinc-400 hover:text-white"
                >
                  Log in
                </Link>
                <Link
                  href="/sign-up"
                  className="text-xs font-semibold py-1.5 px-4 rounded-full bg-[#ff9e4f] text-[#080a0e]"
                >
                  Get started →
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
