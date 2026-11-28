import { zodToJsonSchema } from 'zod-to-json-schema';
import { TenderDetailSchema, TenderSchema } from './tender';

export type FieldMeta = {
  required: boolean;
  /** raw: marketplace/document fact; computed: backend-owned derived value; ui: entered by a user. */
  origin: 'raw' | 'computed' | 'ui';
  /** Marketplace field or document the value comes from. */
  sources: string;
  note?: string;
};

type M = FieldMeta;
const raw = (sources: string, note?: string, required = true): M => ({ required, origin: 'raw', sources, ...(note ? { note } : {}) });
const computed = (sources: string, note?: string, required = true): M => ({ required, origin: 'computed', sources, ...(note ? { note } : {}) });
const ui = (sources: string, note?: string, required = true): M => ({ required, origin: 'ui', sources, ...(note ? { note } : {}) });

const BACKEND = 'Считает бэкенд (procurement-robot-spec.md, разделы 3–5)';

/** Fields of one КП (`proposal.system` is built by the backend, `proposal.saved` is stored from the manager's form). */
function proposalMeta(part: 'system' | 'saved'): Record<string, FieldMeta> {
  const make = part === 'system' ? computed : ui;
  const src = part === 'system' ? 'Система: позиции закупки, подобранные по каталогу' : 'Форма КП менеджера';
  const req = part === 'system';
  const k = (f: string) => `proposal.${part}.${f}`;
  return {
    [k('rows[].id')]: make(src, 'Идентификатор строки, уникален внутри КП.', req),
    [k('rows[].sku')]: make(src, 'Артикул каталога; пустая строка у строки, введённой вручную.', req),
    [k('rows[].name')]: make(src, 'Наименование строки КП.', req),
    [k('rows[].qty')]: make(src, 'Количество, больше нуля для сохранения.', req),
    [k('rows[].priceRub')]: make(src, 'Цена за единицу, ₽, **с НДС**; больше нуля для сохранения.', req),
    [k('rows[].vatRate')]: make(src, 'Ставка НДС строки, %: всегда 22 (поле оставлено для совместимости; клиент его не читает, НДС считает по 22 % для каждой строки). НДС строки = сумма / 1,22 × 0,22, округление до копеек по строке.', req),
    [k('rows[].manualCheck')]: make(src, 'true: у строки есть условия заказчика, не проверенные по каталогу, менеджер проверяет её вручную до отправки КП. Поле только для чтения: клиент не отправляет его при сохранении. Старый бэкенд не присылает поле (клиент считает его false).', false),
    [k('rows[].manualCheckNote')]: make(src, 'Пояснение к manualCheck: что именно проверить; null или отсутствует, если пояснения нет. Только для чтения, при сохранении не отправляется.', false),
    [k('payment')]: make(src, 'prepay, postpay или null; для сохранения обязательна.', req),
    [k('deliveryDate')]: make(src, 'Дата поставки (YYYY-MM-DD) или null; для сохранения обязательна.', req),
    [k('validUntil')]: make(src, 'Срок действия предложения до (YYYY-MM-DD) или null; для сохранения обязателен.', req),
  };
}

/** Keyed by dotted path: `nmc.amountRub`, `items[].name`. */
export const contractMeta: Record<string, FieldMeta> = {
  id: raw('Внутренний идентификатор записи (бэкенд)', 'Стабильный, один на закупку или на лот; не номер площадки.'),
  'listings[].source': raw('Площадка-источник', 'Одна из: tektorg, click, bidzaar, rts, mosreg, sber, roseltorg, fabrikant, b2bcenter.'),
  'listings[].number': raw('Исходный номер: TEKTORG `procedures` (номер процедуры), Mosreg номер торгов, Click номер запроса, Сбер Б2Б номер заявки, Bidzaar номер процедуры, РТС номер извещения', 'Вместе с `source` задаёт дубли: одна запись на площадку и номер.'),
  'listings[].url': raw('Прямая ссылка на процедуру на площадке', 'Для РТС через B2B-Center хранится исходная ссылка РТС.'),
  title: raw('Название процедуры: TEKTORG название процедуры, Click `name`, Bidzaar название, Mosreg `tradeName`'),
  'customer.name': raw('Заказчик: наименование организатора процедуры'),
  'customer.inn': raw('ИНН заказчика из карточки', 'Нет в публичной карточке — поле отсутствует.', false),
  'customer.region': raw('Регион заказчика из карточки', undefined, false),
  'nmc.amountRub': raw('НМЦ: TEKTORG `startPrice`, Click цена запроса, Сбер Б2Б начальная цена, Mosreg начальная цена', 'null при `state` = absent; число строго больше нуля при `known` и `unverified`. Ноль площадки никогда не отдаётся: это absent. JSON Schema правило «known ⇒ > 0» выразить не может, его обеспечивает бэкенд (см. раздел 7 контракта).'),
  'nmc.state': computed('TEKTORG `startPrice=0` без `startPriceUndefined`; Sber `without_start_price`; Mosreg `IsInitialPriceDefined`', 'known — площадка подтвердила положительную цену; absent — цены нет или она нулевая (в том числе TEKTORG `startPrice=0` без `startPriceUndefined`: отдаётся absent с `amountRub: null`); unverified — положительная цена есть, но площадка её не подтверждает. Для absent и unverified `nmc_limit` = unknown.'),
  'nmc.vat': raw('Признак НДС в карточке или документах', 'incl — цена с НДС; excl — без НДС; unknown — не указано.'),
  publishedAt: raw('Дата публикации: Bidzaar дата создания, TEKTORG `startDate`, Click дата публикации', 'ISO 8601 со смещением (рекомендуется UTC, `Z`). Площадка не дала дату — поле заполняется временем обнаружения роботом.'),
  deadlineAt: raw('Срок подачи: Bidzaar «Прием предложений до», Click «Срок приема предложений», TEKTORG «Дата окончания приема заявок», Mosreg дата окончания приёма', 'ISO 8601 со смещением (рекомендуется UTC, `Z`). Часовой пояс площадки учитывается в смещении; если пояс не определён, см. `deadlineTzVerified`.'),
  deadlineTzVerified: computed('Часовой пояс срока определён по площадке или карточке', 'false — пояс угадан или не известен; тогда `time_to_submit` = unknown.'),
  mayExtend: raw('Признак возможного продления приёма: Mosreg `LastModificationDate`, текст карточки', 'Срок может быть автоматически продлён; показывается риском.'),
  status: ui('Статус работы с закупкой: `processing` ставит только система, остальные меняет менеджер', 'Одно из: processing (закупка есть, идёт анализ LLM или формирование КП; **только система**, вручную не выбирается), new (после обработки LLM), excluded (человек решил, что закупка не подходит по критериям отбора), quote_ready (КП готово), submitted (подана), won (выиграна), lost (проиграна), declined (отклонена: с закупкой что-то не так или она не подошла по требованиям). Старые `review` и `archived` отменены. Переходы — раздел «Решение и статус». quote_ready только при наличии сохранённого КП.'),
  archived: computed('Срок подачи (`deadlineAt`) и часы сервера', 'true, если после срока подачи прошло 30 суток и больше (`now − deadlineAt ≥ 30 дней`); не статус и не хранится. По умолчанию список такие закупки скрывает, флажок «Архив» (`includeArchived`) их показывает.'),
  'decision.value': ui('Решение менеджера', 'go, no или later; null у всего объекта `decision`, пока решения нет.', false),
  'decision.reason': ui('Причина решения от менеджера', 'Обязательна для go и no; для later может быть пустой строкой.', false),
  'decision.at': ui('Время решения (ISO 8601 со смещением, UTC `Z` предпочтителен; ставит сервер)', undefined, false),
  'decision.by': ui('Пользователь из сессии', 'Сервер берёт автора из сессии, не из тела запроса.', false),
  'admission.state': computed(BACKEND, 'admitted — все четыре условия подтверждены; excluded — хотя бы одно нарушено или процедура закрыта; review — нарушений нет, данных мало.'),
  'admission.reason': computed(BACKEND, 'Причина итога допуска простым текстом.'),
  'admission.conditions[].code': computed(BACKEND, 'software_subject, nmc_limit (≤ 1 000 000 ₽ включительно), simplified_submission, smb_open.'),
  'admission.conditions[].verdict': computed(BACKEND, 'yes, no или unknown.'),
  'admission.conditions[].note': computed(BACKEND, 'Пояснение вердикта со ссылкой на найденный факт.', false),
  score: computed(BACKEND, 'Целое 0–5: число подтверждённых «да» из пяти условий; null, если допуск не `admitted`. Прежняя шкала 0–100 отменена.'),
  'scoreConditions[].code': computed(BACKEND, 'prepayment, by_invoice, no_attached_spec, time_to_submit, time_to_deliver. Всегда пять элементов.'),
  'scoreConditions[].verdict': computed(BACKEND, 'yes, no или unknown; неизвестное остаётся видимым.'),
  'scoreConditions[].note': computed(BACKEND, 'Причина вердикта.', false),
  scoreExplanation: computed(BACKEND, 'Готовая строка вида «4/5. Постоплата 14 дней. Подача завтра в 13:00 МСК, …». Для не допущенных — «Балл не считается. <причина>».'),
  'payment.kind': raw('Условия оплаты из карточки и документов', 'prepay, postpay, mixed, unknown.'),
  'payment.days': raw('Срок оплаты или отсрочка в днях', 'null, если не указан. Влияет на порядок очереди (≤ 7 дней или больше).'),
  'payment.basis': raw('Основание срока оплаты (например «7 рабочих дней»)', undefined, false),
  lotNumber: raw('Номер лота при отдельной подаче', 'null — закупка без лотов. Если площадка принимает ответы по лотам отдельно, каждый лот это отдельная запись со своим `id`, допуском и КП.'),
  offerValidityDays: raw('Минимальный срок действия КП из документов', 'null, если не указан.'),
  requiredDeliveryDays: raw('Требуемый срок поставки из документов', 'null, если не указан.'),
  quotePrep: computed('Готовность черновика КП (подбор по store.softline.ru)', 'not_started, needs_data, draft, final_review. final_review — все позиции и условия подтверждены.'),
  recommendation: computed(BACKEND, 'submit, check или skip. Подсказка менеджеру; решение принимает человек.'),
  risks: computed(BACKEND, 'Список готовых фраз-рисков (сжатый срок, неподтверждённый пояс, НМЦ не указана, отсрочка > 7 дней, вложенное ТЗ и т. п.).'),
  vendors: computed('Вендоры, распознанные в названии, позициях и документах', 'Массив значений из справочника; неизвестный вендор — `other`. Список ключевых вендоров открытый.'),
  paymentTerms: raw('Дословные условия оплаты из карточки', 'null, если не найдены.'),
  contractFormat: raw('Формат договора по документам', 'by_invoice, supplier_template, customer_template, unknown.'),
  hasTechSpec: computed('Публичные вложения закупки', 'true — ТЗ приложено; false — подтверждено отсутствие; null — документы недоступны или не проверены (это не «нет ТЗ»).'),
  smbOnly: raw('Ограничение по МСП: Mosreg `IsSmp`, Click `requirements.smallBusiness`', 'true — только МСП; false — открыто; null — выяснить не удалось.'),
  simplifiedSubmission: computed('Состав заявки по карточке и документам', 'true — достаточно КП с ценой и сроком; false — аукцион, конкурс, доп. документы или обеспечение; null — не определено.'),
  commentsCount: computed('Число сохранённых комментариев (бэкенд)', 'Целое ≥ 0. В гибридном интерфейсе к серверному числу добавляются локальные записи ленты. Показывается в списке и на вкладке «Комментарии».'),
  productState: computed('Подбор позиций по каталогу', 'Отсутствующее значение отображается как «Не рассчитан».', false),
  offerRub: computed('Сумма сохранённого КП (`proposal.saved`) с НДС, ₽', 'null, пока КП не сохранено. Колонка «ЦКП» (цена из КП) в списке.'),
  mock: raw('Только прототип: помечает демонстрационные записи', 'Бэкенд поле не отдаёт.', false),
  'items[].name': raw('Название позиции из карточки, спецификации или вложений'),
  'items[].qty': raw('Количество позиции'),
  'items[].unit': raw('Единица измерения'),
  'items[].catalogMatch.sku': computed('Подбор по публичному каталогу store.softline.ru (раздел 6 спеки)', 'Артикул подобранного товара.', false),
  'items[].catalogMatch.name': computed('Каталог store.softline.ru', 'Название товара в каталоге.', false),
  'items[].catalogMatch.priceRub': computed('Витрина store.softline.ru', 'Цена за единицу на момент проверки.', false),
  'files[].name': raw('Название вложения в карточке'),
  'files[].url': raw('Ссылка на документ на площадке'),
  'files[].id': computed('Бэкенд, ключ вложения', 'Стабильный идентификатор для выбора файла.', false),
  'files[].previewUrl': computed('Бэкенд, PDF текущей версии', 'Файловый маршрут на домене приложения.', false),
  'files[].originalUrl': computed('Бэкенд, сохранённый оригинал', undefined, false),
  'files[].previewState': computed('Бэкенд, состояние подготовки PDF', undefined, false),
  'files[].sizeBytes': raw('Размер вложения', undefined, false),
  'files[].parsed': computed('Бэкенд после извлечения текста документа', 'true — текст извлечён и учтён в анализе. Ставит бэкенд.', false),
  'comments[].id': ui('Идентификатор записи ленты (сервер)'),
  'comments[].kind': ui('Вид записи ленты', '`comment` — комментарий менеджера; `status_change` — смена статуса (её пишет сервер при `setStatus` и при системных сменах).'),
  'comments[].authorName': ui('Пользователь из сессии; для системных записей «Система»', 'Клиент сейчас жёстко передаёт «Менеджер» (константа `CURRENT_USER` в `src/domain/author.ts`); сервер должен брать автора из сессии. «Изменить» и «Удалить» клиент показывает только у записей этого автора.'),
  'comments[].createdAt': ui('Время записи (ISO 8601 со смещением, UTC `Z` предпочтителен; ставит сервер)'),
  'comments[].editedAt': ui('Время последней правки текста (ISO 8601; ставит сервер)', 'Нет, пока текст не правили. Клиент показывает «изменено».', false),
  'comments[].text': ui('Текст комментария; у `status_change` — необязательный комментарий к смене', 'У `comment` пустой после обрезки пробелов — ошибка 400. У `status_change` может быть пустым: запись создаётся и без комментария.'),
  'comments[].fromStatus': ui('Прежний статус (только `status_change`)', 'Обязателен у `status_change`, у `comment` отсутствует.', false),
  'comments[].toStatus': ui('Новый статус (только `status_change`)', 'Обязателен у `status_change`, у `comment` отсутствует.', false),
  'decisionHistory[].value': ui('История решений, элемент как в `decision`'),
  'decisionHistory[].reason': ui('То же, причина'),
  'decisionHistory[].at': ui('То же, время'),
  'decisionHistory[].by': ui('То же, автор'),
  ...proposalMeta('system'),
  ...proposalMeta('saved'),
  'proposal.saved.savedAt': ui('Время сохранения КП (ISO 8601 со смещением, UTC `Z` предпочтителен; ставит сервер)', 'Присутствует только внутри `proposal.saved`; сам `saved` = null, пока менеджер не сохранял КП.', false),
};

type JsonSchemaNode = {
  type?: string | string[];
  properties?: Record<string, JsonSchemaNode>;
  items?: JsonSchemaNode;
  anyOf?: JsonSchemaNode[];
  required?: string[];
  enum?: unknown[];
  minimum?: number;
  exclusiveMinimum?: number;
};

const objectOf = (n: JsonSchemaNode): JsonSchemaNode | undefined =>
  n.properties ? n : n.anyOf?.find((m) => m.properties);

const arrayOf = (n: JsonSchemaNode): JsonSchemaNode | undefined =>
  n.items ? n : n.anyOf?.find((m) => m.items);

/** Leaf paths of a JSON Schema: objects and arrays of objects are expanded, the rest are leaves. */
export function schemaPaths(node: JsonSchemaNode, prefix = ''): string[] {
  const obj = objectOf(node);
  if (obj?.properties) {
    return Object.entries(obj.properties).flatMap(([k, v]) =>
      schemaPaths(v, prefix ? `${prefix}.${k}` : k),
    );
  }
  const arr = arrayOf(node);
  if (arr?.items && objectOf(arr.items)) return schemaPaths(arr.items, `${prefix}[]`);
  return [prefix];
}

// Loosely typed on purpose: the generic signature hits TS2589 against zod 3.25 object types.
const toJsonSchema = zodToJsonSchema as unknown as (schema: unknown, options: object) => unknown;
const opts = { $refStrategy: 'none' as const, target: 'jsonSchema7' as const };
export const buildListSchema = () => toJsonSchema(TenderSchema, opts) as JsonSchemaNode;
export const buildDetailSchema = () => toJsonSchema(TenderDetailSchema, opts) as JsonSchemaNode;

/**
 * Required-ness per leaf path: a path is required iff every ancestor key is listed in `required`
 * and no ancestor is nullable (a null object has no children).
 */
export function schemaRequired(node: JsonSchemaNode, prefix = '', parentRequired = true): Record<string, boolean> {
  const obj = objectOf(node);
  if (obj?.properties) {
    const nullable = !!node.anyOf?.some((m) => m.type === 'null');
    const here = parentRequired && !nullable;
    const out: Record<string, boolean> = {};
    for (const [k, v] of Object.entries(obj.properties)) {
      Object.assign(
        out,
        schemaRequired(v, prefix ? `${prefix}.${k}` : k, here && (obj.required ?? []).includes(k)),
      );
    }
    return out;
  }
  const arr = arrayOf(node);
  if (arr?.items && objectOf(arr.items)) return schemaRequired(arr.items, `${prefix}[]`, parentRequired);
  return { [prefix]: parentRequired };
}
