import dayjs from 'dayjs';

// Dealmate: libs/utilities/src/common/formatDate.ts. The original uses the
// `date-format` package ('hh:mm, dd.MM.yyyy'); same output via dayjs.
export const formatDateFromSeconds = (timestamp: any) =>
  timestamp?.seconds?.low
    ? dayjs(new Date(Number(`${timestamp?.seconds?.low}000`))).format(
        'HH:mm, DD.MM.YYYY',
      )
    : '';
