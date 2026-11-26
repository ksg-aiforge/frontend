import { FC } from 'react';
import {
  Radio as MantineRadio,
  RadioProps as MantineRadioProps,
} from '@mantine/core';
import classes from './radio.module.css';

export const RadioTheme = {
  classNames: {
    body: classes.body,
    radio: classes.radio,
    icon: classes.icon,
    label: classes.label,
  },
};

type RadioProps = MantineRadioProps;

export const Radio: FC<RadioProps> = (props) => {
  return <MantineRadio {...props} />;
};
