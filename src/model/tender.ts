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

export const STATUSES = [
  'new',
  'review',
  'quote_ready',
  'submitted',
  'won',
  'lost',
  'declined',
  'archived',
] as const;
export const TenderStatusSchema = z.enum(STATUSES);
export type TenderStatus = z.infer<typeof TenderStatusSchema>;

export const PRIORITIES = ['high', 'medium', 'low', 'pending'] as const;
export const PrioritySchema = z.enum(PRIORITIES);
export type Priority = z.infer<typeof PrioritySchema>;

export const NmcSchema = z.object({
  amountRub: z.number().nullable(),
  state: z.enum(['known', 'absent', 'unverified']),
  vat: z.enum(['incl', 'excl', 'unknown']),
});
export type Nmc = z.infer<typeof NmcSchema>;

export const DecisionValueSchema = z.enum(['go', 'no', 'later']);
export type DecisionValue = z.infer<typeof DecisionValueSchema>;

export const DecisionSchema = z.object({
  value: DecisionValueSchema,
  reason: z.string(),
  at: z.string(),
  by: z.string(),
});
export type Decision = z.infer<typeof DecisionSchema>;

export const ScoreFactorSchema = z.object({
  code: z.enum([
    'nmc_limit',
    'simplified_submission',
    'not_smb_only',
    'vendor_match',
    'tech_spec',
    'payment_terms',
  ]),
  label: z.string(),
  passed: z.boolean().nullable(),
  note: z.string().optional(),
});
export type ScoreFactor = z.infer<typeof ScoreFactorSchema>;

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
  publishedAt: z.string(),
  deadlineAt: z.string(),
  deadlineTzVerified: z.boolean(),
  mayExtend: z.boolean(),
  status: TenderStatusSchema,
  decision: DecisionSchema.nullable(),
  score: z.number().min(0).max(100).nullable(),
  scoreFactors: z.array(ScoreFactorSchema),
  priority: PrioritySchema,
  recommendation: z.enum(['submit', 'check', 'skip']),
  risks: z.array(z.string()),
  vendors: z.array(VendorSchema),
  paymentTerms: z.string().nullable(),
  contractFormat: z.enum(['none', 'supplier', 'customer', 'unknown']),
  hasTechSpec: z.boolean().nullable(),
  smbOnly: z.boolean().nullable(),
  simplifiedSubmission: z.boolean().nullable(),
  mock: z.boolean().optional(),
});
export type Tender = z.infer<typeof TenderSchema>;

// The list shows every list field, including scoreFactors for the priority tooltip.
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
  sizeBytes: z.number().optional(),
});
export type FileRef = z.infer<typeof FileRefSchema>;

export const CommentSchema = z.object({
  id: z.string(),
  author: z.string(),
  at: z.string(),
  text: z.string(),
});
export type Comment = z.infer<typeof CommentSchema>;

export const QuoteDraftSchema = z.object({
  lines: z.array(z.object({ name: z.string(), qty: z.number(), priceRub: z.number() })),
  totalRub: z.number(),
  createdAt: z.string(),
});
export type QuoteDraft = z.infer<typeof QuoteDraftSchema>;

export const TenderDetailSchema = TenderSchema.extend({
  items: z.array(ItemSchema),
  files: z.array(FileRefSchema),
  comments: z.array(CommentSchema),
  decisionHistory: z.array(DecisionSchema),
  quoteDraft: QuoteDraftSchema.optional(),
});
export type TenderDetail = Tender & {
  items: Item[];
  files: FileRef[];
  comments: Comment[];
  decisionHistory: Decision[];
  quoteDraft?: QuoteDraft;
};

export function normalizeNmc(raw: {
  amountRub: number | null;
  state?: Nmc['state'];
  vat?: Nmc['vat'];
}): Nmc {
  const vat = raw.vat ?? 'unknown';
  if (raw.amountRub === null || raw.amountRub === 0) {
    return { amountRub: null, state: 'absent', vat };
  }
  return { amountRub: raw.amountRub, state: raw.state ?? 'known', vat };
}
