import { createTheme } from '@mantine/core';

const FONT_FAMILY = "'Onest Variable', Onest, system-ui, sans-serif";

export const theme = createTheme({
  fontFamily: FONT_FAMILY,
  headings: { fontFamily: FONT_FAMILY, fontWeight: '600' },
  fontSizes: { xs: '12px', sm: '13.5px', md: '14.5px', lg: '17px', xl: '20px' },
  black: '#13140f',
  defaultRadius: 'sm',
  radius: { xs: '5px', sm: '10px', md: '14px', lg: '16px', xl: '20px' },
  other: {
    actionSize: '36px',
    rowHeight: '46px',
    headerHeight: '36px',
    priorityTag: {
      high: { bg: '#fceeeb', text: '#b3473a' },
      medium: { bg: '#fdf4dc', text: '#98680a' },
      low: { bg: '#eaf4e4', text: '#3e7d34' },
      pending: { bg: '#efefeb', text: '#5a5d54' },
    },
  },
  components: {
    Tabs: {
      styles: {
        list: { gap: 4, flexWrap: 'nowrap' },
        tab: {
          fontWeight: 700,
          borderBottom: 'var(--tab-underline-thickness) solid transparent',
          borderRadius: 0,
        },
      },
    },
    Anchor: {
      defaultProps: { underline: 'always' },
      styles: {
        root: {
          textDecorationThickness: 'var(--link-underline-thickness)',
          textUnderlineOffset: 'var(--underline-offset)',
        },
      },
    },
  },
});
