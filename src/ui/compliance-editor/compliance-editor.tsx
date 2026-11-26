'use client';

import React from 'react';
import { Flex, Modal, Stack } from '@mantine/core';
import { IconPlus, IconTrash } from '@tabler/icons-react';
import { HoverCard } from '../hover-card';
import classes from '../table/components/cell/edit-cells/compliance-cell/compliance-cell.module.css';
import { IconButton } from '../icon-button';
import { Text } from '../text';
import { TagsInput } from '../tags-input';
import { Button } from '../button';
import { useNotifications } from '../notification';
export type ComplianceValue = { compliance: string[] };

export interface ComplianceEditorProps {
  value?: ComplianceValue[];
  onChange?: (value: ComplianceValue[]) => void;
  emptyHint?: string;
  label?: string;
  onClearSelection?: () => void;
}

const ICON_PROPS = {
  size: 16,
  stroke: 1.5,
};

export const ComplianceEditor = React.forwardRef<
  HTMLDivElement,
  ComplianceEditorProps
>(({ value = [], onChange, emptyHint, label, onClearSelection }, ref) => {
  const { showNotification } = useNotifications();
  const [synonymsOpened, setSynonymsOpened] = React.useState(false);
  const [synonymsValues, setSynonymsValues] = React.useState<string[]>([]);
  const [synonymsRowIndex, setSynonymsRowIndex] = React.useState<number | null>(
    null,
  );
  const [deleteOpened, setDeleteOpened] = React.useState(false);
  const [deleteRowIndex, setDeleteRowIndex] = React.useState<number | null>(
    null,
  );

  const handleDeleteRow = (rowIndex: number, e: React.MouseEvent) => {
    e.stopPropagation();
    onClearSelection?.();
    setDeleteRowIndex(rowIndex);
    setDeleteOpened(true);
  };

  const handleAddRow = (e: React.MouseEvent) => {
    e.stopPropagation();
    onClearSelection?.();
    setSynonymsRowIndex(null);
    setSynonymsValues([]);
    setSynonymsOpened(true);
  };

  const handleEditRow = (rowIndex: number, e: React.MouseEvent) => {
    e.stopPropagation();
    onClearSelection?.();

    const currentRow = value[rowIndex];
    setSynonymsRowIndex(rowIndex);
    setSynonymsValues(currentRow?.compliance || []);
    setSynonymsOpened(true);
  };

  const handleSynonymsClose = () => {
    setSynonymsOpened(false);
    setSynonymsValues([]);
    setSynonymsRowIndex(null);
  };

  const handleSynonymsSave = () => {
    const minItems = 2;
    if (synonymsValues.length < minItems) {
      showNotification({
        type: 'error',
        message: `Необходимо добавить минимум ${minItems} синонима`,
      });
      return;
    }

    if (synonymsRowIndex === null) {
      onChange?.([...value, { compliance: synonymsValues }]);
    } else {
      const newValue = [...value];
      newValue[synonymsRowIndex] = { compliance: synonymsValues };
      onChange?.(newValue);
    }

    handleSynonymsClose();
  };

  const handleDeleteClose = () => {
    setDeleteOpened(false);
    setDeleteRowIndex(null);
  };

  const handleDeleteConfirm = () => {
    if (deleteRowIndex === null) return;
    const newValue = value.filter((_, idx) => idx !== deleteRowIndex);
    onChange?.(newValue);
    handleDeleteClose();
  };

  const synonymsModal = (
    <Modal
      opened={synonymsOpened}
      onClose={handleSynonymsClose}
      title={
        synonymsRowIndex === null
          ? 'Добавить синонимы'
          : 'Редактировать синонимы'
      }
      centered
      withinPortal
      zIndex={400}
    >
      <TagsInput
        placeholder="Введите текст"
        value={synonymsValues}
        onChange={setSynonymsValues}
        mb={24}
        data={[]}
        autoFocus
        splitChars={[',']}
      />
      <Flex gap={16} justify="flex-end">
        <Button onClick={handleSynonymsClose} kind="secondary">
          Отменить
        </Button>
        <Button onClick={handleSynonymsSave} kind="primary">
          Сохранить
        </Button>
      </Flex>
    </Modal>
  );

  const deleteModal = (
    <Modal
      opened={deleteOpened}
      onClose={handleDeleteClose}
      title="Удаление"
      centered
      withinPortal
      zIndex={400}
    >
      <Text mb={24}>
        Вы уверены, что хотите удалить это правило соответствия?
      </Text>
      <Flex gap={16} justify="flex-end">
        <Button onClick={handleDeleteClose} kind="secondary">
          Отменить
        </Button>
        <Button onClick={handleDeleteConfirm} kind="primary">
          Удалить
        </Button>
      </Flex>
    </Modal>
  );

  if (!value || value.length === 0) {
    return (
      <div ref={ref} className={classes.root}>
        {!!label && (
          <Text size="m" fw={500} mb={4}>
            {label}
          </Text>
        )}
        {!!emptyHint && <Text>{emptyHint}</Text>}
        <button
          className={classes.addButton}
          onClick={handleAddRow}
          type="button"
        >
          <span>Добавить</span>
          <IconPlus {...ICON_PROPS} />
        </button>
        {synonymsModal}
        {deleteModal}
      </div>
    );
  }

  return (
    <Stack ref={ref} gap={4} className={classes.root}>
      {!!label && (
        <Text size="m" fw={500}>
          {label}
        </Text>
      )}
      {value.map((row, rowIndex) => (
        <Flex
          key={rowIndex}
          style={{ cursor: 'pointer' }}
          align="center"
          gap={4}
          onClick={(e) => handleEditRow(rowIndex, e)}
          className={classes.row}
        >
          <div className={classes.tagsContainer}>
            {row.compliance.slice(0, 2).map((tag, tagIndex) => (
              <HoverCard
                key={tagIndex}
                text={tag}
                target={<span className={classes.tag}>{tag}</span>}
              />
            ))}
            {row.compliance.length > 2 && (
              <span className={`${classes.tag} ${classes.moreTag}`}>
                +{row.compliance.length - 2}
              </span>
            )}
          </div>
          <IconButton
            size="sm"
            kind="danger"
            onClick={(e) => handleDeleteRow(rowIndex, e)}
            title="Удалить"
          >
            <IconTrash {...ICON_PROPS} />
          </IconButton>
        </Flex>
      ))}
      <button
        className={classes.addButton}
        onClick={handleAddRow}
        type="button"
      >
        <span>Добавить</span>
        <IconPlus {...ICON_PROPS} />
      </button>
      {synonymsModal}
      {deleteModal}
    </Stack>
  );
});
