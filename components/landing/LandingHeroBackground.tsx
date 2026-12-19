'use client';

import React from 'react';
import dynamic from 'next/dynamic';

const PlasmaWave = dynamic(
  () => import('@/components/PlasmaWave/PlasmaWave'),
  { ssr: false }
);

export function LandingHeroBackground() {
  return (
    <div
      className="absolute top-12 left-1/2 -translate-x-1/2 w-full max-w-5xl h-[560px] overflow-hidden pointer-events-none z-0 opacity-85"
      aria-hidden="true"
    >
      <PlasmaWave
        colors={['#FF9E4F', '#16CFD9']}
        speed1={0.04}
        speed2={0.04}
        focalLength={0.9}
        bend1={0.8}
        bend2={0.4}
        dir2={1.0}
        rotationDeg={0}
        yOffset={-40}
      />
      {/* Top & Bottom Vignette Mask */}
      <div className="absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-[#080a0e] via-[#080a0e]/60 to-transparent pointer-events-none" />
      <div className="absolute inset-x-0 bottom-0 h-44 bg-gradient-to-t from-[#080a0e] via-[#080a0e]/80 to-transparent pointer-events-none" />
    </div>
  );
}
