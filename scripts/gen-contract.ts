/* Generates docs/contract/* and the generated blocks of docs/data-contract.md. Run: pnpm contract */
import { mkdirSync, readFileSync, writeFileSync, rmSync, readdirSync } from 'fs';
import { join } from 'path';
import rawFixtures from '../src/fixtures/tenders.json';
import { mockApi } from '../src/api/mock/adapter';
import { DEFAULT_NOW } from '../src/api/clock';
import { buildDetailSchema, buildListSchema, contractMeta, schemaPaths } from '../src/model/contractMeta';
import { TenderDetailSchema, TenderSchema } from '../src/model/tender';

const root = join(__dirname, '..');
const out = join(root, 'docs/contract');
const fixturesDir = join(out, 'fixtures');
const json = (v: unknown) => `${JSON.stringify(v, null, 2)}\n`;

const wrap = (title: string, schema: object) => ({
  $schema: 'http://json-schema.org/draft-07/schema#',
  title,
  ...schema,
});

async function main() {
  mkdirSync(fixturesDir, { recursive: true });
  for (const f of readdirSync(fixturesDir)) rmSync(join(fixturesDir, f));

  // Schemas: the detail schema is the superset; the list schema is the list-row subset.
  writeFileSync(join(out, 'tender.schema.json'), json(wrap('TenderDetail', buildDetailSchema())));
  writeFileSync(join(out, 'tender-list-item.schema.json'), json(wrap('TenderListItem', buildListSchema())));

  // Fixtures come from the mock API at the demo clock; admission, score and advice are enriched.
  const query = { filters: {}, sort: null, page: 1, pageSize: 10000, now: DEFAULT_NOW };
  const before = await mockApi.listTenders(query);
  // One admitted tender gets a saved КП, so the examples show `proposal.saved` and `offerRub`.
  const withRows = (
    await Promise.all(
      before.items.filter((t) => t.admission.state === 'admitted').map((t) => mockApi.getTender(t.id, DEFAULT_NOW)),
    )
  ).find((d) => d && d.proposal.system.rows.length > 0);
  if (!withRows) throw new Error('No admitted fixture with КП rows');
  await mockApi.saveProposal(
    withRows.id,
    { ...withRows.proposal.system, payment: 'postpay', deliveryDate: '2026-12-20', validUntil: '2026-12-31' },
    DEFAULT_NOW,
  );
  const list = await mockApi.listTenders(query);
  list.items.forEach((t) => TenderSchema.parse(t));
  const sample = list.items.slice(0, 8);
  const offered = list.items.find((t) => t.id === withRows.id)!;
  if (!sample.includes(offered)) sample[sample.length - 1] = offered;
  writeFileSync(join(fixturesDir, 'list-response.json'), json({ ...list, items: sample, total: list.total }));

  const raws = rawFixtures as unknown as { id: string; _synthetic?: string[] }[];
  const loaded = await Promise.all(list.items.map((t) => mockApi.getTender(t.id, DEFAULT_NOW)));
  const details = loaded.filter((d): d is NonNullable<typeof d> => d !== null);
  const choose = (name: string, pred: (d: (typeof details)[number]) => boolean) => {
    const d = details.find(pred);
    if (!d) throw new Error(`No fixture record for ${name}`);
    return [name, d] as const;
  };
  const chosen = [
    choose('admitted-with-proposal', (d) => d.proposal.saved !== null),
    choose('review-nmc-unverified', (d) => d.admission.state === 'review' && d.nmc.state === 'unverified'),
    choose('excluded', (d) => d.admission.state === 'excluded'),
    choose('lot', (d) => d.lotNumber !== null),
  ];
  for (const [name, d] of chosen) {
    TenderDetailSchema.parse(d);
    const synthetic = raws.find((r) => r.id === d.id)?._synthetic;
    // `_synthetic` is a fixture-level key, not a contract field: it names the parts invented for the demo.
    writeFileSync(
      join(fixturesDir, `detail-${name}.json`),
      json(synthetic ? { _synthetic: synthetic, ...d } : d),
    );
  }

  // Document: only the generated blocks between markers are replaced.
  const docPath = join(root, 'docs/data-contract.md');
  const doc = readFileSync(docPath, 'utf8');
  const listPaths = new Set(schemaPaths(buildListSchema()));
  const esc = (s: string) => s.replace(/\|/g, '\\|').replace(/\n/g, ' ');
  const origin = { raw: 'площадка / документ', computed: 'бэкенд (расчёт)', ui: 'пользователь' } as const;
  const rows = (paths: string[]) =>
    [
      '| Поле | Обяз. | Происхождение | Источник | Примечание |',
      '| --- | --- | --- | --- | --- |',
      ...paths.map((p) => {
        const m = contractMeta[p];
        return `| \`${p}\` | ${m.required ? 'да' : 'нет'} | ${origin[m.origin]} | ${esc(m.sources)} | ${esc(m.note ?? '')} |`;
      }),
    ].join('\n');
  const all = Object.keys(contractMeta);
  const blocks: Record<string, string> = {
    'list-fields': rows(all.filter((p) => listPaths.has(p))),
    'detail-fields': rows(all.filter((p) => !listPaths.has(p))),
    fixtures: readdirSync(fixturesDir)
      .sort()
      .map((f) => `- \`docs/contract/fixtures/${f}\``)
      .join('\n'),
  };
  let next = doc;
  for (const [key, body] of Object.entries(blocks)) {
    const re = new RegExp(`(<!-- gen:${key} -->)[\\s\\S]*?(<!-- /gen:${key} -->)`);
    if (!re.test(next)) throw new Error(`Marker gen:${key} missing in docs/data-contract.md`);
    next = next.replace(re, `$1\n${body}\n$2`);
  }
  writeFileSync(docPath, next);
  console.log(`contract: ${all.length} fields, ${list.total} tenders, ${chosen.length} detail fixtures`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
