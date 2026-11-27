import { ContextModalProps } from '@mantine/modals';
import { useState, type ReactNode } from 'react';
import { Button } from '../button';
import { TextArea } from '../text-area';
import { Flex } from '@mantine/core';
import { useForm } from '@mantine/form';

type FormValues = {
  comment: string;
};

export interface CommentModalProps {
  initialComment?: string;
  /** Line above the field (the status modal shows «Статус изменится: X → Y» here). */
  lead?: ReactNode;
  /** Defaults to the Dealmate strings. */
  label?: string;
  placeholder?: string;
  saveLabel?: string;
  cancelLabel?: string;
  onSave: (comment: string) => void | Promise<void>;
  onCancel?: () => void;
}

export const CommentModal = ({
  context,
  id,
  innerProps,
}: ContextModalProps<CommentModalProps>) => {
  const [isLoading, setIsLoading] = useState(false);

  const form = useForm<FormValues>({
    initialValues: {
      comment: innerProps.initialComment || '',
    },
  });

  const handleClose = () => {
    innerProps.onCancel?.();
    context.closeModal(id);
  };

  const handleSubmit = form.onSubmit(async (values) => {
    setIsLoading(true);
    try {
      await innerProps.onSave(values.comment);
      context.closeModal(id);
    } catch (error) {
    } finally {
      setIsLoading(false);
    }
  });

  return (
    <form onSubmit={handleSubmit}>
      {innerProps.lead}
      <TextArea
        autoFocus
        label={innerProps.label ?? 'Комментарий'}
        placeholder={innerProps.placeholder ?? 'Введите комментарий'}
        resize="both"
        minRows={4}
        maxRows={16}
        mb={24}
        {...form.getInputProps('comment')}
      />
      {/* AI-Forge (round 4b): the primary button comes first in the DOM, so with row-reverse «Отменить» is on the left and
          the green button on the right, as in Dealmate's selection-add-modal (its comment-modal has them the other way round). */}
      <Flex gap={16} direction="row-reverse">
        <Button type="submit" kind="primary" disabled={isLoading}>
          {innerProps.saveLabel ?? 'Сохранить'}
        </Button>
        <Button
          type="button"
          onClick={handleClose}
          kind="secondary"
          disabled={isLoading}
        >
          {innerProps.cancelLabel ?? 'Отменить'}
        </Button>
      </Flex>
    </form>
  );
};
