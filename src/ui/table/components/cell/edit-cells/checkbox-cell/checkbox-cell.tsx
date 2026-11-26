/* eslint-disable @typescript-eslint/ban-ts-comment */
import React, { useEffect } from 'react';
import classes from './checkbox-cell.module.css';
import { Checkbox, CheckboxProps } from '../../../../../checkbox';

export type CheckboxCellProps = CheckboxProps & {
  portalRef?: any;
  editable?: boolean;
};

export const CheckboxCell = React.forwardRef<HTMLDivElement, CheckboxCellProps>(
  (props, ref) => {
    useEffect(() => {
      // eslint-disable-next-line @typescript-eslint/ban-ts-comment
      // @ts-ignore
      ref?.current?.focus();
    }, []);

    return (
      <Checkbox
        classNames={{
          body: classes.body,
          input: classes.input,
          icon: classes.icon,
          label: classes.label,
          root: classes.root,
          labelWrapper: classes.labelWrapper,
        }}
        disabled={!props?.editable}
        size="sm"
        ref={ref}
        {...props}
      />
    );
  },
);
