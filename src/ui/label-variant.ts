/**
 * Вариант оформления подписи (label) у полей.
 * - `default` — обычный лейбл компонента.
 * - `caption` — мелкая приглушённая подпись: 11px / 16px / dark-2.
 */
export type LabelVariant = 'default' | 'caption' | 'filter';

/**
 * Mantine style-пропы для caption-лейбла. Передаются на `Text` и побеждают его
 * внутренний `fz={size}` и `style.lineHeight` (style-пропы у Mantine перекрывают
 * inline-style), поэтому реально меняют размер, а не только цвет.
 */
export const CAPTION_LABEL_PROPS = {
  fz: '11px',
  lh: '16px',
  c: 'var(--mantine-color-dark-2)',
} as const;

/*
 * Значение — как до задачи 2 (dark-3, без fw). C5 требует, чтобы
 * `labelVariantProps` осталась неизменной ради внешней совместимости: поля
 * сами больше не спредят эти пропсы на подпись (см. ниже), поэтому значение
 * здесь важно только для внешних потребителей пакета — им нет причины видеть
 * другой цвет тем же вызовом (P3-6 ревью волны 1: этот файл сквозь `export *`
 * в index.ts целиком уходит в публичный API).
 */
export const FILTER_LABEL_PROPS = {
  fz: '12px',
  lh: '16px',
  c: 'var(--mantine-color-dark-3)',
} as const;

/**
 * @deprecated Поля больше не спредят эти пропсы на подпись (спека 2026-09-16 C5):
 * вариант оформления идёт атрибутом `data-label-variant`, правила — в `field.module.css`.
 * Функция остаётся ради обратной совместимости внешних потребителей.
 */
export const labelVariantProps = (
  variant: LabelVariant | undefined,
): Record<string, unknown> =>
  variant === 'caption'
    ? { ...CAPTION_LABEL_PROPS }
    : variant === 'filter'
      ? { ...FILTER_LABEL_PROPS }
      : {};
