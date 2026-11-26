import { useState } from 'react';
import { Button, Group, NativeSelect } from '@mantine/core';
import { DeadlineCell } from '@/components/DeadlineCell';
import { NmcCell } from '@/components/NmcCell';
import { allowedNextStatuses } from '@/domain/status';
import { useDecision, useStatus } from '@/hooks/useTender';
import { RECOMMENDATION_LABEL, ru, STATUS_LABEL } from '@/i18n/ru';
import type { TenderDetail } from '@/model/tender';
import { DecisionModal } from './DecisionModal';
import classes from './card.module.css';

export function SidePanel({ tender, now }: { tender: TenderDetail; now: Date }) {
  const decision = useDecision();
  const status = useStatus();
  const [asking, setAsking] = useState<'go' | 'no' | null>(null);
  const allowed = allowedNextStatuses(tender.status);
  const p = ru.card.panel;

  return (
    <aside className={classes.side}>
      <div>
        <div className={classes.label}>{p.deadline}</div>
        <DeadlineCell
          deadlineAt={tender.deadlineAt}
          verified={tender.deadlineTzVerified}
          mayExtend={tender.mayExtend}
          now={now}
        />
      </div>
      <div>
        <div className={classes.label}>{p.nmc}</div>
        <NmcCell nmc={tender.nmc} />
      </div>
      <div>
        <div className={classes.label}>{p.recommendation}</div>
        <div>{RECOMMENDATION_LABEL[tender.recommendation]}</div>
      </div>
      <div>
        <div className={classes.label}>{p.decision}</div>
        <Group gap="xs">
          <Button onClick={() => setAsking('go')}>{ru.card.decision.go}</Button>
          <Button variant="default" onClick={() => setAsking('no')}>
            {ru.card.decision.no}
          </Button>
          <Button
            variant="default"
            loading={decision.isLoading && decision.variables?.value === 'later'}
            onClick={() => decision.mutate({ id: tender.id, value: 'later', reason: '' })}
          >
            {ru.card.decision.later}
          </Button>
        </Group>
      </div>
      <NativeSelect
        label={p.status}
        value=""
        disabled={allowed.length === 0 || status.isLoading}
        data={[
          { value: '', label: p.statusChange, disabled: true },
          ...allowed.map((s) => ({ value: s, label: STATUS_LABEL[s] })),
        ]}
        onChange={(e) => {
          const next = allowed.find((s) => s === e.currentTarget.value);
          if (next) status.mutate({ id: tender.id, status: next });
        }}
      />
      <DecisionModal
        value={asking}
        pending={decision.isLoading}
        onClose={() => setAsking(null)}
        onSubmit={(reason) => {
          if (!asking) return;
          decision.mutate(
            { id: tender.id, value: asking, reason },
            { onSuccess: () => setAsking(null) },
          );
        }}
      />
    </aside>
  );
}
