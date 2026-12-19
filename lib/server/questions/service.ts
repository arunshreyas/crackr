import 'server-only';
import { prisma } from '@/lib/server/db';
import { QuestionSubject, OptionLabel } from '@prisma/client';

export interface ChapterCatalogItem {
  name: string;
  questionCount: number;
}

export interface SubjectCatalog {
  PHYSICS: ChapterCatalogItem[];
  CHEMISTRY: ChapterCatalogItem[];
  MATHEMATICS: ChapterCatalogItem[];
}

export interface ClientSafeOption {
  id: string;
  label: OptionLabel;
  text: string;
  position: number;
}

export interface ClientSafeQuestion {
  id: string;
  text: string;
  subject: QuestionSubject;
  chapter: string;
  topic: string | null;
  year: number | null;
  paperTitle: string | null;
  difficulty: string | null;
  options: ClientSafeOption[];
  // NOTE: correctOption and explanation are NEVER returned here
}

let cachedCatalog: SubjectCatalog | null = null;
let catalogCacheTime = 0;
const CATALOG_CACHE_TTL_MS = 10 * 60 * 1000; // 10 minutes

/**
 * Returns available chapters and question counts grouped by subject with memory caching.
 */
export async function getSubjectChapterCatalog(): Promise<SubjectCatalog> {
  const now = Date.now();
  if (cachedCatalog && now - catalogCacheTime < CATALOG_CACHE_TTL_MS) {
    return cachedCatalog;
  }

  const groups = await prisma.question.groupBy({
    by: ['subject', 'chapter'],
    where: { type: 'MCQ' },
    _count: { id: true },
    orderBy: { chapter: 'asc' },
  });

  const catalog: SubjectCatalog = {
    PHYSICS: [],
    CHEMISTRY: [],
    MATHEMATICS: [],
  };

  for (const g of groups) {
    if (g.subject && catalog[g.subject]) {
      catalog[g.subject].push({
        name: g.chapter,
        questionCount: g._count.id,
      });
    }
  }

  cachedCatalog = catalog;
  catalogCacheTime = now;
  return catalog;
}

export function normalizeDifficulty(diff?: string | null): string | undefined {
  if (!diff) return undefined;
  const upper = diff.trim().toUpperCase();
  if (upper === 'ALL' || upper === 'ANY' || upper === 'MIXED') return undefined;
  if (upper === 'MODERATE' || upper === 'MEDIUM' || upper === 'MED' || upper === 'STANDARD') return 'MEDIUM';
  if (upper === 'EASY' || upper === 'EZ' || upper === 'FOUNDATION') return 'EASY';
  if (upper === 'HARD' || upper === 'DIFFICULT' || upper === 'CHALLENGER' || upper === 'ADVANCED') return 'HARD';
  return undefined;
}

/**
 * Retrieves questions for a practice session with strict answer security.
 */
export async function getQuestionsForPractice(params: {
  subject?: QuestionSubject;
  chapter?: string;
  topic?: string;
  difficulty?: string;
  count: number;
}): Promise<ClientSafeQuestion[]> {
  const { subject, chapter, topic, difficulty, count = 10 } = params;
  const normalizedDiff = normalizeDifficulty(difficulty);

  const baseWhere: Record<string, unknown> = {
    type: 'MCQ',
  };

  if (subject) baseWhere.subject = subject;
  if (chapter && chapter !== 'ALL') {
    baseWhere.chapter = chapter;
  }
  if (topic && topic !== 'ALL') {
    baseWhere.topic = topic;
  }

  const whereWithDiff = normalizedDiff
    ? { ...baseWhere, difficulty: normalizedDiff }
    : baseWhere;

  const selectFields = {
    id: true,
    text: true,
    subject: true,
    chapter: true,
    topic: true,
    year: true,
    paperTitle: true,
    difficulty: true,
    options: {
      orderBy: { position: 'asc' as const },
      select: {
        id: true,
        label: true,
        text: true,
        position: true,
      },
    },
  };

  // 1. Fetch candidate questions with full filter (subject, chapter, topic, difficulty)
  let questions = await prisma.question.findMany({
    where: whereWithDiff,
    take: count * 4,
    select: selectFields,
  });

  // 2. If filtered difficulty returned fewer than count questions, relax difficulty
  if (questions.length < count && normalizedDiff) {
    const fallbackWithoutDiff = await prisma.question.findMany({
      where: baseWhere,
      take: count * 4,
      select: selectFields,
    });
    const existingIds = new Set(questions.map((q) => q.id));
    for (const q of fallbackWithoutDiff) {
      if (!existingIds.has(q.id)) {
        questions.push(q);
        existingIds.add(q.id);
      }
    }
  }

  // 3. If topic was specified and we still don't have enough questions, broaden to chapter/subject
  if (questions.length < count && topic && topic !== 'ALL') {
    const chapterWhere: Record<string, unknown> = { type: 'MCQ' };
    if (subject) chapterWhere.subject = subject;
    if (chapter && chapter !== 'ALL') chapterWhere.chapter = chapter;

    const chapterFallback = await prisma.question.findMany({
      where: chapterWhere,
      take: count * 4,
      select: selectFields,
    });

    const existingIds = new Set(questions.map((q) => q.id));
    for (const q of chapterFallback) {
      if (!existingIds.has(q.id)) {
        questions.push(q);
        existingIds.add(q.id);
      }
    }
  }

  // 4. If still 0 (e.g. rare chapter mismatch), fallback to subject
  if (questions.length === 0 && subject) {
    questions = await prisma.question.findMany({
      where: { type: 'MCQ', subject },
      take: count * 4,
      select: selectFields,
    });
  }

  // Shuffle and slice to desired count
  const shuffled = questions.filter(q => q.text.trim() && q.options.length === 4 &&
    q.options.every(option => option.text.trim())).sort(() => 0.5 - Math.random()).slice(0, count);

  return shuffled.map((q) => ({
    id: q.id,
    text: q.text,
    subject: q.subject,
    chapter: q.chapter,
    topic: q.topic,
    year: q.year,
    paperTitle: q.paperTitle,
    difficulty: q.difficulty,
    options: q.options.map((opt) => ({
      id: opt.id,
      label: opt.label,
      text: opt.text,
      position: opt.position,
    })),
  }));
}
