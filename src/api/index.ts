import { httpApi } from './http';
import { mockApi } from './mock/adapter';
import type { TenderApi } from './types';

export const api: TenderApi = process.env.NEXT_PUBLIC_API_URL ? httpApi : mockApi;
export { DEFAULT_NOW, getNow } from './clock';
export type { Counters, ListQuery, ListResult, TenderApi } from './types';
