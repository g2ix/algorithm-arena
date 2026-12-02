import { handle } from '@/lib/auth';
import * as game from '@/lib/game';
import { topicsFor } from '@/lib/topics';
import { answerFields } from '@/lib/types';

export const dynamic = 'force-dynamic';

/**
 * Every active question in the bank, with its answer, for solo practice.
 * No sign-in needed. R4 (Code Sprint) is left out: those are CodeChum problems
 * with only a title here, so there is nothing to practice on this site.
 */
export async function GET() {
  return handle(async () => {
    const items = await game.listItems();
    return items
      .filter((i) => i.active && i.round_id !== 'R4')
      .map((i) => ({
        id: i.id,
        round: i.round_id,
        label: i.label,
        prompt: i.prompt,
        figure: i.figure_url,
        answerFigure: i.answer_figure_url,
        fields: answerFields(i.answer_key),
        key: i.answer_key,
        answerText: i.answer_text,
        explanation: i.explanation,
        timeLimit: i.time_limit_s,
        topics: topicsFor(i.prompt),
      }));
  });
}
