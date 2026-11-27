import { useCallback, useRef, useState, type ComponentPropsWithoutRef, type ElementType, type ReactNode } from 'react';
import cx from 'clsx';
import { Tooltip } from '../tooltip';
import classes from './truncated-text.module.css';

/** The tooltip of a table cell: no delay in either direction and no fade, so it is there as soon as the cursor is. */
export const CELL_TOOLTIP_PROPS = {
  openDelay: 0,
  closeDelay: 0,
  transitionProps: { duration: 0 },
  position: 'top-start',
  multiline: true,
  maw: 420,
  offset: 4,
} as const;

/**
 * Measures on demand (mouse enter / focus) whether the text of an element is cut off, instead of watching it:
 * a list cell is measured only when somebody points at it. `scrollWidth > clientWidth` is what ellipsis does.
 */
export function useTruncated<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [truncated, setTruncated] = useState(false);
  const measure = useCallback(() => {
    const el = ref.current;
    setTruncated(!!el && el.scrollWidth > el.clientWidth);
  }, []);
  return { ref, truncated, measure };
}

type Props<C extends ElementType> = {
  /** The element to render (`span` by default; `Link` works too). */
  as?: C;
  /** The text of the tooltip; the children by default. */
  label?: ReactNode;
  className?: string;
  children: ReactNode;
} & Omit<ComponentPropsWithoutRef<C>, 'as' | 'label' | 'className' | 'children'>;

/**
 * One-line text with an ellipsis and a tooltip with the full text that appears only when the text is really cut off.
 * The shared component for every truncating cell of the list table.
 */
export function TruncatedText<C extends ElementType = 'span'>({ as, label, className, children, onMouseEnter, onFocus, ...rest }: Props<C>) {
  const { ref, truncated, measure } = useTruncated<HTMLElement>();
  const Component: ElementType = as ?? 'span';
  return (
    <Tooltip {...CELL_TOOLTIP_PROPS} label={label ?? children} disabled={!truncated}>
      <Component
        {...rest}
        ref={ref}
        className={cx(classes.truncated, className)}
        onMouseEnter={(e: React.MouseEvent) => {
          measure();
          onMouseEnter?.(e);
        }}
        onFocus={(e: React.FocusEvent) => {
          measure();
          onFocus?.(e);
        }}
      >
        {children}
      </Component>
    </Tooltip>
  );
}
