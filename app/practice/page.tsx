'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { api, fmtTime } from '@/lib/client';
import { checkAnswer } from '@/lib/checkers';
import { OTHER_TOPIC, TOPICS } from '@/lib/topics';
import type { AnswerKey } from '@/lib/types';
import { Badge, Button, Card, cx, ErrorNote, Input, Logo, ROUND_META, Spinner } from '@/components/ui';

type PracticeItem = {
  id: string; round: string; label: string; prompt: string;
  figure: string | null; answerFigure: string | null;
  fields: string[]; key: AnswerKey; answerText: string | null; explanation: string | null;
  timeLimit: number; topics: string[];
};

type Outcome = 'correct' | 'wrong' | 'shown' | 'timeout';

const ALL_TOPICS = [...TOPICS, OTHER_TOPIC];

export default function PracticePage() {
  const [items, setItems] = useState<PracticeItem[] | null>(null);
  const [err, setErr] = useState('');
  const [queue, setQueue] = useState<PracticeItem[] | null>(null);

  useEffect(() => {
    api<PracticeItem[]>('/api/practice').then(setItems).catch((e) => setErr((e as Error).message));
  }, []);

  return (
    <main className="grid-bg min-h-dvh pb-10">
      <div className="mx-auto flex max-w-2xl flex-col gap-5 px-4 py-6">
        <header className="flex items-center justify-between">
          <Logo small />
          {queue ? (
            <button onClick={() => setQueue(null)} className="text-sm text-muted hover:text-white">← Topics</button>
          ) : (
            <Link href="/" className="text-sm text-muted hover:text-white">← Home</Link>
          )}
        </header>
        <ErrorNote>{err}</ErrorNote>
        {!items && !err && <div className="grid place-items-center py-20"><Spinner /></div>}
        {items && !queue && <Setup items={items} onStart={setQueue} />}
        {queue && <Drill queue={queue} onDone={() => setQueue(null)} />}
      </div>
    </main>
  );
}

function shuffled<T>(list: T[]): T[] {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function Setup({ items, onStart }: { items: PracticeItem[]; onStart: (q: PracticeItem[]) => void }) {
  const topics = ALL_TOPICS.map((t) => ({ ...t, count: items.filter((i) => i.topics.includes(t.id)).length })).filter((t) => t.count > 0);
  const [picked, setPicked] = useState<Set<string>>(() => new Set(topics.map((t) => t.id)));
  const [shuffle, setShuffle] = useState(true);
  const chosen = items.filter((i) => i.topics.some((t) => picked.has(t)));
  const toggle = (id: string) => {
    const next = new Set(picked);
    if (next.has(id)) next.delete(id); else next.add(id);
    setPicked(next);
  };

  return (
    <>
      <div className="rise">
        <p className="mb-2 inline-block rounded-full border border-brand/40 bg-brand/10 px-3 py-1 text-xs font-semibold text-violet-200">
          🧪 Solo practice · no sign-in · nothing is recorded
        </p>
        <h1 className="text-3xl font-black">Practice on your own</h1>
        <p className="mt-2 text-muted">
          Pick the topics you want. Each question has the same timer as in the game. Check your answer, or show the answer whenever you&apos;re stuck.
        </p>
      </div>

      <Card className="flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <span className="text-sm font-bold uppercase tracking-wider text-muted">Topics</span>
          <span className="flex gap-1 text-xs">
            <button className="rounded px-2 py-1 text-muted hover:bg-white/10 hover:text-white" onClick={() => setPicked(new Set(topics.map((t) => t.id)))}>All</button>
            <button className="rounded px-2 py-1 text-muted hover:bg-white/10 hover:text-white" onClick={() => setPicked(new Set())}>None</button>
          </span>
        </div>
        <div className="grid gap-2 sm:grid-cols-2">
          {topics.map((t) => {
            const on = picked.has(t.id);
            return (
              <button key={t.id} onClick={() => toggle(t.id)} aria-pressed={on}
                className={cx('flex items-center gap-3 rounded-xl border px-3 py-2.5 text-left transition',
                  on ? 'border-brand bg-brand/15' : 'border-line opacity-60 hover:opacity-100')}>
                <span className="text-xl">{t.icon}</span>
                <span className="flex-1 font-semibold">{t.name}</span>
                <span className="text-xs text-muted">{t.count}</span>
              </button>
            );
          })}
        </div>
        <label className="flex cursor-pointer items-center gap-2 text-sm text-muted">
          <input type="checkbox" className="accent-violet-500" checked={shuffle} onChange={(e) => setShuffle(e.target.checked)} />
          Shuffle the questions
        </label>
        <Button size="lg" disabled={!chosen.length} onClick={() => onStart(shuffle ? shuffled(chosen) : chosen)}>
          Start practice · {chosen.length} question{chosen.length === 1 ? '' : 's'}
        </Button>
      </Card>
    </>
  );
}

function Drill({ queue, onDone }: { queue: PracticeItem[]; onDone: () => void }) {
  const [idx, setIdx] = useState(0);
  const [results, setResults] = useState<Record<string, Outcome>>({});
  const finished = idx >= queue.length;

  if (finished) {
    const vals = Object.values(results);
    const right = vals.filter((v) => v === 'correct').length;
    return (
      <Card className="pop flex flex-col items-center gap-3 text-center">
        <div className="text-5xl">🎯</div>
        <h2 className="text-2xl font-black">Practice done!</h2>
        <p className="text-muted">You got <b className="text-white">{right}</b> of {queue.length} right on your own.</p>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => { setIdx(0); setResults({}); }}>Again</Button>
          <Button onClick={onDone}>Pick other topics</Button>
        </div>
      </Card>
    );
  }

  const item = queue[idx];
  const right = Object.values(results).filter((v) => v === 'correct').length;
  return (
    <>
      <div className="flex items-center justify-between text-sm text-muted">
        <span>Question {idx + 1} of {queue.length}</span>
        <span>✅ {right} correct</span>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
        <div className="h-full bg-brand transition-all" style={{ width: `${(idx / queue.length) * 100}%` }} />
      </div>
      <Question key={item.id + idx} item={item}
        outcome={results[item.id]}
        onOutcome={(o) => setResults((r) => (r[item.id] === 'correct' ? r : { ...r, [item.id]: o }))}
        onNext={() => setIdx(idx + 1)}
        onPrev={idx > 0 ? () => setIdx(idx - 1) : undefined}
        last={idx === queue.length - 1} />
    </>
  );
}

function useTimer(seconds: number, running: boolean) {
  const [left, setLeft] = useState(seconds);
  useEffect(() => {
    if (!running) return;
    const end = Date.now() + left * 1000;
    const t = setInterval(() => setLeft(Math.max(0, Math.ceil((end - Date.now()) / 1000))), 250);
    return () => clearInterval(t);
  }, [running]); // eslint-disable-line react-hooks/exhaustive-deps
  return left;
}

function Question({ item, outcome, onOutcome, onNext, onPrev, last }: {
  item: PracticeItem; outcome: Outcome | undefined; onOutcome: (o: Outcome) => void;
  onNext: () => void; onPrev?: () => void; last: boolean;
}) {
  const manual = item.key.type === 'manual';
  const [vals, setVals] = useState<string[]>(() => item.fields.map(() => ''));
  const [verdict, setVerdict] = useState<boolean | null>(null);
  const [shown, setShown] = useState(false);
  const stopped = shown || verdict === true;
  const left = useTimer(item.timeLimit, !stopped);
  const timeUp = left === 0;
  const meta = ROUND_META[item.round] ?? ROUND_META.Other;
  const ok = useMemo(() => vals.every((v) => v.trim()), [vals]);

  useEffect(() => {
    if (timeUp && !stopped && !outcome) onOutcome('timeout');
  }, [timeUp]); // eslint-disable-line react-hooks/exhaustive-deps

  const reveal = () => {
    setShown(true);
    if (verdict !== true) onOutcome('shown');
  };

  return (
    <Card className="pop flex flex-col gap-4">
      <div className="flex items-center justify-between gap-2">
        <Badge color={meta.color}>{meta.icon} {item.round} · {meta.title} · {item.label}</Badge>
        {stopped ? (
          <Badge>⏸ {fmtTime(left)}</Badge>
        ) : (
          <span className={cx('font-mono text-xl font-black tabular-nums', timeUp ? 'text-lose' : left <= 10 ? 'animate-pulse text-lose' : 'text-white')}>
            {timeUp ? "Time's up" : fmtTime(left)}
          </span>
        )}
      </div>

      <p className="text-lg font-semibold leading-snug">{item.prompt}</p>
      {item.figure && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={item.figure} alt="Figure" className="w-full rounded-xl bg-white p-2" />
      )}

      {manual ? (
        <p className="rounded-xl bg-white/5 p-4 text-sm text-muted">
          {item.round === 'R5' ? 'Name the bug and the fix in your head (or on paper), then show the answer to compare.' : 'Work it out, then show the answer to compare.'}
        </p>
      ) : (
        <form className="flex flex-col gap-3" onSubmit={(e) => {
          e.preventDefault();
          if (!ok) return;
          const good = checkAnswer(item.key, vals);
          setVerdict(good);
          if (!shown) onOutcome(good ? 'correct' : 'wrong');
        }}>
          {item.fields.map((f, i) => (
            <label key={i} className="flex flex-col gap-1">
              <span className="text-sm font-semibold text-muted">{f}</span>
              <Input value={vals[i]} disabled={stopped}
                onChange={(e) => { setVerdict(null); setVals(vals.map((v, j) => (j === i ? e.target.value : v))); }}
                autoComplete="off" autoCapitalize="characters" spellCheck={false} className="font-mono text-lg" placeholder="Type here" />
            </label>
          ))}
          <p className="text-xs text-muted">Separate items with spaces or commas.</p>
          {verdict !== null && (
            <div className={cx('pop rounded-xl p-3 text-center font-bold', verdict ? 'border border-win/40 bg-win/15 text-win' : 'border border-lose/40 bg-lose/15 text-rose-200')}>
              {verdict ? (timeUp ? '✅ Correct (after the timer ran out)' : '✅ Correct!') : '❌ Not quite. Try again or show the answer.'}
            </div>
          )}
          {!stopped && <Button type="submit" size="lg" variant="success" disabled={!ok}>Check answer</Button>}
        </form>
      )}

      {shown || verdict === true ? (
        <div className="rounded-xl bg-white/5 p-4">
          <div className="text-xs font-semibold uppercase tracking-wider text-muted">Answer</div>
          <div className="mt-1 font-mono text-lg font-bold text-brand-2">{item.answerText}</div>
          {item.explanation && <p className="mt-2 text-sm text-muted">{item.explanation}</p>}
          {item.answerFigure && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={item.answerFigure} alt="Answer figure" className="mt-3 w-full rounded-xl bg-white p-2" />
          )}
        </div>
      ) : (
        <Button variant="outline" onClick={reveal}>👀 Show answer</Button>
      )}

      <div className="flex gap-2">
        {onPrev && <Button variant="ghost" onClick={onPrev}>← Back</Button>}
        <Button className="flex-1" variant={stopped || timeUp ? 'primary' : 'ghost'} onClick={onNext}>
          {last ? 'Finish' : stopped || timeUp ? 'Next question →' : 'Skip →'}
        </Button>
      </div>
    </Card>
  );
}
