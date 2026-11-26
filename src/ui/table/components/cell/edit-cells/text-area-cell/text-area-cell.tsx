/* eslint-disable @typescript-eslint/ban-ts-comment */
import React, { useEffect } from 'react';
import classes from './text-area-cell.module.css';
import { TextArea, TextAreaProps } from '../../../../../text-area';
export type TextAreaCellProps = TextAreaProps & {
  portalRef?: any;
};

export const TextAreaCell = React.forwardRef<
  HTMLTextAreaElement,
  TextAreaCellProps
>((props, ref) => {
  useEffect(() => {
    // eslint-disable-next-line @typescript-eslint/ban-ts-comment
    // @ts-ignore
    ref?.current?.focus();
    // eslint-disable-next-line @typescript-eslint/ban-ts-comment
    // @ts-ignore
    ref?.current?.setSelectionRange(props?.value?.length, props?.value?.length);
  }, []);

  return (
    <TextArea
      classNames={{
        input: classes.input,
        root: classes.root,
        wrapper: classes.wrapper,
        section: classes.section,
      }}
      size="xs"
      ref={ref}
      portalRef={props.portalRef}
      autosize
      maxRows={12}
      {...props}
    />
  );
});
