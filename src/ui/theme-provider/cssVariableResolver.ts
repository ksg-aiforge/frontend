import { theme as mainTheme } from './theme';
import { DEALMATE_EXTRA, DEALMATE_LAYOUT, DEALMATE_SHADOWS } from './tokens';

/** Переменные, которых у Mantine нет: цвет текста, рамка таблиц, тени, overlay, размер h0,
 *  значения концепции вне десятиступенчатых наборов. Кольцо фокуса задаётся здесь одной
 *  переменной, но применяется глобально в global.css (спека §8.4) — компоненты его не повторяют. */
export const cssVariablesResolver: any = (theme: typeof mainTheme) => {
  const common = {
    '--mantine-color-text': theme.colors?.ink?.[9],
    '--table-border-color': theme.colors?.line?.[3],
    '--mantine-color-dimmed': theme.colors?.ink?.[4],
    '--mantine-color-error': theme.colors?.danger?.[5],
    // AI-Forge (unification): Mantine's own placeholder grey showed in the date pickers (a <button>, no ::placeholder); one grey for every field.
    '--mantine-color-placeholder': DEALMATE_EXTRA.placeholder,
  };
  return {
    light: common,
    dark: common,
    variables: {
      ...common,
      '--mantine-elevate-1-box-shadow': theme.other['Elevate-1'].boxShadow,
      '--mantine-elevate-1-backdrop-filter': theme.other['Elevate-1'].backdropFilter,
      '--mantine-elevate-2-box-shadow': theme.other['Elevate-2'].boxShadow,
      '--mantine-elevate-3-box-shadow': theme.other['Elevate-3'].boxShadow,
      '--mantine-drop-shadow-box-shadow': theme.other['Drop-shadow'].boxShadow,
      '--dealmate-shadow-popover': theme.other['Elevate-1'].boxShadow,
      '--dealmate-shadow-modal': theme.other['Elevate-2'].boxShadow,
      '--dealmate-shadow-card': DEALMATE_SHADOWS.card,
      '--dealmate-shadow-subtle': DEALMATE_SHADOWS.subtle,
      '--dealmate-overlay': theme.other.overlay,
      '--mantine-h0-font-size': theme.other.h0.fontSize,
      '--mantine-h0-line-height': theme.other.h0.lineHeight,
      '--dealmate-color-placeholder': DEALMATE_EXTRA.placeholder,
      '--dealmate-color-disabled-icon': DEALMATE_EXTRA.disabledIcon,
      '--dealmate-color-disabled-bg': DEALMATE_EXTRA.disabledBg,
      '--dealmate-color-danger-border': DEALMATE_EXTRA.dangerBorder,
      '--dealmate-color-progress': DEALMATE_EXTRA.progress,
      '--dealmate-color-warn': DEALMATE_EXTRA.warn,
      '--dealmate-color-warn-bg': DEALMATE_EXTRA.warnBg,
      '--dealmate-color-warn-text': DEALMATE_EXTRA.warnText,
      '--dealmate-color-danger-tag-bg': DEALMATE_EXTRA.dangerTagBg,
      '--dealmate-color-danger-tag-text': DEALMATE_EXTRA.dangerTagText,
      '--dealmate-color-ok-tag-bg': DEALMATE_EXTRA.okTagBg,
      '--dealmate-color-ok-tag-text': DEALMATE_EXTRA.okTagText,
      '--dealmate-color-accent-hover': DEALMATE_EXTRA.accentHover,
      '--dealmate-color-page': DEALMATE_EXTRA.page,
      '--dealmate-hatch': DEALMATE_EXTRA.hatch,
      '--dealmate-focus-ring': `2px solid ${theme.colors?.ink?.[9]}`,
      '--dealmate-topbar-height': DEALMATE_LAYOUT.topbarHeight,
      '--dealmate-action-size': DEALMATE_LAYOUT.actionSize,
      '--dealmate-underline-offset': DEALMATE_LAYOUT.underlineOffset,
      '--dealmate-link-underline-thickness': DEALMATE_LAYOUT.linkUnderlineThickness,
      '--dealmate-tab-underline-thickness': DEALMATE_LAYOUT.tabUnderlineThickness,
    },
  };
};
