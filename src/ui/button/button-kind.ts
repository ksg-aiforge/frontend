export type ButtonKind = 'primary' | 'secondary' | 'action' | 'grey' | 'danger' | 'ghost' | 'simple' | 'dashed';
export type ButtonClassKind = Exclude<ButtonKind, 'simple'>;

/** `simple` оставлен ради экранов исходного продукта: визуально это `secondary` (спека §7.4). */
export const resolveButtonKind = (kind: ButtonKind): ButtonClassKind =>
  kind === 'simple' ? 'secondary' : kind;
