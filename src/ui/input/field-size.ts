export type FieldSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';

export interface FieldSizeVars {
  /** Высота поля, px. */
  height: number;
  /** Размер шрифта значения, px. */
  fontSize: number;
  /** Радиус скругления, px. */
  radius: number;
  /** Горизонтальный паддинг, px (когда со стороны нет секции). */
  paddingX: number;
}

const HEIGHT: Record<FieldSize, number> = {
  xs: 36,
  sm: 38,
  md: 40,
  lg: 42,
  xl: 44,
};

const FONT_SIZE: Record<FieldSize, number> = {
  xs: 13.5,
  sm: 13.5,
  md: 13.5,
  lg: 14,
  xl: 14,
};

const RADIUS: Record<FieldSize, number> = {
  xs: 10,
  sm: 10,
  md: 10,
  lg: 11,
  xl: 12,
};

const PADDING_X: Record<FieldSize, number> = {
  xs: 11,
  sm: 11,
  md: 12,
  lg: 12,
  xl: 14,
};

/**
 * Единая шкала размеров полей (спека 2026-09-16-dealmate-ui-conformance-design.md §8.1,
 * concept-reference.md §2.2/§3.2): высота, шрифт значения, радиус и горизонтальный паддинг
 * по имени размера. Чистая функция — используется в `vars` тем всех полевых компонентов
 * (Input, PasswordInput, Select, NumberInput, Autocomplete, TagsInput, DatePickerInput) и
 * триггером `MultiSelectCheckbox`, чтобы шкала не расходилась по файлам.
 */
export const fieldSizeVars = (size?: FieldSize): FieldSizeVars => {
  const key = size && HEIGHT[size] ? size : 'md';
  return {
    height: HEIGHT[key],
    fontSize: FONT_SIZE[key],
    radius: RADIUS[key],
    paddingX: PADDING_X[key],
  };
};

/**
 * Резолвер `vars` для тем полевых компонентов (Input, Select, NumberInput,
 * DatePickerInput, TagsInput) — раньше был скопирован в каждый файл дословно
 * (P3-1 ревью волны 1 «дубль резолвера»).
 *
 * Правый инлайновый паддинг сюда сознательно не входит. Резолвер знает только
 * переданный проп `rightSection`, а правую секцию рисует и сам Mantine —
 * кнопки ±  у `NumberInput` без `hideControls`, крестик очистки у
 * `DatePickerInput`/`TagsInput`. Когда `rightSection` передан как `false`
 * (например, `rightSection={!filled && <Icon/>}` у заполненного фильтра),
 * это неотличимо от «секции нет вовсе», и инлайновый паддинг из `vars`
 * перебивал бы паддинг под секцию, которую Mantine всё равно нарисовал —
 * текст значения заезжал под кнопку/крестик (P2-2 ревью волны 1).
 *
 * Правый отступ вместо этого ставит CSS-правило `.input:not([data-with-right-section])`
 * в field.module.css: атрибут `data-with-right-section` держит в актуальном
 * состоянии сам Mantine, независимо от того, кто добавил секцию.
 */
export const fieldWrapperVars = (props: {
  size?: FieldSize;
  leftSection?: unknown;
}) => {
  const { height, fontSize, radius, paddingX } = fieldSizeVars(props.size);
  return {
    wrapper: {
      '--input-height': `${height}px`,
      '--dealmate-field-font-size': `${fontSize}px`,
      '--input-radius': `${radius}px`,
      '--dealmate-field-padding-x': `${paddingX}px`,
      ...(props.leftSection
        ? {}
        : { '--input-padding-inline-start': `${paddingX}px` }),
    },
  };
};
