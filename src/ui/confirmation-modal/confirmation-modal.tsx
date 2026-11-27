import { Button } from '../button';
import { Text } from '../text';
import { Flex } from '@mantine/core';
import { ContextModalProps } from '@mantine/modals';
import { useState } from 'react';
import type { ButtonKind } from '../button/button-kind';

export interface ConfirmationModalProps {
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  confirmKind?: ButtonKind;
  onConfirm: () => void | Promise<void>;
  onCancel?: () => void;
}

export const ConfirmationModal = ({
  context,
  id,
  innerProps,
}: ContextModalProps<ConfirmationModalProps>) => {
  const [confirming, setConfirming] = useState(false);

  const handleClose = () => {
    innerProps.onCancel?.();
    context.closeModal(id);
  };

  const handleConfirm = async () => {
    if (confirming) return;

    setConfirming(true);
    try {
      await innerProps.onConfirm();
      context.closeModal(id);
    } catch {
      setConfirming(false);
    }
  };

  return (
    <>
      <Text mb={24}>{innerProps.message}</Text>
      <Flex gap={16} direction="row-reverse">
        <Button onClick={handleClose} kind="secondary">
          {innerProps.cancelLabel || 'Отменить'}
        </Button>
        <Button
          onClick={handleConfirm}
          kind={innerProps.confirmKind || 'primary'}
          loading={confirming}
          disabled={confirming}
        >
          {innerProps.confirmLabel || 'Подтвердить'}
        </Button>
      </Flex>
    </>
  );
};
