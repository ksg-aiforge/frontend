import { hybridApi } from './hybrid/adapter';
import { mockApi } from './mock/adapter';
import type { TenderApi } from './types';

/** True while the app runs on the in-browser mock (no backend configured). */
export const isMockApi = !process.env.NEXT_PUBLIC_API_URL;
export const api: TenderApi = isMockApi ? mockApi : hybridApi;
export { DEFAULT_NOW, getNow } from './clock';
export type { ListQuery, ListResult, SourceStatus, TenderApi } from './types';
