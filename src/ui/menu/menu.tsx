import { Menu as MantineMenu } from '@mantine/core';
import classes from './menu.module.css';

export const MenuTheme = {
  classNames: {
    dropdown: classes.dropdown,
    item: classes.item,
    itemSection: classes.itemSection,
    divider: classes.divider,
    label: classes.label,
  },
};

export const Menu = MantineMenu;
