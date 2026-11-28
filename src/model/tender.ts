import { z } from 'zod';

export const SOURCES = [
  'tektorg',
  'click',
  'bidzaar',
  'rts',
  'mosreg',
  'sber',
  'roseltorg',
  'fabrikant',
  'b2bcenter',
] as const;
export const SourceSchema = z.enum(SOURCES);
export type Source = z.infer<typeof SourceSchema>;

export const VENDORS = [
  'astra_rusbitech',
  'contentai',
  'cryptopro',
  'cyberprotect',
  'drweb',
  'kaspersky',
  'pro32',
  'usergate',
  'yandex',
  'basalt_spo',
  'positive_technologies',
  'redsoft',
  'other',
] as const;
export const VendorSchema = z.enum(VENDORS);
export type Vendor = z.infer<typeof VendorSchema>;

/** In the order of the filter and of the lifecycle (sorting by status uses this order). */
export const STATUSES = [
  'processing',
  'new',
  'excluded',
  'quote_ready',
  'submitted',
  'won',
  'lost',
  'declined',
] as const;
export const TenderProductStateSchema = z.enum(['found', 'not_found', 'review', 'not_calculated']);
export type TenderProductState = z.infer<typeof TenderProductStateSchema>;

export const TenderStatusSchema = z.enum(STATUSES);
export type TenderStatus = z.infer<typeof TenderStatusSchema>;

export const NmcSchema = z
  .object({
    amountRub: z.number().nullable(),
    state: z.enum(['known', 'absent', 'unverified']),
    vat: z.enum(['incl', 'excl', 'unknown']),
  })
  .refine((n) => n.state !== 'known' || (n.amountRub !== null && n.amountRub > 0), {
    message: 'known НМЦ needs a positive amount',
  })
  .refine((n) => n.state !== 'unverified' || (n.amountRub !== null && n.amountRub > 0), {
    message: 'unverified НМЦ needs a positive amount',
  })
  .refine((n) => n.state !== 'absent' || n.amountRub === null, {
    message: 'absent НМЦ needs a null amount',
  });
export type Nmc = z.infer<typeof NmcSchema>;

export const DecisionValueSchema = z.enum(['go', 'no', 'later']);
export type DecisionValue = z.infer<typeof DecisionValueSchema>;

// `reason` is required for go/no (enforced by the UI) and may be an empty string for later.
export const DecisionSchema = z.object({
  value: DecisionValueSchema,
  reason: z.string(),
  at: z.string(),
  by: z.string(),
});
export type Decision = z.infer<typeof DecisionSchema>;

const VerdictSchema = z.enum(['yes', 'no', 'unknown']);

export const AdmissionSchema = z.object({
  state: z.enum(['admitted', 'excluded', 'review']),
  reason: z.string(),
  conditions: z.array(
    z.object({
      code: z.enum(['software_subject', 'nmc_limit', 'simplified_submission', 'smb_open']),
      verdict: VerdictSchema,
      note: z.string().optional(),
    }),
  ),
});
export type Admission = z.infer<typeof AdmissionSchema>;

export const ScoreConditionSchema = z.object({
  code: z.enum([
    'prepayment',
    'by_invoice',
    'no_attached_spec',
    'time_to_submit',
    'time_to_deliver',
  ]),
  verdict: VerdictSchema,
  note: z.string().optional(),
});
export type ScoreCondition = z.infer<typeof ScoreConditionSchema>;

export const TenderSchema = z.object({
  id: z.string(),
  listings: z
    .array(z.object({ source: SourceSchema, number: z.string(), url: z.string() }))
    .min(1),
  title: z.string(),
  customer: z.object({
    name: z.string(),
    inn: z.string().optional(),
    region: z.string().optional(),
  }),
  nmc: NmcSchema,
  publishedAt: z.string().datetime({ offset: true }),
  deadlineAt: z.string().datetime({ offset: true }),
  deadlineTzVerified: z.boolean(),
  mayExtend: z.boolean(),
  status: TenderStatusSchema,
  /** Derived by the backend: 30 days have passed after the submission deadline (src/domain/archive.ts). */
  archived: z.boolean(),
  decision: DecisionSchema.nullable(),
  admission: AdmissionSchema,
  score: z
    .union([z.literal(0), z.literal(1), z.literal(2), z.literal(3), z.literal(4), z.literal(5)])
    .nullable(),
  scoreConditions: z.array(ScoreConditionSchema),
  scoreExplanation: z.string(),
  payment: z.object({
    kind: z.enum(['prepay', 'postpay', 'mixed', 'unknown']),
    days: z.number().nullable(),
    basis: z.string().optional(),
  }),
  lotNumber: z.string().nullable(),
  offerValidityDays: z.number().nullable(),
  requiredDeliveryDays: z.number().nullable(),
  quotePrep: z.enum(['not_started', 'needs_data', 'draft', 'final_review']),
  recommendation: z.enum(['submit', 'check', 'skip']),
  risks: z.array(z.string()),
  vendors: z.array(VendorSchema),
  paymentTerms: z.string().nullable(),
  contractFormat: z.enum(['by_invoice', 'supplier_template', 'customer_template', 'unknown']),
  hasTechSpec: z.boolean().nullable(),
  smbOnly: z.boolean().nullable(),
  simplifiedSubmission: z.boolean().nullable(),
  /** Number of comments on the card (list column). */
  commentsCount: z.number().int().nonnegative(),
  /** Total of the saved КП in rubles with VAT; null while no КП has been saved. */
  offerRub: z.number().nullable(),
  productState: TenderProductStateSchema.optional(),
  mock: z.boolean().optional(),
});
export type Tender = z.infer<typeof TenderSchema>;

// The list row carries every list field, including scoreConditions for the priority tooltip.
export type TenderSummary = Tender;

export const ItemSchema = z.object({
  name: z.string(),
  qty: z.number(),
  unit: z.string(),
  catalogMatch: z
    .object({ sku: z.string(), name: z.string(), priceRub: z.number() })
    .optional(),
});
export type Item = z.infer<typeof ItemSchema>;

export const FileRefSchema = z.object({
  name: z.string(),
  url: z.string(),
  id: z.string().optional(),
  previewUrl: z.string().optional(),
  originalUrl: z.string().optional(),
  previewState: z.enum(['pending', 'ready', 'unavailable']).optional(),
  sizeBytes: z.number().optional(),
  // Set by the backend when the document text was extracted.
  parsed: z.boolean().optional(),
});
export type FileRef = z.infer<typeof FileRefSchema>;

export const FEED_ENTRY_KINDS = ['comment', 'status_change'] as const;
export type FeedEntryKind = (typeof FEED_ENTRY_KINDS)[number];

/**
 * One entry of a tender's feed (the «Комментарии» tab and the list drawer): a manager's comment or a status change.
 * `text` is the comment; for `status_change` it is the optional comment of the change (may be empty).
 */
export const FeedEntrySchema = z
  .object({
    id: z.string(),
    kind: z.enum(FEED_ENTRY_KINDS),
    authorName: z.string(),
    /** ISO 8601. */
    createdAt: z.string(),
    /** Set once the text was edited. */
    editedAt: z.string().optional(),
    text: z.string(),
    /** `status_change` only. */
    fromStatus: TenderStatusSchema.optional(),
    toStatus: TenderStatusSchema.optional(),
  })
  .refine((e) => e.kind === 'comment' || (e.fromStatus !== undefined && e.toStatus !== undefined), {
    message: 'status_change needs fromStatus and toStatus',
  });
export type FeedEntry = z.infer<typeof FeedEntrySchema>;
/** Old name of the feed entry type; the feed holds more than comments now. */
export type Comment = FeedEntry;

export const VAT_RATES = [0, 22] as const;
export const VatRateSchema = z.union([z.literal(0), z.literal(22)]);
export type VatRate = z.infer<typeof VatRateSchema>;

export const ProposalRowSchema = z.object({
  id: z.string(),
  sku: z.string(),
  name: z.string(),
  qty: z.number(),
  /** Unit price in rubles, VAT included. */
  priceRub: z.number(),
  vatRate: VatRateSchema,
  /** Read-only hints from the backend (absent from an old one): the customer's terms of this row were not checked against the catalogue. Never sent back on save. */
  manualCheck: z.boolean().optional(),
  manualCheckNote: z.string().nullable().optional(),
});
export type ProposalRow = z.infer<typeof ProposalRowSchema>;

export const ProposalDraftSchema = z.object({
  rows: z.array(ProposalRowSchema),
  payment: z.enum(['prepay', 'postpay']).nullable(),
  deliveryDate: z.string().nullable(),
  validUntil: z.string().nullable(),
});
export type ProposalDraft = z.infer<typeof ProposalDraftSchema>;

export const SavedProposalSchema = ProposalDraftSchema.extend({
  savedAt: z.string().datetime({ offset: true }),
});
export type SavedProposal = z.infer<typeof SavedProposalSchema>;

/** `system` is built by the backend from the tender items; `saved` is what the manager stored. */
export const ProposalSchema = z.object({
  system: ProposalDraftSchema,
  saved: SavedProposalSchema.nullable(),
});
export type Proposal = z.infer<typeof ProposalSchema>;

export const CatalogItemSchema = z.object({
  sku: z.string(),
  name: z.string(),
  priceRub: z.number(),
  vatRate: VatRateSchema,
});
export type CatalogItem = z.infer<typeof CatalogItemSchema>;

export const TenderDetailSchema = TenderSchema.extend({
  items: z.array(ItemSchema),
  files: z.array(FileRefSchema),
  comments: z.array(FeedEntrySchema),
  decisionHistory: z.array(DecisionSchema),
  proposal: ProposalSchema,
});
export type TenderDetail = z.infer<typeof TenderDetailSchema>;

export function normalizeNmc(raw: {
  amountRub: number | null;
  state?: Nmc['state'];
  vat?: Nmc['vat'];
}): Nmc {
  const vat = raw.vat ?? 'unknown';
  // A marketplace 0 means "no price"; an inconsistent absent+amount is forced to absent.
  if (raw.amountRub === null || raw.amountRub <= 0 || raw.state === 'absent') {
    return { amountRub: null, state: 'absent', vat };
  }
  return { amountRub: raw.amountRub, state: raw.state ?? 'known', vat };
}
