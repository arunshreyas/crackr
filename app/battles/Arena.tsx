'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import type { QuestionSubject } from '@prisma/client';
import type { BattleState } from '@/lib/server/battles/lifecycle';
import type { Command } from '@/lib/server/battles/types';
import { battleAction } from '@/app/actions/battles';
import { MathRenderer } from '@/components/ui/MathRenderer';
import { SaveNoteModal } from '@/components/notes/SaveNoteModal';
import { Swords, Timer, ArrowLeft } from 'lucide-react';

const panel =
  'rounded-2xl border border-white/10 bg-[#10151f] p-5 sm:p-7 space-y-5';
const primary =
  'rounded-xl bg-[#2373F4] hover:bg-[#578EF5] px-5 py-3 font-semibold disabled:opacity-50';
const secondary =
  'rounded-xl border border-white/15 hover:bg-white/10 px-4 py-3 disabled:opacity-50';
const label = 'text-xs uppercase tracking-widest text-[#65D0F4] font-semibold';
const subjectName = (s: QuestionSubject | null) =>
  s ? s[0] + s.slice(1).toLowerCase() : 'Mixed PCM';
function clock(s: number) {
  return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
}

export default function Arena({ username }: { username: string }) {
  const [state, setState] = useState<BattleState>();
  const [error, setError] = useState('');
  const [offline, setOffline] = useState(false);
  const [busy, setBusy] = useState(false);
  const [subject, setSubject] = useState<QuestionSubject | null>(null);
  const [friend, setFriend] = useState('');
  const [now, setNow] = useState(0);
  const offset = useRef(0);
  const running = useRef<Promise<void> | null>(null);
  const viewing = useRef('');
  const run = useCallback(async (command?: Command) => {
    // A click during reconciliation waits for the outstanding read.
    const pending = running.current;
    if (pending && !command) return;
    let finish!: () => void;
    const request = new Promise<void>((resolve) => {
      finish = resolve;
    });
    running.current = request;
    if (pending) await pending;
    const cmd =
      command ??
      (viewing.current
        ? { kind: 'review', id: viewing.current }
        : { kind: 'sync' });
    if (command) {
      setBusy(true);
      setError('');
    }
    const start = performance.now();
    try {
      const res = await battleAction(cmd);
      if (!res.success) {
        setError(res.error);
        if (cmd.kind === 'review') viewing.current = '';
        return;
      }
      const data = res.data;
      offset.current = data.now - (start + performance.now()) / 2;
      setNow(performance.now() + offset.current);
      viewing.current =
        data.match && !['CANCELLED', 'EXPIRED'].includes(data.match.phase)
          ? data.match.id
          : '';
      setOffline(false);
      setState(data);
    } catch {
      setOffline(true);
    } finally {
      if (running.current === request) running.current = null;
      finish();
      setBusy(false);
    }
  }, []);
  useEffect(() => {
    const refresh = () => {
      if (!document.hidden) void run();
    };
    const immediate = setTimeout(refresh, 0);
    const poll = setInterval(refresh, 2500);
    const tick = setInterval(
      () => setNow(performance.now() + offset.current),
      250,
    );
    window.addEventListener('online', refresh);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      clearTimeout(immediate);
      clearInterval(poll);
      clearInterval(tick);
      window.removeEventListener('online', refresh);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [run]);
  const m = state?.match;
  const seconds = (end: number) => Math.max(0, Math.ceil((end - now) / 1000));
  const done = m?.phase === 'COMPLETED';
  const opponent = m?.players.find((p) => !p.me);
  const me = m?.players.find((p) => p.me);
  const playing = m?.phase === 'IN_PROGRESS';
  const waiting = m?.phase === 'WAITING';
  const countdown = m?.phase === 'COUNTDOWN';
  const transition = countdown ? m.starts : playing ? m.ends : undefined;
  useEffect(() => {
    if (!transition) return;
    const timer = setTimeout(
      () => void run(),
      Math.max(0, transition - performance.now() - offset.current + 80),
    );
    return () => clearTimeout(timer);
  }, [transition, run]);
  return (
    <main className="min-h-screen bg-[#080A0E] text-zinc-100 text-sm px-4 py-6 sm:py-10 [&_button]:cursor-pointer [&_button]:transition-colors [&_button:focus-visible]:outline-2 [&_button:focus-visible]:outline-[#65D0F4]">
      <div className="mx-auto max-w-4xl space-y-6">
        <header className="flex justify-between items-center gap-3">
          <Link
            href="/dashboard"
            className="flex gap-2 items-center text-zinc-300"
          >
            <ArrowLeft size={16} />
            Dashboard
          </Link>
          <span className="text-xs text-zinc-400" role="status">
            {offline ? 'Reconnecting…' : state ? '● Connected' : 'Connecting…'}
          </span>
        </header>
        <div className="flex gap-4 items-center">
          <Swords className="text-[#65D0F4]" size={32} />
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">
              JEE Battles
            </h1>
            <p className="text-zinc-400">
              @{username} · 10 questions · 5 minutes
            </p>
          </div>
        </div>
        {(error || offline) && (
          <div
            role="alert"
            className="rounded-xl p-4 bg-amber-300/10 text-amber-200"
          >
            {offline
              ? 'Connection interrupted. The match clock continues.'
              : error}{' '}
            <button
              className="underline"
              onClick={() => {
                setError('');
                void run();
              }}
            >
              Retry
            </button>
          </div>
        )}
        {!state ? (
          <p>Checking for an active match…</p>
        ) : m && (waiting || countdown || playing || done) ? (
          <>
            <section className={panel}>
              <div className="flex justify-between items-center gap-2">
                <h2 className={label}>
                  {subjectName(m.subject)} ·{' '}
                  {done ? 'Results' : playing ? 'Live match' : 'Match lobby'}
                </h2>
                {playing && m.ends && (
                  <span className="flex gap-2 items-center font-mono text-xl text-[#F2F7A0]">
                    <Timer size={18} />
                    {clock(seconds(m.ends))}
                  </span>
                )}
              </div>
              {done && (
                <div>
                  <h2 className="text-3xl font-bold">
                    {me?.result?.winner
                      ? 'You won'
                      : opponent?.result?.winner
                        ? 'Opponent won'
                        : 'Draw'}
                  </h2>
                  <p className="text-zinc-400">
                    {m.forfeit ? 'Forfeit · ' : ''}
                    {clock(
                      Math.max(
                        0,
                        Math.floor(
                          ((m.completed ?? 0) - (m.starts ?? 0)) / 1000,
                        ),
                      ),
                    )}{' '}
                    elapsed · +{me?.result?.xp} XP · Rating change{' '}
                    {me?.result?.rating}
                  </p>
                </div>
              )}
              <div className="grid grid-cols-2 gap-3">
                {m.players.map((p) => (
                  <div
                    key={p.name}
                    className="min-w-0 rounded-xl bg-white/5 p-4 space-y-2"
                  >
                    <p className="font-semibold break-all">
                      {p.name}
                      {p.me ? ' (you)' : ''}
                    </p>
                    {p.result ? (
                      <>
                        <div className="text-xl font-bold text-[#65D0F4]">
                          {p.result.score} pts
                        </div>
                        <p className="text-xs text-zinc-300">
                          {p.result.correct} correct ·{' '}
                          {p.answered - p.result.correct} incorrect ·{' '}
                          {10 - p.answered} blank
                        </p>
                      </>
                    ) : playing ? (
                      <>
                        <progress
                          className="w-full accent-[#578EF5]"
                          max={10}
                          value={p.answered}
                          aria-label={p.name + ' progress'}
                        />
                        <p>{p.answered} / 10 answered</p>
                      </>
                    ) : (
                      <p className="text-[#65D0F4]">
                        {p.ready ? 'Ready' : 'Waiting'}
                      </p>
                    )}
                  </div>
                ))}
              </div>
              {countdown && m.starts && (
                <p
                  role="status"
                  className="text-center text-3xl font-semibold text-[#F2F7A0]"
                >
                  Starting in {seconds(m.starts)}
                </p>
              )}
              {waiting && (
                <>
                  <p className="text-zinc-300">
                    10 points per correct answer. Equal scores draw. Submitted
                    answers are final. The lobby closes after two minutes.
                  </p>
                  <button
                    className={primary}
                    disabled={busy || me?.ready}
                    onClick={() => run({ kind: 'ready', id: m.id })}
                  >
                    {me?.ready ? 'Waiting for opponent' : 'Ready to play'}
                  </button>
                </>
              )}
              {done && (
                <div className="flex flex-wrap gap-3">
                  <button
                    className={primary}
                    disabled={!opponent || busy}
                    onClick={() =>
                      opponent &&
                      run({
                        kind: 'invite',
                        username: opponent.name,
                        subject: m.subject,
                      })
                    }
                  >
                    Rematch
                  </button>
                  <button
                    className={secondary}
                    onClick={() => run({ kind: 'sync' })}
                  >
                    Back to battles
                  </button>
                </div>
              )}
            </section>
            {playing && (
              <Play
                key={m.id}
                match={m}
                run={run}
                busy={busy || offline || !seconds(m.ends ?? 0)}
              />
            )}
            {done &&
              state.invites
                .filter((i) => !i.outgoing)
                .map((i) => (
                  <button
                    className={primary}
                    key={i.id}
                    disabled={busy}
                    onClick={() => run({ kind: 'accept', id: i.id })}
                  >
                    Accept challenge from @{i.name}
                  </button>
                ))}
            {done && <Review match={m} />}
            {!done && (
              <button
                className="text-zinc-400 underline"
                disabled={busy}
                onClick={() => {
                  if (
                    !playing ||
                    confirm('Forfeit this match? Your opponent will win.')
                  )
                    void run({ kind: 'leave', id: m.id });
                }}
              >
                {playing ? 'Forfeit match' : 'Leave lobby'}
              </button>
            )}
          </>
        ) : (
          <>
            {m && <p role="status">This lobby has closed.</p>}
            <div className="grid md:grid-cols-2 gap-5">
              <section className={panel}>
                <h2 className="font-semibold text-xl">Find an opponent</h2>
                <p className="text-zinc-400 leading-relaxed">
                  Play the same paper, in the same order. Earn 10 points per
                  correct answer. Equal scores draw.
                </p>
                {state.queue ? (
                  <>
                    <p className={label}>
                      Searching · {subjectName(state.queue.subject)} ·{' '}
                      {seconds(state.queue.until)}s
                    </p>
                    <button
                      className={secondary}
                      disabled={busy}
                      onClick={() =>
                        run({ kind: 'cancelQueue', id: state.queue!.id })
                      }
                    >
                      Cancel search
                    </button>
                  </>
                ) : (
                  <>
                    <label className="block space-y-2">
                      <span>Subject</span>
                      <select
                        className="block w-full bg-[#080A0E] p-3 rounded-xl border border-white/15"
                        value={subject ?? ''}
                        onChange={(e) =>
                          setSubject(
                            (e.target.value as QuestionSubject) || null,
                          )
                        }
                      >
                        <option value="">Mixed PCM</option>
                        {(['PHYSICS', 'CHEMISTRY', 'MATHEMATICS'] as const).map(
                          (s) => (
                            <option key={s} value={s}>
                              {subjectName(s)}
                            </option>
                          ),
                        )}
                      </select>
                    </label>
                    <button
                      disabled={busy}
                      className={primary + ' w-full'}
                      onClick={() => run({ kind: 'queue', subject })}
                    >
                      Find match
                    </button>
                    <form
                      className="space-y-3 border-t border-white/10 pt-5"
                      onSubmit={(e) => {
                        e.preventDefault();
                        void run({
                          kind: 'invite',
                          username: friend.trim().toLowerCase(),
                          subject,
                        });
                      }}
                    >
                      <label htmlFor="friend">Challenge a friend</label>
                      <input
                        id="friend"
                        placeholder="Opponent username"
                        className="w-full rounded-xl border border-white/15 p-3"
                        value={friend}
                        onChange={(e) => setFriend(e.target.value)}
                      />
                      <button
                        disabled={busy || !friend.trim()}
                        className={secondary + ' w-full'}
                      >
                        Send invitation
                      </button>
                    </form>
                  </>
                )}
              </section>
              <div className="space-y-5">
                <section className={panel}>
                  <h2 className={label}>Invitations</h2>
                  {!state.invites.length && (
                    <p className="text-zinc-400">No pending challenges.</p>
                  )}
                  {state.invites.map((i) => (
                    <div key={i.id} className="space-y-3">
                      <p className="break-all">
                        {i.outgoing ? 'To' : 'From'} @{i.name} ·{' '}
                        {subjectName(i.subject)} · {clock(seconds(i.until))}
                      </p>
                      <div className="flex gap-2">
                        {!i.outgoing && (
                          <button
                            className={primary}
                            disabled={busy}
                            onClick={() => run({ kind: 'accept', id: i.id })}
                          >
                            Accept
                          </button>
                        )}
                        <button
                          className={secondary}
                          disabled={busy}
                          onClick={() =>
                            run({
                              kind: i.outgoing ? 'withdraw' : 'decline',
                              id: i.id,
                            })
                          }
                        >
                          {i.outgoing ? 'Withdraw' : 'Decline'}
                        </button>
                      </div>
                    </div>
                  ))}
                </section>
                <section className={panel}>
                  <h2 className={label}>Recent matches</h2>
                  {!state.history.length && (
                    <p className="text-zinc-400">
                      Completed matches will appear here.
                    </p>
                  )}
                  {state.history.map((h) => (
                    <button
                      className="flex w-full gap-3 justify-between text-left hover:text-[#65D0F4]"
                      key={h.id}
                      onClick={() => run({ kind: 'review', id: h.id })}
                    >
                      <span className="break-all">
                        {h.name} · {h.date?.slice(0, 10)}
                      </span>
                      <strong>{h.result} →</strong>
                    </button>
                  ))}
                </section>
              </div>
            </div>
            <p className="text-xs text-zinc-400">
              XP and rating apply to the first full match per opponent in 24
              hours. Both players must submit all ten answers.
            </p>
          </>
        )}
      </div>
    </main>
  );
}
type Match = NonNullable<BattleState['match']>;
function Play({
  match: m,
  run,
  busy,
}: {
  match: Match;
  run: (c: Command) => Promise<void>;
  busy: boolean;
}) {
  const [index, pick] = useState<number | null>(null);
  const [selection, select] = useState('');
  const unanswered = m.questions.filter(
    (q) => !m.answers.some((a) => a.questionId === q.id),
  );
  const q =
    index === null || !unanswered.includes(m.questions[index])
      ? unanswered[0]
      : m.questions[index];
  if (!q)
    return (
      <div className={panel}>
        All answers locked. Waiting for your opponent…
      </div>
    );
  return (
    <section className={panel}>
      <nav className="flex flex-wrap gap-2" aria-label="Questions">
        {m.questions.map((item, i) => (
          <button
            key={item.id}
            disabled={!unanswered.includes(item) || busy}
            aria-current={item === q}
            className="size-8 rounded-lg bg-white/10 aria-current:bg-[#2373F4] disabled:text-zinc-500"
            onClick={() => {
              pick(i);
              select('');
            }}
          >
            {i + 1}
          </button>
        ))}
      </nav>
      <p className={label}>
        {q.chapter} · {q.year}
      </p>
      <MathRenderer content={q.text} />
      <div className="grid sm:grid-cols-2 gap-3">
        {q.options.map((o) => (
          <button
            key={o.label}
            className={
              secondary +
              ' text-left flex gap-3 items-center aria-pressed:border-[#65D0F4] aria-pressed:bg-[#2373F4]/20'
            }
            aria-pressed={selection === o.label}
            disabled={busy}
            onClick={() => select(o.label)}
          >
            <strong>{o.label}</strong>
            <MathRenderer inline content={o.text} />
          </button>
        ))}
      </div>
      <button
        className={primary}
        disabled={busy || !selection}
        onClick={() => {
          const option = q.options.find((o) => o.label === selection);
          if (option) {
            void run({
              kind: 'answer',
              id: m.id,
              questionId: q.id,
              option: option.label,
            });
            pick(null);
            select('');
          }
        }}
      >
        Lock answer
      </button>
    </section>
  );
}
function Review({ match: m }: { match: Match }) {
  const [note, setNote] = useState<Match['questions'][number]>();
  return (
    <section className={panel}>
      <h2 className="text-xl font-semibold">Question review</h2>
      {m.questions.map((q, i) => {
        const answer = m.answers.find(
          (a) => a.questionId === q.id,
        )?.selectedOption;
        const review = m.review![i];
        const query = new URLSearchParams({
          subject: q.subject,
          chapter: q.chapter,
          ...(q.topic ? { topic: q.topic } : {}),
        });
        return (
          <details
            key={q.id}
            className="space-y-4 border-t border-white/10 pt-4"
          >
            <summary className="cursor-pointer">
              {i + 1}. {q.chapter} ·{' '}
              {answer === review.key
                ? 'Correct'
                : answer
                  ? 'Incorrect'
                  : 'Unanswered'}
            </summary>
            <MathRenderer content={q.text} />
            {q.options.map((o) => (
              <div key={o.id}>
                {o.label}. <MathRenderer inline content={o.text} />
              </div>
            ))}
            <p>
              Your answer {answer ?? '—'} · Correct answer {review.key}
            </p>
            {review.explanation && (
              <MathRenderer content={review.explanation} />
            )}
            <div className="flex gap-4 text-[#65D0F4]">
              <Link href={'/practice?' + query}>Practise this topic</Link>
              <button onClick={() => setNote(q)}>Save note</button>
            </div>
          </details>
        );
      })}
      {note && (
        <SaveNoteModal
          isOpen
          questionId={note.id}
          subjectName={note.subject}
          chapterName={note.chapter}
          topicName={note.topic}
          onClose={() => setNote(undefined)}
        />
      )}
    </section>
  );
}
