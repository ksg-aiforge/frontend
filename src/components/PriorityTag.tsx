import { Tooltip } from '@mantine/core';
import { priorityOf } from '@/domain/priority';
import { ru, SCORE_CONDITION_LABEL } from '@/i18n/ru';
import type { ScoreCondition, Tender } from '@/model/tender';
import classes from './components.module.css';

const MARK: Record<ScoreCondition['verdict'], string> = { yes: '✓', no: '✗', unknown: '?' };

type Props = {
  score: Tender['score'];
  conditions: ScoreCondition[];
  explanation: string;
};

export function PriorityTag({ score, conditions, explanation }: Props) {
  const label = (
    <div>
      <div className={classes.marks}>
        {conditions.map((c) => (
          <div key={c.code}>
            <span
              className={classes.mark}
              data-testid="score-mark"
              data-verdict={c.verdict}
              title={ru.list.scoreMarks[c.verdict]}
            >
              {MARK[c.verdict]}
            </span>
            <span>{SCORE_CONDITION_LABEL[c.code]}</span>
          </div>
        ))}
      </div>
      {explanation && <div className={classes.explanation}>{explanation}</div>}
    </div>
  );
  return (
    <Tooltip label={label} withArrow position="right" disabled={conditions.length === 0 && !explanation}>
      <span className={classes.priority} data-priority={priorityOf(score)}>
        {score === null ? ru.list.scoreNone : `${score}/5`}
      </span>
    </Tooltip>
  );
}
