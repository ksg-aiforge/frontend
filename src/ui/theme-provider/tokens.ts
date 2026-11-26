import type { MantineColorsTuple } from '@mantine/core';

/**
 * Палитра dealmate (концепт 11.09.2026, спека §7.1). Единственное место с hex-литералами:
 * компоненты ссылаются на var(--mantine-color-<набор>-<индекс>). Индексы зафиксированы
 * в плане 2026-09-13-dealmate-redesign-1 — не переставлять.
 */
const defineColors = <T extends Record<string, MantineColorsTuple>>(c: T) => c;

export const DEALMATE_COLORS = defineColors({
  ink: ['#F1F1EF', '#D9D9D5', '#B4B5AF', '#8C8F86', '#5A5D54', '#3E4039', '#2A2B25', '#1E1F1A', '#181914', '#13140F'],
  accent: ['#F6FBE0', '#EDF7CE', '#E3F5A8', '#D9F585', '#D0F468', '#C8F24A', '#BCE93A', '#AEDB2B', '#96C21E', '#7DA514'],
  surface: ['#FFFFFF', '#FAF9FD', '#F6F6F3', '#EFEFEB', '#EDEDEA', '#E8E8E4', '#E3E3DE', '#DBDBD5', '#C9C9C2', '#B4B5AF'],
  line: ['#F6F6F3', '#EFEFEB', '#E8E8E4', '#E3E3DE', '#DBDBD5', '#C9C9C2', '#B4B5AF', '#8C8F86', '#5A5D54', '#13140F'],
  ok: ['#F1F7E4', '#E3EFC9', '#C9E09B', '#AFD06E', '#8FB93F', '#6E9B1E', '#5F8619', '#4A6B14', '#3B550F', '#2C3F0B'],
  danger: ['#FBEFED', '#F5D9D4', '#EBB3AA', '#E08D80', '#D06656', '#A63A2C', '#8F3226', '#782A20', '#61221A', '#4A1A14'],
});

const { ink, surface, line, accent, ok, danger } = DEALMATE_COLORS;

/**
 * Нейтральные наборы исходного продукта (`dark`, `light`, `grey`) — на них 300+ вхождений в экранах.
 * Роли сохранены (dark[3] — основной текст, dark[2] — вторичный, dark[1] — рамка поля,
 * light[2..5] — фоны и линии, grey — серая шкала), значения — из токенов выше.
 */
export const NEUTRALS = defineColors({
  dark: [ink[2], ink[2], ink[4], ink[9], ink[9], ink[9], ink[9], ink[9], ink[9], ink[9]],
  light: [surface[0], surface[0], surface[1], surface[2], line[3], line[5], line[5], line[5], line[5], line[5]],
  grey: [surface[2], surface[3], line[3], line[4], ink[2], ink[3], ink[4], ink[5], ink[6], ink[9]],
});

/** Тени и overlay §7.3, §8.3 — единственные rgba вне наборов. */
export const DEALMATE_SHADOWS = {
  popover: '0 24px 48px -16px rgba(19, 20, 15, 0.28)',
  modal: '0 40px 80px -30px rgba(19, 20, 15, 0.45)',
  card: '0 2px 8px rgba(19, 20, 15, 0.04)',
  /** Приподнятая плашка активного подпункта сайдбара (замечание владельца 18.09: сайдбар деревом). */
  subtle: '0 1px 2px rgba(19, 20, 15, 0.06), 0 0 0 1px var(--mantine-color-line-3)',
  overlay: 'rgba(19, 20, 15, 0.42)',
};

/** Значения концепции вне десятиступенчатых наборов (спека 2026-09-16 §8.3). */
export const DEALMATE_EXTRA = {
  placeholder: '#A9ABA2',
  disabledIcon: '#C4C6BE',
  disabledBg: surface[3],
  dangerBorder: '#F0C9C2',
  progress: '#E3E7EE',
  accentHover: '#B8E332',
  /** Оранжевый (приоритет «Средний»): в наборах палитры оранжевого нет — `orange` это danger. */
  warn: '#B9690F',
  /** Теги приоритета (светлая подложка + тонкий текст, без обводки; контраст текста на подложке >= 4.5:1). */
  warnBg: '#FDF4DC',
  warnText: '#98680A',
  dangerTagBg: '#FCEEEB',
  dangerTagText: '#B3473A',
  okTagBg: '#EAF4E4',
  okTagText: '#3E7D34',
  page: surface[4],
  hatch: `repeating-linear-gradient(135deg, ${surface[2]} 0 6px, ${surface[3]} 6px 12px)`,
} as const;

/**
 * Раскладка общей оболочки (план 2026-09-18 «доработки по замечаниям владельца», П1/А3):
 * единая высота верхней полосы страницы — зона знака в сайдбаре, строка контекста объекта,
 * заголовок списков/админки. Одно число, три читателя (sidebar.module.css, context-row.module.css,
 * apps/dealmate layout.module.css) — см. `--dealmate-topbar-height` в cssVariableResolver.ts.
 */
export const DEALMATE_LAYOUT = {
  topbarHeight: '56px',
  /** Высота действий верхней полосы и сторона круглых иконочных кнопок (шапка, панель табов позиции). */
  actionSize: '36px',
  /** Подчёркивание ссылок и табов (концепция сжатия 16.11, п. 4): отступ у обоих одинаковый,
   *  у ссылки линия тонкая, у таба — толстая. */
  underlineOffset: '4px',
  linkUnderlineThickness: '1px',
  tabUnderlineThickness: '3px',
} as const;

/** Старые наборы исходного продукта: имена живут в коде и в ответах BFF (`blue-3`, `red-2`, `yellow-6`),
 *  значения — из токенов. Смысловые места правятся в потребителях (спека §8.3), набор — страховка. */
const tuple = (c: string) => Array(10).fill(c) as unknown as MantineColorsTuple;
const withAt = (base: string, at: Record<number, string>) =>
  Array.from({ length: 10 }, (_, i) => at[i] ?? base) as unknown as MantineColorsTuple;
export const LEGACY_COLORS = defineColors({
  blue: tuple(ink[9]),
  red: withAt(danger[5], { 2: ink[3] }),
  orange: tuple(danger[5]),
  green: tuple(ok[5]),
  yellow: withAt(accent[1], { 6: ink[9] }),
  cyan: tuple(ink[9]),
});
