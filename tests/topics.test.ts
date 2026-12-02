import { describe, expect, it } from 'vitest';
import { ITEMS, RETIRED } from '@/lib/seed';
import { topicsFor } from '@/lib/topics';

describe('practice topics', () => {
  it('tags every practice question with a real topic', () => {
    for (const i of ITEMS.filter((x) => x.round_id !== 'R4' && !RETIRED.some(([r, l]) => r === x.round_id && l === x.label))) {
      expect(topicsFor(i.prompt), `${i.round_id} ${i.label}: ${i.prompt}`).not.toContain('other');
    }
  });
});
