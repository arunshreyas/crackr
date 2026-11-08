'use client';

import React, { useState } from 'react';

const options = [
  { id: 'A', text: '16 J' },
  { id: 'B', text: '28 J' },
  { id: 'C', text: '-50 J' },
  { id: 'D', text: '-40 J' },
];

export function InteractivePracticePreview() {
  const [selectedOption, setSelectedOption] = useState<string>('B');
  const [markedForReview, setMarkedForReview] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  return (
    <div className="rounded-xl border border-white/[0.08] bg-[#0c0e14] shadow-2xl overflow-hidden">
      {/* Question Header */}
      <div className="px-6 py-4 border-b border-white/[0.06] flex items-center justify-between text-xs">
        <div className="text-zinc-400 font-mono">
          <span className="text-white font-medium">Physics</span> · Work, Energy & Power
        </div>
        <div className="flex items-center gap-4 text-zinc-400 font-mono">
          <span>Question 4 of 20</span>
          <button
            type="button"
            className="text-zinc-400 hover:text-white transition-colors"
          >
            Flag question
          </button>
        </div>
      </div>

      {/* Problem Statement & Options */}
      <div className="p-6 sm:p-8 space-y-6">
        <div>
          <div className="text-xs font-mono text-zinc-400 mb-2">Problem</div>
          <p className="text-base sm:text-lg text-zinc-100 font-normal leading-relaxed">
            A particle of mass 2 kg moves along the x-axis under the influence
            of a conservative force field where the potential energy is given by{' '}
            <span className="font-mono text-[#16cfd9] bg-white/[0.04] px-2 py-0.5 rounded">
              U(x) = -3x² - 6x + 2
            </span>
            . What is the work done by the force as the particle moves from{' '}
            <span className="font-mono text-[#16cfd9]">x = -1 m</span> to{' '}
            <span className="font-mono text-[#16cfd9]">x = 3 m</span>?
          </p>
        </div>

        {/* Multiple Choice Options */}
        <div className="space-y-2.5 pt-1" role="radiogroup" aria-label="Answer options">
          {options.map((option) => {
            const isSelected = selectedOption === option.id;
            return (
              <div
                key={option.id}
                role="radio"
                aria-checked={isSelected}
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === ' ' || e.key === 'Enter') {
                    setSelectedOption(option.id);
                  }
                }}
                onClick={() => setSelectedOption(option.id)}
                className={`px-4 py-3 rounded-lg border cursor-pointer transition-all flex items-center justify-between ${
                  isSelected
                    ? 'bg-white/[0.04] border-[#ff9e4f] text-white'
                    : 'bg-[#090b10] border-white/[0.06] hover:border-white/[0.15] text-zinc-300'
                }`}
              >
                <div className="flex items-center gap-3">
                  <span
                    className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-mono font-medium ${
                      isSelected
                        ? 'bg-[#ff9e4f] text-[#080a0e]'
                        : 'bg-white/[0.06] text-zinc-400'
                    }`}
                  >
                    {option.id}
                  </span>
                  <span className="text-sm font-medium">{option.text}</span>
                </div>
                {isSelected && (
                  <span className="text-[11px] font-mono text-[#ff9e4f]">
                    Selected
                  </span>
                )}
              </div>
            );
          })}
        </div>

        {/* Workspace Footer */}
        <div className="pt-4 border-t border-white/[0.06] flex flex-col sm:flex-row items-center justify-between gap-4 text-xs">
          <label className="flex items-center gap-2 text-zinc-400 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={markedForReview}
              onChange={(e) => setMarkedForReview(e.target.checked)}
              className="rounded border-white/[0.1] bg-[#090b10] text-[#ff9e4f] focus:ring-0"
            />
            <span>Mark for review</span>
          </label>

          <div className="hidden md:flex items-center gap-3 font-mono text-zinc-400">
            <span>[1-4] Select</span>
            <span>·</span>
            <span>[J/K] Navigate</span>
            <span>·</span>
            <span>[Enter] Submit</span>
          </div>

          <button
            type="button"
            onClick={() => setSubmitted(true)}
            className="w-full sm:w-auto px-5 py-2 rounded-full bg-[#ff9e4f] hover:bg-[#ffaa66] text-[#080a0e] font-semibold transition-colors"
          >
            {submitted ? 'Submitted ✓' : 'Submit answer →'}
          </button>
        </div>
      </div>
    </div>
  );
}
