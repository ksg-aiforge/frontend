import { Modal as MantineModal, ModalProps } from '@mantine/core';
import { IconX } from '@tabler/icons-react';

import classes from './modal.module.css';
import { IconButton } from '../icon-button';

export const ModalTheme = {
  classNames: {
    content: classes.content,
    title: classes.title,
    header: classes.header,
    body: classes.body,
    close: classes.close,
    overlay: classes.overlay,
    inner: classes.inner,
  },
};

export const Modal: React.FC<ModalProps> = ({
  children,
  title,
  opened,
  ...rest
}) => {
  return (
    <MantineModal.Root
      opened={opened}
      {...rest}
      style={{ inset: opened ? '0px' : 'unset' }}
    >
      <MantineModal.Overlay />
      <MantineModal.Content>
        <IconButton
          size="sm"
          kind="grey"
          onClick={rest.onClose}
          className={classes.closeButton}
        >
          <IconX size={14} stroke={1.8} />
        </IconButton>
        <MantineModal.Header>
          <MantineModal.Title>{title}</MantineModal.Title>
        </MantineModal.Header>
        <MantineModal.Body>{children}</MantineModal.Body>
      </MantineModal.Content>
    </MantineModal.Root>
  );
};
