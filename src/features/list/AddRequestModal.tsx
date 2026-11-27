import { useState } from 'react';
import { Flex } from '@mantine/core';
import { useForm } from '@mantine/form';
import { isHttpUrl } from '@/domain/url';
import { ru, VENDOR_LABEL } from '@/i18n/ru';
import { VENDORS } from '@/model/tender';
import { IconCalendar } from '@/ui/assets/icons';
import { Button } from '@/ui/button';
import { DatePickerInput } from '@/ui/date-picker-input';
import { Dropzone } from '@/ui/dropzone';
import { Input } from '@/ui/input';
import { Modal } from '@/ui/modal';
import { useNotifications } from '@/ui/notification';
import { Select } from '@/ui/select';
import classes from './list.module.css';

const m = ru.list.modal;
const VENDOR_OPTIONS = VENDORS.map((v) => ({ value: v, label: VENDOR_LABEL[v] }));

type Values = { url: string; number: string; vendor: string | null; customer: string; deadline: string | null };
const INITIAL: Values = { url: '', number: '', vendor: null, customer: '', deadline: null };

/**
 * «Добавить заявку» (shell and grid of Dealmate `SelectionAddModal`). A mock: «Сохранить» validates, closes and shows a
 * notification; nothing is uploaded and no row is created.
 */
export function AddRequestModal({ opened, onClose }: { opened: boolean; onClose: () => void }) {
  const { showNotification } = useNotifications();
  // Remounts the dropzone, which keeps its own file, when the modal is closed.
  const [dropzoneKey, setDropzoneKey] = useState(0);
  const form = useForm<Values>({
    initialValues: INITIAL,
    validate: {
      url: (v) => (!v.trim() ? m.errors.url : isHttpUrl(v.trim()) ? null : m.errors.urlInvalid),
      number: (v) => (v.trim() ? null : m.errors.number),
      vendor: (v) => (v ? null : m.errors.vendor),
      customer: (v) => (v.trim() ? null : m.errors.customer),
      deadline: (v) => (v ? null : m.errors.deadline),
    },
  });

  const handleClose = () => {
    form.reset();
    setDropzoneKey((k) => k + 1);
    onClose();
  };

  return (
    <Modal title={m.title} opened={opened} onClose={handleClose} closeOnClickOutside={false} centered size={680}>
      <form
        noValidate
        onSubmit={form.onSubmit(() => {
          showNotification({ type: 'success', message: m.saved });
          handleClose();
        })}
      >
        <Flex gap={22} direction="column">
          <div className={classes.modalGrid}>
            <Input
              className={classes.modalFull}
              size="lg"
              label={m.url}
              placeholder={m.urlPlaceholder}
              withAsterisk
              clearable
              {...form.getInputProps('url')}
            />
            <Input
              size="lg"
              label={m.number}
              placeholder={m.numberPlaceholder}
              withAsterisk
              clearable
              {...form.getInputProps('number')}
            />
            <Select
              size="lg"
              label={m.vendor}
              placeholder={m.vendorPlaceholder}
              withAsterisk
              data={VENDOR_OPTIONS}
              allowDeselect={false}
              {...form.getInputProps('vendor')}
            />
            <Input size="lg" label={m.customer} withAsterisk clearable {...form.getInputProps('customer')} />
            <DatePickerInput
              size="sm"
              classNames={{ input: classes.dateInput }}
              label={m.deadline}
              placeholder={m.deadlinePlaceholder}
              valueFormat="DD.MM.YYYY"
              withAsterisk
              clearable
              rightSection={<IconCalendar />}
              {...form.getInputProps('deadline')}
            />
            <div className={classes.modalFull}>
              <Dropzone
                key={dropzoneKey}
                variant="area"
                description="PDF, DOCX, XLSX, ZIP — до 25 МБ"
                // Mock: the file is only previewed, never uploaded.
                onDrop={() => undefined}
              />
            </div>
          </div>
          {/* «Отменить» left, «Сохранить» right, DOM order = visual order (Dealmate's row-reverse gives the same picture). */}
          <Flex gap={12} justify="flex-end" className={classes.modalFooter}>
            <Button onClick={handleClose} kind="secondary">
              {m.cancel}
            </Button>
            <Button type="submit">{m.save}</Button>
          </Flex>
        </Flex>
      </form>
    </Modal>
  );
}
