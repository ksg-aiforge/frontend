import type { CSSProperties, MantineThemeOverride } from '@mantine/core';
import { DEALMATE_COLORS, DEALMATE_SHADOWS, LEGACY_COLORS, NEUTRALS } from './tokens';
import { SwitchTheme } from '../switch/switch';
import { CheckboxTheme } from '../checkbox/checkbox';
import { RadioTheme } from '../radio/radio';
import { PopoverTheme } from '../popover/popover';
import { ModalTheme } from '../modal';
import { MenuTheme } from '../menu';
import { InputTheme } from '../input/input';
import { ButtonTheme } from '../button';
import { TooltipTheme } from '../tooltip/tooltip';
import { SelectTheme } from '../select';
import { AutocompleteTheme } from '../autocomplete';
import { TextAreaTheme } from '../text-area';
import { TabsTheme } from '../tabs';
import { SegmentedControlTheme } from '../segmented-control/segmented-control';
import { AccordionTheme } from '../accordion';
import { NumberInputTheme } from '../number-input';
import { DatePickerInputTheme } from '../date-picker-input';
import { DropzoneTheme } from '../dropzone';
import {
  NotificationTheme,
  NotificationsTheme,
} from '../notification/notification';
import { MultiSelectCheckboxTheme } from '../multi-select-checkbox';
import { HoverCardTheme } from '../hover-card';
import { TagsInputTheme } from '../tags-input';

// Deviation from Dealmate: Onest comes from @fontsource-variable/onest (family
// 'Onest Variable'), not from self-hosted /assets/fonts files, so it ships in the bundle.
const ONEST_FONT_STACK = "'Onest Variable', Onest, system-ui, sans-serif";

export const AVAILABLE_TEXT_SIZES = ['s', 'm', 'm2', 'l', 'xl'] as const;
export const AVAILABLE_TITLE_ORDERS = [0, 1, 2, 3, 4, 5, 6] as const;

export type TextSize = (typeof AVAILABLE_TEXT_SIZES)[number];
export type TitleOrder = (typeof AVAILABLE_TITLE_ORDERS)[number];

export type ButtonSpace = 'lg' | 'md' | 'sm' | 'xs';

export const theme: MantineThemeOverride & {
  other: {
    lineHeights: Record<TextSize, string>;
    'Elevate-1': CSSProperties;
    'Elevate-2': CSSProperties;
    'Elevate-3': CSSProperties;
    overlay: string;
    h0: CSSProperties;
    buttonSpace: Record<ButtonSpace, string>;
    buttonSpaceWithIcon: Record<ButtonSpace, string>;
    onlyIconSpace: Record<ButtonSpace, string>;
  };
} = {
  white: '#FFFFFF',
  black: '#000000',
  colors: {
    ...NEUTRALS,
    ...DEALMATE_COLORS,
    // Старые наборы исходного продукта (`blue`, `red`, `orange`, `green`, `yellow`, `cyan`):
    // имена живут в коде и в ответах BFF, значения собраны из токенов в tokens.ts (спека §8.3).
    ...LEGACY_COLORS,
  },
  primaryColor: 'accent',
  primaryShade: 5,
  fontFamily: ONEST_FONT_STACK,
  fontFamilyMonospace: "'JetBrains Mono', ui-monospace, monospace",
  fontSizes: { s: '12px', m: '13.5px', m2: '13.5px', l: '14.5px', xl: '17px' },
  radius: { xl: '20px', lg: '16px', md: '14px', sm: '10px', xs: '5px' },
  defaultRadius: 'sm',
  other: {
    radioIconWidth: { lg: '12px', md: '10px', sm: '8px', xs: '6px' },
    lineHeights: { s: '16px', m: '20px', m2: '20px', l: '20px', xl: '22px' },
    'Elevate-1': { boxShadow: DEALMATE_SHADOWS.popover, backdropFilter: 'none' },
    'Elevate-2': { boxShadow: DEALMATE_SHADOWS.modal },
    'Elevate-3': { boxShadow: DEALMATE_SHADOWS.popover },
    'Elevate-Hover': { boxShadow: DEALMATE_SHADOWS.popover },
    'Drop-shadow': { boxShadow: DEALMATE_SHADOWS.modal },
    overlay: DEALMATE_SHADOWS.overlay,
    h0: { fontSize: '40px', lineHeight: '44px' },
    buttonSpace: { lg: '12px 24px', md: '10px 20px', sm: '8px 16px', xs: '6px 12px' },
    buttonSpaceWithIcon: { lg: '12px 24px 12px 18px', md: '10px 20px 10px 14px', sm: '8px 16px 8px 12px', xs: '6px 12px 6px 8px' },
    onlyIconSpace: { lg: '12px', md: '10px', sm: '8px', xs: '6px' },
  },
  headings: {
    fontFamily: ONEST_FONT_STACK,
    fontWeight: '600',
    sizes: {
      h1: { fontSize: '40px', lineHeight: '44px' },
      h2: { fontSize: '32px', lineHeight: '36px' },
      h3: { fontSize: '24px', lineHeight: '28px' },
      h4: { fontSize: '20px', lineHeight: '24px' },
      h5: { fontSize: '17px', lineHeight: '22px' },
      h6: { fontSize: '14.5px', lineHeight: '20px' },
    },
  },
  components: {
    Autocomplete: AutocompleteTheme,
    Switch: SwitchTheme,
    Checkbox: CheckboxTheme,
    Radio: RadioTheme,
    Popover: PopoverTheme,
    Modal: ModalTheme,
    Tooltip: TooltipTheme,
    Menu: MenuTheme,
    TextInput: InputTheme,
    Button: ButtonTheme,
    Select: SelectTheme,
    Textarea: TextAreaTheme,
    Tabs: TabsTheme,
    SegmentedControl: SegmentedControlTheme,
    Accordion: AccordionTheme,
    NumberInput: NumberInputTheme,
    DatePickerInput: DatePickerInputTheme,
    Dropzone: DropzoneTheme,
    Notification: NotificationTheme,
    Notifications: NotificationsTheme,
    Combobox: MultiSelectCheckboxTheme,
    PasswordInput: InputTheme,
    HoverCard: HoverCardTheme,
    TagsInput: TagsInputTheme,
    // DatePicker: DatePickerTheme,
  },
};
