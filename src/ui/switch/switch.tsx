import {
  Switch as MantineSwitch,
  MantineTheme,
  SwitchProps,
} from '@mantine/core';

import classes from './switch.module.css';

export const SwitchTheme = {
  classNames: {
    body: classes.body,
    track: classes.track,
    label: classes.label,
    thumb: classes.thumb,
  },
  vars: (theme: MantineTheme, props: SwitchProps) => {
    if (props.size === 'md') {
      return {
        root: {
          '--switch-width': '40px',
          '--switch-thumb-size': '18px',
        },
      };
    }

    // sm — размер концепции (§8.1, §9.3): трек 26×15 радиус 8, бегунок 11. Это же умолчание Mantine.
    if (!props.size || props.size === 'sm') {
      return {
        root: {
          '--switch-width': '26px',
          '--switch-height': '15px',
          '--switch-thumb-size': '11px',
          '--switch-radius': '8px',
        },
      };
    }

    return { root: {} };
  },
};

export const Switch: React.FC<SwitchProps> = (props) => {
  return <MantineSwitch {...props} />;
};
