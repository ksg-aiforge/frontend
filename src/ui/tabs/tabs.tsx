import { Tabs as MantineTabs } from "@mantine/core";
import classes from "./tabs.module.css";

export const TabsTheme = {
  classNames: {
    root: classes.root,
    list: classes.list,
    tab: classes.tab,
    panel: classes.panel
  }
};

export const Tabs = MantineTabs;
