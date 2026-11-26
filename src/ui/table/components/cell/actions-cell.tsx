import { Actions } from '../actions/actions';
import { FC } from 'react';
import { Row } from '@tanstack/react-table';
import { useTranslation } from '../../../utils/i18n';
import { useTableContext } from '../../context/table-context';

export const ActionsCell: FC<{ row: Row<any> }> = ({ row }) => {
  const { name, onDelete, onEditRow, onSetTemplate } = useTableContext();
  const { t: tcatalog } = useTranslation(name);
  const isTemplate = !!row.original.meta?.isDefault;
  const meta = row.original.meta;

  return (
    <Actions
      type={meta.archive ? 'archive' : 'default'}
      onDelete={
        onDelete && !meta?.undeletable ? () => onDelete?.(meta) : undefined
      }
      onEdit={
        onEditRow && !meta?.uneditable
          ? (e) => {
              e.stopPropagation();
              onEditRow?.(meta);
            }
          : undefined
      }
      onSetTemplate={
        onSetTemplate && !meta?.noTemplate
          ? () => onSetTemplate?.(meta)
          : undefined
      }
      isTemplate={isTemplate}
      deleteNote={tcatalog('deleteTextNote')}
      disableDelete={false}
      deleteWithPopover={true}
    />
  );
};
