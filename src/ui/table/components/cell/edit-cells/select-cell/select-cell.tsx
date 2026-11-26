import React from 'react';
import classes from './select-cell.module.css';
import { Select, SelectProps } from '../../../../../select';
import cx from 'clsx';

export type SelectCellProps = SelectProps;
export const SelectCell = React.forwardRef<HTMLInputElement, SelectProps>(
  (props, ref) => {
    const { size } = props;

    return (
      <Select
        classNames={{
          input: classes.input,
          root: classes.root,
          wrapper: classes.wrapper,
          section: classes.section,
          dropdown: classes.dropdown,
        }}
        comboboxProps={{ keepMounted: false }}
        styles={{
          input: {
            ...(size === 'md' ? {} : { padding: '10px' }),
          },
          section: {
            ...(size === 'xs' ? { width: 15 } : {}),
          },
        }}
        {...props}
      />
    );
  },
);
