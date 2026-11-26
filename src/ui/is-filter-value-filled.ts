/**
 * Заполнен ли фильтр — критерий для `data-filled` на корне поля (спека 2026-09-16 C6):
 * непустая строка, непустой массив (в т.ч. диапазон дат `[Date | null, Date | null]`
 * с хотя бы одной датой), либо любое другое непустое значение.
 *
 * Живёт отдельным файлом, а не в `label-variant.ts` — тот целиком уходит в публичный
 * API пакета через `export * from './lib/label-variant'` в index.ts, а этой функции
 * там взяться неоткуда: внутри неё нет внешних потребителей, и план не разрешал
 * рост публичного API сверх поимённого списка (P3-6 ревью волны 1).
 */
export const isFilterValueFilled = (value: unknown): boolean => {
  if (value == null) return false;
  if (Array.isArray(value)) return value.some((item) => item != null);
  if (typeof value === 'string') return value.length > 0;
  return Boolean(value);
};
