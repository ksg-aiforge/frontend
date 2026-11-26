/* eslint-disable @typescript-eslint/ban-ts-comment */
import React, { useEffect } from 'react';
import { Autocomplete, AutocompleteProps } from '../../../../../autocomplete';
import classes from './autocomplete-cell.module.css';

export type AutocompleteCellProps = AutocompleteProps & {
  portalRef?: any;
};

export const AutocompleteCell = React.forwardRef<
  HTMLInputElement,
  AutocompleteCellProps
>((props, ref) => {
  useEffect(() => {
    // eslint-disable-next-line @typescript-eslint/ban-ts-comment
    // @ts-ignore
    ref?.current?.focus();
  }, []);
  return (
    <Autocomplete
      classNames={{
        input: classes.input,
        root: classes.root,
        wrapper: classes.wrapper,
        section: classes.section,
      }}
      size="xs"
      ref={ref}
      portalRef={props.portalRef}
      {...props}
    />
  );
});
