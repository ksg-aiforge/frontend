import { IconCheck, IconQuestionMark, IconX } from '@tabler/icons-react';
import { SCORE_CONDITION_LABEL, ru } from '@/i18n/ru';
import type { ScoreCondition, Tender } from '@/model/tender';
import { Tooltip } from '@/ui/tooltip';
import { CELL_TOOLTIP_PROPS } from '@/ui/truncated-text';
import cellClasses from '@/ui/table/cell.module.css';
import classes from './list.module.css';

/** The same marks as the «Анализ» block of the card (tabler, 16 / 1.8 there, 14 / 1.8 in a tooltip line). */
const MARK = { yes: IconCheck, no: IconX, unknown: IconQuestionMark } as const;

/** Dealmate tag tone by score: 4-5 green, 3 amber, 0-2 neutral (Dealmate `.priority` tags). */
export const toneOf = (score: number): 'low' | 'medium' | undefined =>
  score >= 4 ? 'low' : score === 3 ? 'medium' : undefined;

export const scoreText = (score: Tender['score']): string => (score === null ? ru.list.scoreNone : String(score));

type Props = { score: Tender['score']; conditions: ScoreCondition[]; explanation: string };

/** «Оценка»: one digit 0-5 in a Dealmate tag; a muted «—» when the tender has no score. */
export function ScoreTag({ score, conditions, explanation }: Props) {
  if (score === null) {
    return (
      <span className={classes.muted} data-testid="score-none">
        {ru.list.scoreNone}
      </span>
    );
  }
  const hasTip = conditions.length > 0 || !!explanation;
  const tag = (
    <span className={cellClasses.priority} data-priority={toneOf(score)} data-testid="score-tag" tabIndex={hasTip ? 0 : undefined}>
      {score}
    </span>
  );
  if (!hasTip) return tag;
  const label = (
    <div>
      <div className={classes.scoreMarks}>
        {conditions.map((c) => {
          const Mark = MARK[c.verdict];
          return (
            <div key={c.code}>
              <span className={classes.scoreMark} data-testid="score-mark" data-verdict={c.verdict} role="img" aria-label={ru.list.scoreMarks[c.verdict]}>
                <Mark size={14} stroke={1.8} aria-hidden />
              </span>
              {SCORE_CONDITION_LABEL[c.code]}
            </div>
          );
        })}
      </div>
      {explanation && <div className={classes.scoreExplanation}>{explanation}</div>}
    </div>
  );
  return (
    <Tooltip {...CELL_TOOLTIP_PROPS} label={label} position="right" events={{ hover: true, focus: true, touch: true }}>
      {tag}
    </Tooltip>
  );
}
