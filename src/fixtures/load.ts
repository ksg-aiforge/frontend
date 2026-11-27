import type { RawTender } from '@/api/mock/enrich';
import fixtureFile from './tenders.json';

/** `tenders.json`: the snapshot instant plus the raw records (docs/data-contract.md, «Этап 0: формат файла фикстур»). */
export type FixtureFile = { snapshotAt: string; items: RawTender[] };

export type LoadedFixtures = { snapshotAt: Date; items: RawTender[] };

/** Checks the file shape and turns `snapshotAt` into a Date; a bad file fails loudly instead of starting a wrong clock. */
export function parseFixtureFile(json: unknown): LoadedFixtures {
  if (typeof json !== 'object' || json === null || Array.isArray(json)) {
    throw new Error('Fixture file must be { snapshotAt, items[] }');
  }
  const { snapshotAt, items } = json as Partial<Record<keyof FixtureFile, unknown>>;
  const at = typeof snapshotAt === 'string' ? new Date(snapshotAt) : null;
  if (!at || Number.isNaN(at.getTime())) throw new Error('Fixture file: snapshotAt must be an ISO 8601 instant');
  if (!Array.isArray(items)) throw new Error('Fixture file: items must be an array');
  return { snapshotAt: at, items: items as RawTender[] };
}

export const FIXTURES: LoadedFixtures = parseFixtureFile(fixtureFile);
