import { Accordion as MantineAccordion } from '@mantine/core';
import classes from './accordion.module.css';

export const AccordionTheme = {
  classNames: {
    control: classes.control,
    label: classes.label,
    item: classes.item,
    content: classes.content,
    chevron: classes.chevron,
  },
};

export const Accordion = MantineAccordion;
