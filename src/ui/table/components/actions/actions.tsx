import React, { useState } from 'react';
import { Flex } from '@mantine/core';
import {
  IconArchive,
  IconPencil,
  IconTrash,
  IconStar,
} from '@tabler/icons-react';
import { Button } from '../../../button';
import classes from './actions.module.css';
import cx from 'clsx';
import { Popover } from '../../../popover/popover';
import { Table as MantineTable } from '@mantine/core';
import { IconButton } from '../../../icon-button';
import { IconDelete } from '../../../assets/icons/icon-delete';
import { Hint } from '../../../hint';

export interface ActionsProps {
  onEdit?: React.MouseEventHandler<HTMLButtonElement>;
  onDelete?: () => void | Promise<void>;
  onSetTemplate?: () => void;
  isTemplate?: boolean;
  onArchive?: () => void;
  type?: 'archive' | 'default';
  deleteNote: string;
  disableDelete?: boolean;
  deleteWithPopover?: boolean;
}

export const Actions: React.FC<ActionsProps> = ({
  type = 'default',
  onEdit,
  onDelete,
  onSetTemplate,
  isTemplate = false,
  onArchive,
  deleteNote,
  disableDelete,
  deleteWithPopover = true,
}) => {
  const [isPopupOpened, setPopupOpened] = useState(false);
  const [isDeleting, setDeleting] = useState(false);
  const isArchived = type === 'archive';
  const showActions = isPopupOpened || isTemplate;

  const closePopup = () => {
    setPopupOpened(false);
  };

  const handleDelete = async (
    e: React.MouseEvent<HTMLButtonElement, MouseEvent>,
  ) => {
    e.stopPropagation();
    if (isDeleting) return;

    setDeleting(true);
    try {
      await onDelete?.();
      closePopup();
    } catch (error) {
      console.error(error);
    } finally {
      setDeleting(false);
    }
  };

  const handleArchive = async (
    e: React.MouseEvent<HTMLButtonElement, MouseEvent>,
  ) => {
    e.stopPropagation();
    try {
      await onArchive?.();
      closePopup();
    } catch (error) {
      console.error(error);
    }
  };

  return (
    <MantineTable.Td>
      <div style={{ position: 'relative', width: '100%' }}>
        <Flex align="center" gap={4} className={classes.actions}>
          <>
            {onSetTemplate != null && (
              <Hint
                label={
                  isTemplate ? 'Роль по умолчанию' : 'Сделать роль по умолчанию'
                }
                target={
                  <IconButton
                    size="sm"
                    kind={isTemplate ? 'primary' : 'grey'}
                    disabled={isTemplate}
                    onClick={(e) => {
                      e.stopPropagation();
                      if (!isTemplate) onSetTemplate?.();
                    }}
                    className={cx('table-action', classes.templateAction)}
                    style={{
                      visibility: showActions ? 'visible' : 'hidden',
                    }}
                  >
                    <IconStar
                      height={16}
                      width={16}
                      stroke={2}
                      color={'currentColor'}
                    />
                  </IconButton>
                }
              />
            )}

            {onEdit && (
              <Hint
                label="Редактировать"
                target={
                  <IconButton
                    size="sm"
                    kind="grey"
                    onClick={onEdit}
                    className="table-action"
                    style={{ visibility: isPopupOpened ? 'visible' : 'hidden' }}
                  >
                    <IconPencil height={16} width={16} stroke={2} />
                  </IconButton>
                }
              />
            )}

            {onDelete &&
              (deleteWithPopover ? (
                <Popover
                  withinPortal={false}
                  opened={isPopupOpened}
                  disabled={disableDelete}
                  closeOnClickOutside
                  onDismiss={closePopup}
                  title="Удалить?"
                  text="Это действие не может быть отменено."
                  position="bottom"
                  onClose={closePopup}
                  trigger={
                    <Hint
                      label="Удалить"
                      target={
                        <IconButton
                          size="sm"
                          kind="danger"
                          style={{
                            visibility: isPopupOpened ? 'visible' : 'hidden',
                          }}
                          className="table-action"
                          onClick={(e) => {
                            e.stopPropagation();
                            setPopupOpened((isOpened) => !isOpened);
                          }}
                        >
                          <IconDelete width={16} height={16} />
                        </IconButton>
                      }
                    />
                  }
                  bottom={
                    <Flex gap={4}>
                      <Button
                        kind="primary"
                        size="xs"
                        onClick={handleDelete}
                        loading={isDeleting}
                        disabled={isDeleting}
                      >
                        Подтвердить
                      </Button>
                      <Button
                        kind="secondary"
                        size="xs"
                        className="table-action"
                        onClick={
                          isArchived
                            ? () => setPopupOpened(false)
                            : handleArchive
                        }
                      >
                        Отмена
                      </Button>
                    </Flex>
                  }
                />
              ) : (
                <Button
                  kind="secondary"
                  onlyIcon
                  size="xs"
                  className={cx(classes.deleteWithoutPopup, 'table-action')}
                  disabled={disableDelete}
                  onClick={handleDelete}
                >
                  <IconTrash height={16} width={16} stroke={1.5} />
                </Button>
              ))}
          </>
        </Flex>
      </div>
    </MantineTable.Td>
  );
};
