import React from 'react';

export interface FaqItem {
  question: string;
  answer: string;
}

export const landingFaqs: FaqItem[] = [
  {
    question: 'What syllabus and examinations does Crackrr cover?',
    answer:
      'Practise JEE Main previous-year questions in Physics, Chemistry and Mathematics by chapter and topic.',
  },
  {
    question: "How does Crackrr's Smart Revision system work?",
    answer:
      'Crackrr employs an automated spaced repetition engine. Questions you miss, take disproportionate time on, or flag for review are intelligently categorized into Weak Concept buckets and re-queued across expanding intervals (+1d, +3d, +7d, +14d, +30d) until mastery is verified.',
  },
  {
    question: 'How are XP, ranks, and streaks calculated?',
    answer:
      'Correct answers earn 20 XP. A perfect session of at least five questions earns 40 bonus XP. Wrong-answer penalties depend on your level.',
  },
  {
    question: 'Can I target specific chapters and subtopics?',
    answer:
      'Yes. You can filter practice sessions by subject (Physics, Chemistry, Mathematics), specific syllabus chapters (e.g., Work, Energy & Power, Organic Chemistry, or Coordinate Geometry), and difficulty tier to focus on the concepts that most impact your score.',
  },
  {
    question: 'Is Crackrr free for JEE aspirants?',
    answer:
      'Yes. Core question practice, verified PYQs, instant answer feedback, chapter diagnostics, and Smart Revision queues are freely available to help every student prepare deliberately.',
  },
];

export function FaqSection() {
  return (
    <section
      id="faq"
      aria-labelledby="faq-heading"
      className="py-28 px-4 sm:px-6 lg:px-8 border-t border-white/[0.06] bg-[#07090d]"
    >
      <div className="max-w-4xl mx-auto">
        {/* Section Header */}
        <div className="max-w-xl mb-14">
          <h2
            id="faq-heading"
            className="text-3xl sm:text-4xl font-medium text-white tracking-tight"
          >
            Frequently asked questions
          </h2>
          <p className="mt-3 text-base text-zinc-400 font-normal leading-relaxed">
            Everything you need to know about Crackrr, syllabus coverage, and our
            deliberate practice methodology.
          </p>
        </div>

        {/* FAQ Grid */}
        <div className="space-y-6">
          {landingFaqs.map((faq, index) => (
            <div
              key={index}
              className="rounded-xl border border-white/[0.08] bg-[#0c0e14] p-6 space-y-2.5 transition-all"
            >
              <h3 className="text-base sm:text-lg font-medium text-white tracking-tight">
                {faq.question}
              </h3>
              <p className="text-sm text-zinc-400 leading-relaxed font-normal">
                {faq.answer}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
