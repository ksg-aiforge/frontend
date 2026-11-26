import type {
  Admission,
  DecisionValue,
  Nmc,
  ScoreCondition,
  Source,
  TenderStatus,
  Tender,
  Vendor,
} from '@/model/tender';

export const ru = {
  demo: {
    notice: 'Демо-данные: часть заявок взята с площадок 26.11.2026, остальные и все оценки придуманы',
    badge: 'демо',
  },
  list: {
    title: 'Заявки',
    empty: 'Ничего не найдено',
    updatedAt: 'Обновлено',
    sourcesFailed: (names: string) => `Не удалось обновить площадки: ${names}. Список может быть неполным`,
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
  card: {
    back: 'Назад к списку',
    notFound: 'Заявка не найдена',
    loading: 'Загрузка…',
    error: 'Не удалось загрузить заявку',
    retry: 'Повторить',
    original: 'Оригинал на площадке',
    listingsTitle: 'Площадки',
    me: 'Менеджер',
    panel: {
      deadline: 'Срок подачи',
      nmc: 'НМЦ',
      decision: 'Решение',
      recommendation: 'Рекомендация',
      status: 'Статус',
      statusChange: 'Сменить статус…',
    },
    decision: {
      go: 'Идём',
      no: 'Нет',
      later: 'Позже',
      reasonLabel: 'Причина решения',
      reasonPlaceholder: 'Коротко: почему так',
      submit: 'Подтвердить',
      cancel: 'Отмена',
      titleGo: 'Идём в закупку',
      titleNo: 'Отказ от закупки',
    },
    tabs: {
      overview: 'Обзор',
      analysis: 'Анализ',
      files: 'Файлы',
      comments: 'Комментарии и решение',
    },
    overview: {
      number: 'Номер',
      lot: 'Лот',
      published: 'Опубликована',
      deadline: 'Срок подачи',
      customer: 'Заказчик',
      inn: 'ИНН',
      region: 'Регион',
      nmc: 'НМЦ',
      vat: 'НДС',
      paymentTerms: 'Условия оплаты',
      vendors: 'Вендоры',
      risks: 'Риски',
      none: '—',
    },
    analysis: {
      admission: 'Допуск',
      score: 'Приоритет',
      scoreConditions: 'Условия приоритета',
      payment: 'Оплата',
      paymentDays: (n: number) => `${n} дн.`,
      paymentBasis: 'Основание',
      contractFormat: 'Формат договора',
      quotePrep: 'Подготовка КП',
      requiredDelivery: 'Срок поставки по закупке',
      offerValidity: 'Срок действия КП',
      days: (n: number) => `${n} дн.`,
      unknown: 'не указано',
      items: 'Позиции',
      itemName: 'Наименование',
      itemQty: 'Кол-во',
      itemMatch: 'Позиция каталога',
      noMatch: 'нет совпадения',
      verdict: { yes: 'да', no: 'нет', unknown: 'неизвестно' },
    },
    files: {
      empty: 'Файлов нет',
      parsed: 'разобрано',
      sizeKb: (n: number) => `${n} КБ`,
      quoteDraft: 'Черновик КП',
      quoteDraftStub: 'Черновик КП ещё не подготовлен',
      quoteTotal: 'Итого',
    },
    comments: {
      history: 'История решений',
      historyEmpty: 'Решений пока нет',
      comments: 'Комментарии',
      commentsEmpty: 'Комментариев пока нет',
      placeholder: 'Добавить комментарий',
      add: 'Добавить',
    },
  },
  comments: {
    title: 'Комментарии',
    close: 'Закрыть',
    placeholder: 'Написать комментарий',
    send: 'Отправить',
    empty: 'Комментариев пока нет',
    loading: 'Загрузка',
    error: 'Не удалось загрузить комментарии',
    openLabel: (n: number) => `Комментарии: ${n}`,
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

export const ADMISSION_CONDITION_LABEL: Record<Admission['conditions'][number]['code'], string> = {
  software_subject: 'Предмет — программное обеспечение',
  nmc_limit: 'НМЦ не выше 1 000 000 ₽',
  simplified_submission: 'Упрощённая подача КП',
  smb_open: 'Открыта не только для МСП',
};

export const PAYMENT_KIND_LABEL: Record<Tender['payment']['kind'], string> = {
  prepay: 'Предоплата',
  postpay: 'Постоплата',
  mixed: 'Смешанная',
  unknown: 'Не указано',
};

export const CONTRACT_FORMAT_LABEL: Record<Tender['contractFormat'], string> = {
  by_invoice: 'По счёту',
  supplier_template: 'Шаблон поставщика',
  customer_template: 'Шаблон заказчика',
  unknown: 'Не указан',
};

export const QUOTE_PREP_LABEL: Record<Tender['quotePrep'], string> = {
  not_started: 'Не начата',
  needs_data: 'Нужны данные',
  draft: 'Черновик',
  final_review: 'Финальная проверка',
};

export const VAT_LABEL: Record<Nmc['vat'], string> = {
  incl: 'включён',
  excl: 'не включён',
  unknown: 'не указан',
};

export const DECISION_LABEL: Record<DecisionValue, string> = {
  go: 'Идём',
  no: 'Нет',
  later: 'Позже',
};
