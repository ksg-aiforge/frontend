export type IconButtonKind = 'primary' | 'glassy' | 'grey' | 'danger' | 'orange' | 'blue' | 'greyBordered';
export type IconButtonClassKind = Exclude<IconButtonKind, 'orange' | 'blue'>;

/** Старые виды остаются алиасами: orange (ошибка) → danger, blue (иконки на табах) → grey. */
export const resolveIconButtonKind = (kind: IconButtonKind): IconButtonClassKind =>
  kind === 'orange' ? 'danger' : kind === 'blue' ? 'grey' : kind;
