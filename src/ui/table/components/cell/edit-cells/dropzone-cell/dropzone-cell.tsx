import React from 'react';
import classes from './dropzone-cell.module.css';
import { Dropzone, DropzoneProps } from '../../../../../dropzone';

export type DropzoneCellProps = DropzoneProps & {
  portalRef?: any;
};

export const DropzoneCell = React.forwardRef<
  HTMLTextAreaElement,
  DropzoneCellProps
>((props) => {
  return (
    <Dropzone
      classNames={{
        root: classes.root,
      }}
      {...props}
    />
  );
});
