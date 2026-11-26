import type { ScoreCondition, Source, TenderStatus, Tender, Vendor } from '@/model/tender';

export const ru = {
  list: {
    title: 'Заявки',
    empty: 'Ничего не найдено',
    loading: 'Загрузка…',
    error: 'Не удалось загрузить заявки',
    retry: 'Повторить',
    exportCsv: 'Экспорт CSV',
    resetDemo: 'Сбросить демо-данные',
    mayExtend: 'может сдвинуться',
    nmcUnverifiedTip: 'НМЦ не подтверждена: значение взято из неполных данных площадки',
    vendorMore: (n: number) => `+${n}`,
    daysShort: (n: number) => `${n} дн.`,
    daysOverdue: (n: number) => `−${n} дн.`,
    hoursShort: (n: number) => `${n} ч`,
    tabs: { admitted: 'Допущены', review: 'На проверке', excluded: 'Исключены' },
    counters: {
      newToday: 'Новые сегодня',
      burning: 'Горит ≤ 24 ч',
      finalReview: 'КП на финальной проверке',
    },
    filters: {
      text: 'Поиск по названию, заказчику, номеру',
      source: 'Площадка',
      status: 'Статус',
      vendor: 'Вендор',
      deadlineFrom: 'Срок от',
      deadlineTo: 'Срок до',
      nmcMin: 'НМЦ от',
      nmcMax: 'НМЦ до',
    },
    columns: {
      score: 'Приоритет',
      source: 'Площадка',
      title: 'Номер и название',
      customer: 'Заказчик',
      nmc: 'НМЦ',
      deadline: 'Срок подачи',
      status: 'Статус',
      vendors: 'Вендор',
      risks: 'Риски',
      recommendation: 'Рекомендация',
    },
    scoreNone: '—',
    scoreMarks: { yes: 'да', no: 'нет', unknown: 'нет данных' },
  },
  csv: {
    headers: [
      'Площадка',
      'Номер',
      'Название',
      'Заказчик',
      'НМЦ',
      'Срок подачи',
      'Статус',
      'Балл',
      'Допуск',
      'Причина допуска',
      'Рекомендация',
      'Ссылка',
    ],
  },
} as const;

export const SOURCE_LABEL: Record<Source, string> = {
  tektorg: 'ТЭК-Торг',
  click: 'Click',
  bidzaar: 'Bidzaar',
  rts: 'РТС-тендер',
  mosreg: 'Мосрег',
  sber: 'Сбербанк-АСТ',
  roseltorg: 'Росэлторг',
  fabrikant: 'Фабрикант',
};

export const STATUS_LABEL: Record<TenderStatus, string> = {
  new: 'Новая',
  review: 'На проверке',
  quote_ready: 'КП готово',
  submitted: 'Подана',
  won: 'Выиграна',
  lost: 'Проиграна',
  declined: 'Отклонена',
  archived: 'В архиве',
};

export const VENDOR_LABEL: Record<Vendor, string> = {
  astra_rusbitech: 'Astra / РусБИТех',
  contentai: 'ContentAI',
  cryptopro: 'КриптоПро',
  cyberprotect: 'Киберпротект',
  drweb: 'Dr.Web',
  kaspersky: 'Kaspersky',
  pro32: 'Pro32',
  usergate: 'UserGate',
  yandex: 'Яндекс',
  basalt_spo: 'Базальт СПО',
  positive_technologies: 'Positive Technologies',
  redsoft: 'Ред Софт',
  other: 'Другой',
};

export const RECOMMENDATION_LABEL: Record<Tender['recommendation'], string> = {
  submit: 'Подавать',
  check: 'Проверить',
  skip: 'Пропустить',
};

export const ADMISSION_LABEL: Record<Tender['admission']['state'], string> = {
  admitted: 'Допущена',
  review: 'На проверке',
  excluded: 'Исключена',
};

export const SCORE_CONDITION_LABEL: Record<ScoreCondition['code'], string> = {
  prepayment: 'Предоплата',
  by_invoice: 'Оплата по счёту',
  no_attached_spec: 'Без приложенного ТЗ',
  time_to_submit: 'Успеваем подать',
  time_to_deliver: 'Успеваем поставить',
};
