import React from 'react';
import { Flex } from '@mantine/core';
import { IconButton } from '../icon-button';
import { IconDelete } from '../assets/icons/icon-delete';
import { Hint } from '../hint';
import classes from './row-actions.module.css';

export interface RowActionsProps {
  /** Click on the delete button; the row itself never receives it. */
  onDelete: () => void;
  /** Hint and accessible name of the delete button. */
  deleteLabel: string;
}

/**
 * Row actions at the end of a table row: Dealmate's `Actions` cell content (libs/shared-components/src/lib/table/
 * components/actions/actions.tsx) reduced to the delete button, no popover (the confirmation is a modal).
 * The `table-action` class hides the button until the row is hovered or focused (row.module.css).
 */
export const RowActions: React.FC<RowActionsProps> = ({ onDelete, deleteLabel }) => (
  <div style={{ position: 'relative', width: '100%' }} onClick={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()}>
    <Flex align="center" gap={4} className={classes.actions}>
      <Hint
        label={deleteLabel}
        target={
          <IconButton
            size="sm"
            kind="danger"
            className="table-action"
            aria-label={deleteLabel}
            onClick={(e) => {
              e.stopPropagation();
              onDelete();
            }}
          >
            <IconDelete width={16} height={16} />
          </IconButton>
        }
      />
    </Flex>
  </div>
);
