import {
  Combobox,
  ComboboxItem,
  AutocompleteProps as MantineAutocompleteProps,
  ScrollArea,
  useCombobox,
} from '@mantine/core';

import classes from './autocomplete.module.css';
import React, { useEffect, useState } from 'react';
import cx from 'clsx';
import { Input } from '../input';
import { IconArrowDown } from '../assets/icons/icon-arrow-down';

export const AutocompleteTheme = {
  classNames: {
    input: classes.input,
    error: classes.error,
    label: classes.label,
    description: classes.description,
    dropdown: classes.dropdown,
    option: classes.option,
    options: classes.options,
    section: classes.section,
    required: classes.required,
    wrapper: classes.wrapper,
  },
};

export type AutocompleteSize = 'lg' | 'md' | 'sm' | 'xs';

export interface AutocompleteProps
  extends Omit<MantineAutocompleteProps, 'onOptionSubmit'> {
  size?: AutocompleteSize;
  clearable?: boolean;
  data?: ComboboxItem[];
  portalRef?: any;
  onClear?: () => void;
  onOptionSubmit?: (value: string, option: ComboboxItem) => void;
  onlyExistOption?: boolean;
}

export const Autocomplete = React.forwardRef<
  HTMLInputElement,
  AutocompleteProps
>(
  (
    {
      size = 'md',
      classNames,
      inputWrapperOrder = ['label', 'input', 'description', 'error'],
      rightSection,
      clearable,
      data,
      onOptionSubmit,
      onChange,
      portalRef,
      onBlur,
      onFocus,
      onClick,
      description,
      error,
      onClear,
      onlyExistOption,
      ...rest
    },
    ref,
  ) => {
    const [isOpen, setOpen] = useState(false);

    const labelFromValue = data?.find(({ value }) => value === rest?.value)
      ?.label;

    const combobox = useCombobox();
    const [value, setValue] = useState(labelFromValue || rest?.value || '');
    const filteredOptions = data?.filter(
      (item) =>
        item?.label?.toLowerCase()?.includes(value?.toLowerCase()?.trim()),
    );

    const options = filteredOptions?.map(({ value, label }) => (
      <Combobox.Option
        styles={{
          option: {
            fontSize: '13.5px',
          },
        }}
        value={value}
        key={value}
      >
        {label}
      </Combobox.Option>
    ));

    const submitOption = (option: ComboboxItem) => {
      if (option) {
        setValue(option.label);
        onOptionSubmit?.(option.value, option);
      }
      combobox.closeDropdown();
    };

    const clear = () => {
      onChange?.('');
      onClear?.();
      setValue('');
    };

    useEffect(() => {
      labelFromValue && setValue(labelFromValue);
    }, [labelFromValue]);

    return (
      <Combobox
        onOptionSubmit={(optionValue) => {
          const option = data?.find(({ value }) => value === optionValue);
          option && submitOption(option);
        }}
        onOpen={() => setOpen(true)}
        onClose={() => {
          setOpen(false);
        }}
        store={combobox}
      >
        <Combobox.Target>
          <Input
            size={size}
            inputWrapperOrder={inputWrapperOrder}
            ref={ref}
            onChange={(value) => {
              setValue(value);
              onChange?.(value);
              combobox.openDropdown();
              combobox.updateSelectedOptionIndex();
            }}
            onClick={(event) => {
              combobox.openDropdown();
              onClick?.(event);
            }}
            onFocus={(event) => {
              combobox.openDropdown();
              onFocus?.(event);
            }}
            onBlur={(event) => {
              const option = data?.find(
                ({ label }) =>
                  label?.toLowerCase() === event.target.value?.toLowerCase(),
              );
              option && submitOption(option);
              if (onlyExistOption && !option) {
                clear();
              }
              onBlur?.(event);
            }}
            {...(rest as any)}
            description={description ? description : null}
            error={error}
            value={value}
            classNames={{
              input: cx(isOpen && classes.inputActive),
              section: cx(isOpen && classes.iconRotate),
              ...classNames,
            }}
            rightSection={
              <IconArrowDown
                width={16}
                height={16}
                style={{ PointerEvents: 'none' }}
              />
            }
          />
        </Combobox.Target>

        {!!options?.length && (
          <Combobox.Dropdown ref={portalRef}>
            <ScrollArea
              styles={{ thumb: { maxWidth: '3px', marginLeft: '3px' } }}
              mah={250}
            >
              <Combobox.Options mah={250}>{options}</Combobox.Options>
            </ScrollArea>
          </Combobox.Dropdown>
        )}
      </Combobox>
    );
  },
);
