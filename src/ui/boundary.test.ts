/** @jest-environment node */
import { readdirSync, readFileSync, statSync } from 'fs';
import { join } from 'path';

const walk = (dir: string): string[] =>
  readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });

describe('src/ui boundary', () => {
  it('imports nothing from the app (features, api, i18n, hooks, domain, model, pages)', () => {
    const files = walk(__dirname).filter((f) => /\.(ts|tsx)$/.test(f) && !/\.test\.(ts|tsx)$/.test(f));
    const bad = files.filter((f) =>
      /from '@\/(features|api|i18n|hooks|domain|model|pages|components)\b/.test(readFileSync(f, 'utf8')),
    );
    expect(bad).toEqual([]);
  });
});
