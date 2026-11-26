import { useState } from 'react';
import { Button, Group, Modal, Textarea } from '@mantine/core';
import { ru } from '@/i18n/ru';

type Props = {
  /** `null` keeps the modal closed. */
  value: 'go' | 'no' | null;
  pending: boolean;
  onClose: () => void;
  onSubmit: (reason: string) => void;
};

function ReasonForm({ pending, onClose, onSubmit }: Omit<Props, 'value'>) {
  const [reason, setReason] = useState('');
  const text = reason.trim();
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (text) onSubmit(text);
      }}
    >
      <Textarea
        label={ru.card.decision.reasonLabel}
        placeholder={ru.card.decision.reasonPlaceholder}
        value={reason}
        onChange={(e) => setReason(e.currentTarget.value)}
        autosize
        minRows={3}
        data-autofocus
      />
      <Group justify="flex-end" mt="md">
        <Button variant="default" onClick={onClose}>
          {ru.card.decision.cancel}
        </Button>
        <Button type="submit" disabled={!text} loading={pending}>
          {ru.card.decision.submit}
        </Button>
      </Group>
    </form>
  );
}

export function DecisionModal({ value, ...rest }: Props) {
  return (
    <Modal
      opened={value !== null}
      onClose={rest.onClose}
      title={value === 'no' ? ru.card.decision.titleNo : ru.card.decision.titleGo}
      transitionProps={{ duration: 0 }}
    >
      <ReasonForm {...rest} />
    </Modal>
  );
}
