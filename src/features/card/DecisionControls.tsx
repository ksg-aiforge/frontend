import { useState } from 'react';
import { useDecision } from '@/hooks/useTender';
import { DECISION_LABEL } from '@/i18n/ru';
import type { TenderDetail } from '@/model/tender';
import { Button } from '@/ui/button';
import { Input } from '@/ui/input';
import { cardText } from './strings';
import classes from './card.module.css';

const d = cardText.decision;

/**
 * Manager decision, compact: «Идём» / «Нет» ask for a one-line reason inline (it is required, as before),
 * «Позже» is recorded at once. Same `setDecision` API as the old side panel.
 */
export function DecisionControls({ tender }: { tender: TenderDetail }) {
  const decision = useDecision();
  const [asking, setAsking] = useState<'go' | 'no' | null>(null);
  const [reason, setReason] = useState('');
  const text = reason.trim();
  const current = tender.decision;

  const close = () => {
    setAsking(null);
    setReason('');
  };
  const submit = () => {
    if (!asking || !text) return;
    decision.mutate({ id: tender.id, value: asking, reason: text }, { onSuccess: close });
  };

  return (
    <div className={classes.decision}>
      <div className={classes.decisionRow}>
        <span className={classes.decisionState} data-testid="decision-state" title={current?.reason || undefined}>
          {cardText.analysis.decision}:{' '}
          {current ? `${DECISION_LABEL[current.value]}${current.reason ? ` · ${current.reason}` : ''}` : cardText.analysis.noDecision}
        </span>
        <div className={classes.decisionButtons}>
          <Button size="xs" kind="primary" onClick={() => setAsking('go')}>
            {d.go}
          </Button>
          <Button size="xs" kind="secondary" onClick={() => setAsking('no')}>
            {d.no}
          </Button>
          <Button
            size="xs"
            kind="secondary"
            loading={decision.isLoading && decision.variables?.value === 'later'}
            onClick={() => {
              close();
              decision.mutate({ id: tender.id, value: 'later', reason: '' });
            }}
          >
            {d.later}
          </Button>
        </div>
      </div>
      {asking && (
        <form
          className={classes.reasonRow}
          onSubmit={(e) => {
            e.preventDefault();
            submit();
          }}
        >
          <Input
            aria-label={d.reasonLabel}
            placeholder={d.reasonPlaceholder}
            value={reason}
            onChange={setReason}
            size="sm"
            autoFocus
          />
          <Button size="xs" kind="primary" type="submit" disabled={!text} loading={decision.isLoading}>
            {d.confirm}
          </Button>
          <Button size="xs" kind="grey" onClick={close}>
            {d.cancel}
          </Button>
        </form>
      )}
    </div>
  );
}
