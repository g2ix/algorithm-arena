import { describe, expect, it } from 'vitest';
import { CONCEPTS, EXTRA_TOPICS, checkBlank, checkShort } from '@/lib/concepts';
import { TOPICS } from '@/lib/topics';

const topicIds = new Set([...TOPICS, ...EXTRA_TOPICS].map((t) => t.id));

describe('knowledge questions', () => {
  it('have unique ids and real topics', () => {
    expect(new Set(CONCEPTS.map((c) => c.id)).size).toBe(CONCEPTS.length);
    for (const c of CONCEPTS) {
      expect(c.topics.length, c.id).toBeGreaterThan(0);
      for (const t of c.topics) expect(topicIds.has(t), `${c.id}: ${t}`).toBe(true);
    }
  });

  it('multiple choice has a valid answer index and distinct options', () => {
    for (const c of CONCEPTS.filter((x) => x.kind === 'mcq')) {
      expect(c.choices!.length, c.id).toBeGreaterThanOrEqual(3);
      expect(new Set(c.choices).size, c.id).toBe(c.choices!.length);
      expect(c.answer! >= 0 && c.answer! < c.choices!.length, c.id).toBe(true);
    }
  });

  it('fill-in-the-blank has one key per ___ and accepts its own answers', () => {
    for (const c of CONCEPTS.filter((x) => x.kind === 'blank')) {
      // A prompt with no ___ is a question with one answer box.
      expect(Math.max(1, c.prompt.split('___').length - 1), c.id).toBe(c.blanks!.length);
      for (const acc of c.blanks!) for (const a of acc) expect(checkBlank(a, acc), `${c.id}: ${a}`).toBe(true);
    }
  });

  it('short answers accept their own model answer', () => {
    for (const c of CONCEPTS.filter((x) => x.kind === 'short')) {
      expect(checkShort(c.answerText, c.keywords!), c.id).toBe(true);
      expect(checkShort('I do not know', c.keywords!), c.id).toBe(false);
    }
  });

  it('blank checking is loose on words but strict on symbols', () => {
    expect(checkBlank('  LEFT ', ['left'])).toBe(true);
    expect(checkBlank('O(V + E)', ['V+E'])).toBe(true);
    expect(checkBlank('O(V²)', ['V+E'])).toBe(false);
    expect(checkBlank('v + e', ['V+E'])).toBe(true);
    expect(checkBlank('1', ['-1', '−1'])).toBe(false);
    expect(checkBlank('-1', ['-1'])).toBe(true);
    expect(checkBlank('&&', ['||', 'or'])).toBe(false);
    expect(checkBlank('||', ['||', 'or'])).toBe(true);
    expect(checkBlank('8, 3, 1, 6', ['8 3 1 6'])).toBe(true);
    expect(checkBlank('8 3 6 1', ['8 3 1 6'])).toBe(false);
    expect(checkBlank('31', ['3'])).toBe(false);
  });
});
