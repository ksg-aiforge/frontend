export enum BadgeColor {
  NEUTRAL = 'neutral',
  OK = 'ok',
  DANGER = 'danger',
  ACCENT = 'accent',
  DARK = 'dark',
  /* Старые варианты исходного продукта — остаются, чтобы слияния develop → dealmate не ломали tsc. */
  GREEN = 'green',
  GREEN_LIGHT = 'green-light',
  YELLOW = 'yellow',
  ORANGE = 'orange',
  ORANGE_LIGHT = 'orange-light',
  GREY = 'grey',
  GREY_LIGHT = 'grey-light',
  PINK = 'pink',
  PURPLE = 'purple',
  BLUE = 'blue',
  RED = 'red',
}

export type BadgeClass = 'neutral' | 'ok' | 'danger' | 'accent' | 'dark';

const LEGACY: Record<string, BadgeClass> = {
  green: 'ok', 'green-light': 'ok',
  red: 'danger', pink: 'danger',
  /* orange/orange-light по смыслу потребителей — предупреждение («Есть изменения»), не ошибка (раунд исправлений 1). */
  orange: 'accent', 'orange-light': 'accent',
  yellow: 'neutral', grey: 'neutral', 'grey-light': 'neutral', blue: 'neutral', purple: 'neutral',
};

export const resolveBadgeClass = (color: BadgeColor | string): BadgeClass =>
  (LEGACY[color] ?? color) as BadgeClass;
