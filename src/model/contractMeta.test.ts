import { readFileSync } from 'fs';
import { join } from 'path';
import { buildDetailSchema, buildListSchema, contractMeta, schemaPaths, schemaRequired } from './contractMeta';

const sorted = (a: string[]) => [...a].sort();

describe('contractMeta', () => {
  it('documents exactly the fields of the detail schema, optional ones included', () => {
    expect(sorted(Object.keys(contractMeta))).toEqual(sorted(schemaPaths(buildDetailSchema())));
  });

  it('covers every list field', () => {
    const missing = schemaPaths(buildListSchema()).filter((p) => !(p in contractMeta));
    expect(missing).toEqual([]);
  });

  it('keeps `required` in step with the schema', () => {
    const fromSchema = schemaRequired(buildDetailSchema());
    const fromMeta = Object.fromEntries(Object.entries(contractMeta).map(([p, m]) => [p, m.required]));
    expect(fromMeta).toEqual(fromSchema);
  });

  it('marks backend-owned computed fields', () => {
    for (const p of ['score', 'scoreConditions[].code', 'recommendation', 'risks', 'admission.state']) {
      expect(contractMeta[p]?.origin).toBe('computed');
    }
  });

  it('names a source for every field', () => {
    for (const [path, m] of Object.entries(contractMeta)) {
      expect({ path, sources: m.sources.trim().length > 0 }).toEqual({ path, sources: true });
    }
  });

  it('keeps the committed JSON Schema in sync', () => {
    const file = JSON.parse(readFileSync(join(process.cwd(), 'docs/contract/tender.schema.json'), 'utf8'));
    expect(sorted(schemaPaths(file))).toEqual(sorted(Object.keys(contractMeta)));
  });
});
