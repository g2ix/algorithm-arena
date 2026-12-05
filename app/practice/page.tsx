'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { api, fmtTime } from '@/lib/client';
import { checkAnswer } from '@/lib/checkers';
import { OTHER_TOPIC, TOPICS } from '@/lib/topics';
import { CONCEPTS, EXTRA_TOPICS, KIND_META, checkBlank, checkShort, type ConceptKind } from '@/lib/concepts';
import type { AnswerKey } from '@/lib/types';
import { Badge, Button, Card, cx, ErrorNote, Input, Logo, ROUND_META, Spinner } from '@/components/ui';

type Kind = 'problem' | ConceptKind;

type PracticeItem = {
  id: string; round: string; label: string; prompt: string;
  figure: string | null; answerFigure: string | null;
  fields: string[]; key: AnswerKey; answerText: string | null; explanation: string | null;
  timeLimit: number; topics: string[];
  kind?: Kind; choices?: string[]; answer?: number; blanks?: string[][]; keywords?: string[][];
};

type Outcome = 'correct' | 'wrong' | 'shown' | 'timeout';

const ALL_TOPICS = [...TOPICS, ...EXTRA_TOPICS, OTHER_TOPIC];

const KINDS: { id: Kind; name: string; icon: string }[] = [
  { id: 'problem', name: 'Tracing problems', icon: '🧠' },
  ...(Object.keys(KIND_META) as ConceptKind[]).map((k) => ({ id: k, name: KIND_META[k].name, icon: KIND_META[k].icon })),
];

const kindOf = (i: PracticeItem): Kind => i.kind ?? 'problem';

const CONCEPT_ITEMS: PracticeItem[] = CONCEPTS.map((c) => ({
  id: c.id, round: c.kind, label: KIND_META[c.kind].name, prompt: c.prompt,
  figure: c.figure ?? null, answerFigure: null,
  fields: c.kind === 'blank' ? (c.blanks ?? []).map((_, i) => (c.blanks!.length > 1 ? `Blank ${i + 1}` : 'Blank')) : c.kind === 'short' ? ['Your answer'] : [],
  key: { type: 'manual' }, answerText: c.answerText, explanation: c.explanation ?? null,
  timeLimit: KIND_META[c.kind].time, topics: c.topics,
  kind: c.kind, choices: c.choices, answer: c.answer, blanks: c.blanks, keywords: c.keywords,
}));

export default function PracticePage() {
  const [items, setItems] = useState<PracticeItem[] | null>(null);
  const [err, setErr] = useState('');
  const [queue, setQueue] = useState<PracticeItem[] | null>(null);

  useEffect(() => {
    api<PracticeItem[]>('/api/practice')
      .then((bank) => setItems([...bank, ...CONCEPT_ITEMS]))
      .catch((e) => { setErr(`${(e as Error).message} (the knowledge questions below still work)`); setItems(CONCEPT_ITEMS); });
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
  const kinds = KINDS.map((k) => ({ ...k, count: items.filter((i) => kindOf(i) === k.id).length })).filter((k) => k.count > 0);
  const [kindsOn, setKindsOn] = useState<Set<string>>(() => new Set(kinds.map((k) => k.id)));
  const ofKind = items.filter((i) => kindsOn.has(kindOf(i)));
  const allTopics = ALL_TOPICS.filter((t) => items.some((i) => i.topics.includes(t.id)));
  const topics = allTopics.map((t) => ({ ...t, count: ofKind.filter((i) => i.topics.includes(t.id)).length }));
  const [picked, setPicked] = useState<Set<string>>(() => new Set(allTopics.map((t) => t.id)));
  const [shuffle, setShuffle] = useState(true);
  const chosen = ofKind.filter((i) => i.topics.some((t) => picked.has(t)));
  const toggleIn = (set: Set<string>, save: (s: Set<string>) => void) => (id: string) => {
    const next = new Set(set);
    if (next.has(id)) next.delete(id); else next.add(id);
    save(next);
  };
  const toggle = toggleIn(picked, setPicked);
  const toggleKind = toggleIn(kindsOn, setKindsOn);

  return (
    <>
      <div className="rise">
        <p className="mb-2 inline-block rounded-full border border-brand/40 bg-brand/10 px-3 py-1 text-xs font-semibold text-violet-200">
          🧪 Solo practice · no sign-in · nothing is recorded
        </p>
        <h1 className="text-3xl font-black">Practice on your own</h1>
        <p className="mt-2 text-muted">
          Pick question types and topics. Tracing problems use the game&apos;s timers; multiple choice gets 30s, fill in the blank 45s and short answer 90s. Check your answer, or show the answer whenever you&apos;re stuck.
        </p>
      </div>

      <Card className="flex flex-col gap-4">
        <span className="text-sm font-bold uppercase tracking-wider text-muted">Question types</span>
        <div className="grid grid-cols-2 gap-2">
          {kinds.map((k) => {
            const on = kindsOn.has(k.id);
            return (
              <button key={k.id} onClick={() => toggleKind(k.id)} aria-pressed={on}
                className={cx('flex items-center gap-2 rounded-xl border px-3 py-2.5 text-left text-sm transition',
                  on ? 'border-brand bg-brand/15' : 'border-line opacity-60 hover:opacity-100')}>
                <span className="text-lg">{k.icon}</span>
                <span className="flex-1 font-semibold">{k.name}</span>
                <span className="text-xs text-muted">{k.count}</span>
              </button>
            );
          })}
        </div>
        <div className="flex items-center justify-between">
          <span className="text-sm font-bold uppercase tracking-wider text-muted">Topics</span>
          <span className="flex gap-1 text-xs">
            <button className="rounded px-2 py-1 text-muted hover:bg-white/10 hover:text-white" onClick={() => setPicked(new Set(allTopics.map((t) => t.id)))}>All</button>
            <button className="rounded px-2 py-1 text-muted hover:bg-white/10 hover:text-white" onClick={() => setPicked(new Set())}>None</button>
          </span>
        </div>
        <div className="grid gap-2 sm:grid-cols-2">
          {topics.map((t) => {
            const on = picked.has(t.id);
            return (
              <button key={t.id} onClick={() => toggle(t.id)} aria-pressed={on}
                className={cx('flex items-center gap-3 rounded-xl border px-3 py-2.5 text-left transition',
                  on ? 'border-brand bg-brand/15' : 'border-line opacity-60 hover:opacity-100', !t.count && 'opacity-30')}>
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

function Drill({ queue: initial, onDone }: { queue: PracticeItem[]; onDone: () => void }) {
  const [queue, setQueue] = useState(initial);
  const [idx, setIdx] = useState(0);
  const [results, setResults] = useState<Record<string, Outcome>>({});
  const finished = idx >= queue.length;
  const setRetry = (q: PracticeItem[]) => { setQueue(q); setIdx(0); setResults({}); };

  if (finished) {
    const vals = Object.values(results);
    const right = vals.filter((v) => v === 'correct').length;
    const missed = queue.filter((q) => results[q.id] !== 'correct');
    return (
      <Card className="pop flex flex-col items-center gap-3 text-center">
        <div className="text-5xl">🎯</div>
        <h2 className="text-2xl font-black">Practice done!</h2>
        <p className="text-muted">You got <b className="text-white">{right}</b> of {queue.length} right on your own.</p>
        {missed.length > 0 && (
          <div className="w-full text-left">
            <div className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted">Review these ({missed.length})</div>
            <ul className="flex max-h-96 flex-col gap-2 overflow-y-auto">
              {missed.map((m) => (
                <li key={m.id} className="rounded-xl bg-white/5 p-3 text-sm">
                  <p className="font-semibold">{m.prompt}</p>
                  <p className="mt-1 text-brand-2">{m.answerText}</p>
                </li>
              ))}
            </ul>
          </div>
        )}
        <div className="flex gap-2">
          {missed.length > 0 && <Button variant="outline" onClick={() => { setRetry(shuffled(missed)); }}>Retry missed</Button>}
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
  const kind = kindOf(item);
  const manual = kind === 'problem' && item.key.type === 'manual';
  const [vals, setVals] = useState<string[]>(() => item.fields.map(() => ''));
  const [verdict, setVerdict] = useState<boolean | null>(null);
  const [shown, setShown] = useState(false);
  const [choice, setChoice] = useState<number | null>(null);
  const [selfMarked, setSelfMarked] = useState(false);
  // Shuffle the options once per question so the right answer is not always in the same spot.
  // "All of the above" / "None of the choices" stay last.
  const order = useMemo(() => {
    const idx = (item.choices ?? []).map((_, i) => i);
    const pinned = (i: number) => /^(all|none) of/i.test(item.choices![i]);
    return [...shuffled(idx.filter((i) => !pinned(i))), ...idx.filter(pinned)];
  }, [item]);
  const stopped = shown || verdict === true || choice !== null;
  const left = useTimer(item.timeLimit, !stopped);
  const timeUp = left === 0;
  const meta = kind === 'problem'
    ? ROUND_META[item.round] ?? ROUND_META.Other
    : { title: KIND_META[kind].name, icon: KIND_META[kind].icon, color: '#a78bfa' };
  const ok = useMemo(() => vals.every((v) => v.trim()), [vals]);
  const check = (): boolean => {
    if (kind === 'blank') return (item.blanks ?? []).every((acc, i) => checkBlank(vals[i] ?? '', acc));
    if (kind === 'short') return checkShort(vals[0] ?? '', item.keywords ?? []);
    return checkAnswer(item.key, vals);
  };
  const pick = (i: number) => {
    if (choice !== null || shown) return;
    setChoice(i);
    const good = i === item.answer;
    setVerdict(good);
    onOutcome(good ? 'correct' : 'wrong');
  };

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
        <Badge color={meta.color}>{meta.icon} {kind === 'problem' ? `${item.round} · ${meta.title} · ${item.label}` : meta.title}</Badge>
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

      {kind === 'mcq' ? (
        <div className="flex flex-col gap-2">
          {order.map((i, n) => {
            const isRight = i === item.answer;
            const reveal = choice !== null || shown;
            return (
              <button key={i} onClick={() => pick(i)} disabled={reveal}
                className={cx('flex items-start gap-3 rounded-xl border px-4 py-3 text-left transition',
                  !reveal && 'border-line hover:border-brand hover:bg-brand/10',
                  reveal && isRight && 'border-win/60 bg-win/15',
                  reveal && !isRight && choice === i && 'border-lose/60 bg-lose/15',
                  reveal && !isRight && choice !== i && 'border-line opacity-50')}>
                <span className="font-mono font-bold text-muted">{String.fromCharCode(65 + n)}</span>
                <span className="flex-1">{item.choices![i]}</span>
                {reveal && isRight && <span>✅</span>}
                {reveal && !isRight && choice === i && <span>❌</span>}
              </button>
            );
          })}
          {choice !== null && (
            <div className={cx('pop rounded-xl p-3 text-center font-bold', verdict ? 'border border-win/40 bg-win/15 text-win' : 'border border-lose/40 bg-lose/15 text-rose-200')}>
              {verdict ? (timeUp ? '✅ Correct (after the timer ran out)' : '✅ Correct!') : '❌ Not this one. Read why below.'}
            </div>
          )}
        </div>
      ) : manual ? (
        <p className="rounded-xl bg-white/5 p-4 text-sm text-muted">
          {item.round === 'R5' ? 'Name the bug and the fix in your head (or on paper), then show the answer to compare.' : 'Work it out, then show the answer to compare.'}
        </p>
      ) : (
        <form className="flex flex-col gap-3" onSubmit={(e) => {
          e.preventDefault();
          if (!ok) return;
          const good = check();
          setVerdict(good);
          if (!shown) onOutcome(good ? 'correct' : 'wrong');
        }}>
          {item.fields.map((f, i) => (
            <label key={i} className="flex flex-col gap-1">
              <span className="text-sm font-semibold text-muted">{f}</span>
              {kind === 'short' ? (
                <textarea value={vals[i]} disabled={stopped} rows={4}
                  onChange={(e) => { setVerdict(null); setVals(vals.map((v, j) => (j === i ? e.target.value : v))); }}
                  className="w-full rounded-xl border border-line bg-ink/70 px-4 py-3 text-white outline-none placeholder:text-muted/70 focus:border-brand focus:ring-2 focus:ring-brand/30"
                  placeholder="Explain in a sentence or two" />
              ) : (
                <Input value={vals[i]} disabled={stopped}
                  onChange={(e) => { setVerdict(null); setVals(vals.map((v, j) => (j === i ? e.target.value : v))); }}
                  autoComplete="off" autoCapitalize={kind === 'problem' ? 'characters' : 'off'} spellCheck={false}
                  className={cx('text-lg', kind === 'problem' && 'font-mono')} placeholder="Type here" />
              )}
            </label>
          ))}
          <p className="text-xs text-muted">
            {kind === 'problem' ? 'Separate items with spaces or commas.'
              : kind === 'blank' ? 'One word or short term per blank. Capitals and spaces do not matter.'
              : 'Checked for the key ideas, not exact wording. Compare with the answer afterwards.'}
          </p>
          {verdict !== null && (
            <div className={cx('pop rounded-xl p-3 text-center font-bold', verdict ? 'border border-win/40 bg-win/15 text-win' : 'border border-lose/40 bg-lose/15 text-rose-200')}>
              {verdict ? (timeUp ? '✅ Correct (after the timer ran out)' : '✅ Correct!')
                : kind === 'short' ? '❌ Missing a key idea. Add to it, or show the answer.' : '❌ Not quite. Try again or show the answer.'}
            </div>
          )}
          {!stopped && <Button type="submit" size="lg" variant="success" disabled={!ok}>Check answer</Button>}
        </form>
      )}

      {shown || verdict === true || choice !== null ? (
        <div className="rounded-xl bg-white/5 p-4">
          <div className="text-xs font-semibold uppercase tracking-wider text-muted">Answer</div>
          <div className={cx('mt-1 font-bold text-brand-2', kind === 'problem' ? 'font-mono text-lg' : 'text-base')}>{item.answerText}</div>
          {item.explanation && <p className="mt-2 text-sm text-muted">{item.explanation}</p>}
          {kind === 'short' && verdict !== true && vals[0]?.trim() && (
            selfMarked ? <p className="mt-3 text-sm text-win">✅ Counted as correct.</p> : (
              <Button className="mt-3" variant="outline" onClick={() => { setSelfMarked(true); onOutcome('correct'); }}>
                My answer says the same thing: count it
              </Button>
            )
          )}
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
