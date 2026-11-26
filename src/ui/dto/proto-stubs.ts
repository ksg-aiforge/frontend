// Local stand-ins for the Dealmate protobuf types the ported table references
// (@dealmate/dto/proto/*). Only the shapes the table code touches are kept.
export interface Timestamp {
  seconds: number;
  nanos: number;
}
export type CategoryAttributeRuleRange = Record<string, unknown>;
export type CategoryAttributeRuleCompliance = Record<string, unknown>;
export type CategoryAttributeRule = Record<string, any>;
export type OfferSearchSynonym = Record<string, unknown>;
export interface Specification {
  status?: SpecificationStatus;
  error?: string;
  [key: string]: unknown;
}
export enum SpecificationStatus {
  SPECIFICATION_STATUS_UNSPECIFIED = 0,
  SPECIFICATION_STATUS_NEW = 1,
  SPECIFICATION_STATUS_COMPLETE = 2,
  SPECIFICATION_STATUS_ERROR = 3,
  SPECIFICATION_STATUS_OCR = 4,
  SPECIFICATION_STATUS_TEMPLATE_DETERMINATION = 5,
  SPECIFICATION_STATUS_PRIMARY_FILL = 6,
  SPECIFICATION_STATUS_ENRICHMENT = 7,
  SPECIFICATION_STATUS_CUSTOM_EXTRACT = 8,
  SPECIFICATION_STATUS_CUSTOM_MAP = 9,
  UNRECOGNIZED = -1,
}
