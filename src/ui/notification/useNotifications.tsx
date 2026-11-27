import { NotificationData, notifications } from '@mantine/notifications';
import { Flex } from '@mantine/core';
import { IconAlertCircle, IconCheck } from '@tabler/icons-react';
import { ReactNode } from 'react';
import { Button, ButtonKind } from '../button';

export interface ShowNotificationArgs extends NotificationData {
  type?: NotificationType;
  onCancel?: () => void;
  onSubmit?: () => void;
  submitTitle?: string;
  cancelTitle?: string;
  withButtons?: boolean;
}

export type NotificationType = 'default' | 'success' | 'error';

/**
 * Уведомление всегда на тёмном ink-9 (`notification.module.css`): для кнопок внутри годятся
 * только виды с собственным непрозрачным фоном, читаемым независимо от подложки —
 * `secondary`/`ghost`/`danger` рассчитаны на тёмный текст поверх светлой страницы и на ink-9
 * не проходят 3:1. `primary` (заливка accent-5, тёмный текст) — позитивное действие; `grey`
 * (заливка surface-0) — ближайший аналог светлого второстепенного действия.
 */
const SUBMIT_BUTTON_KIND: ButtonKind = 'primary';
const CANCEL_BUTTON_KIND: ButtonKind = 'grey';

const iconsByType: Record<NotificationType, ReactNode> = {
  default: undefined,
  success: (
    <IconCheck size={18} style={{ color: 'var(--mantine-color-accent-5)' }} />
  ),
  error: (
    <IconAlertCircle
      size={18}
      style={{ color: 'var(--mantine-color-danger-3)' }}
    />
  ),
};

export const useNotifications = () => {
  const showNotification = ({
    type = 'success',
    message,
    withButtons,
    title,
    submitTitle,
    cancelTitle,
    onCancel,
    onSubmit,
    autoClose = 3000,
  }: ShowNotificationArgs) => {
    notifications.show({
      message: withButtons ? (
        <>
          <Flex direction={'column'}>
            <Flex
              style={(theme) => ({
                color: 'var(--mantine-color-surface-0)',
                ...theme.headings?.sizes?.h4,
                fontWeight: 700,
              })}
            >
              {title}
            </Flex>
            <div>{message}</div>
          </Flex>
          <Flex gap={4}>
            {submitTitle && (
              <Button
                kind={SUBMIT_BUTTON_KIND}
                size="md"
                onClick={onSubmit}
              >
                {submitTitle}
              </Button>
            )}
            {cancelTitle && (
              <Button
                kind={CANCEL_BUTTON_KIND}
                size="md"
                onClick={onCancel}
              >
                {cancelTitle}
              </Button>
            )}
          </Flex>
        </>
      ) : (
        message
      ),
      title: withButtons ? null : title,
      icon: iconsByType[type],
      withCloseButton: false,
      autoClose,
    });
  };

  return { showNotification };
};
