import { SCORE_CONDITION_LABEL, ru } from '@/i18n/ru';
import type { ScoreCondition, Tender } from '@/model/tender';
import { Tooltip } from '@/ui/tooltip';
import cellClasses from '@/ui/table/cell.module.css';
import classes from './list.module.css';

const MARK: Record<ScoreCondition['verdict'], string> = { yes: '✓', no: '✗', unknown: '?' };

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
        {conditions.map((c) => (
          <div key={c.code}>
            <span className={classes.scoreMark} data-testid="score-mark" data-verdict={c.verdict} title={ru.list.scoreMarks[c.verdict]}>
              {MARK[c.verdict]}
            </span>{' '}
            {SCORE_CONDITION_LABEL[c.code]}
          </div>
        ))}
      </div>
      {explanation && <div className={classes.scoreExplanation}>{explanation}</div>}
    </div>
  );
  return (
    <Tooltip label={label} position="right" events={{ hover: true, focus: true, touch: true }} withArrow>
      {tag}
    </Tooltip>
  );
}
