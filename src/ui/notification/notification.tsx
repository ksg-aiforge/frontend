import { ShowNotificationArgs, useNotifications } from './useNotifications';
import { Button } from '../button';
import { FC, useEffect } from 'react';
import classes from './notification.module.css';
import { MantineTheme } from '@mantine/core';

export const NotificationTheme = {
  classNames: {
    root: classes.root,
    title: classes.title,
    description: classes.description,
    icon: classes.icon,
    closeButton: classes.closeButton,
  },
  styles: (theme: MantineTheme) => ({
    title: {
      ...theme.headings?.sizes?.h4,
    },
    description: {
      lineHeight: theme.other.lineHeights?.m,
    },
  }),
};

export const NotificationsTheme = {
  classNames: {
    root: classes.notificationsRoot,
  },
};

export const Notification: FC<ShowNotificationArgs> = (props) => {
  const { showNotification } = useNotifications();
  useEffect(() => {
    showNotification(props);
  }, []);
  return (
    <Button onClick={() => showNotification(props)}>Call notification</Button>
  );
};
