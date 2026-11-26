/** @jest-environment node */
import { existsSync, readdirSync, readFileSync, statSync } from 'fs';
import { join } from 'path';

// next.config.js `modularizeImports` turns every named import from '@tabler/icons-react' into
// '@tabler/icons-react/dist/esm/icons/<member>'. A member without such a file (a type, a helper)
// breaks `next build` only; this test catches it in jest.
const ICONS = join(__dirname, '../../node_modules/@tabler/icons-react/dist/esm/icons');
const SRC = join(__dirname, '..');

const walk = (dir: string): string[] =>
  readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });

describe('@tabler/icons-react imports', () => {
  it('every value import has an icon file; types come through `import type`', () => {
    const missing: string[] = [];
    for (const file of walk(SRC).filter((f) => /\.(ts|tsx)$/.test(f))) {
      const text = readFileSync(file, 'utf8');
      for (const m of text.matchAll(/import\s+(type\s+)?\{([^}]*)\}\s*from\s*['"]@tabler\/icons-react['"]/g)) {
        if (m[1]) continue; // `import type { ... }` is erased before modularizeImports
        for (const part of m[2].split(',')) {
          const name = part.trim().split(/\s+as\s+/)[0];
          if (name && !existsSync(join(ICONS, `${name}.js`))) missing.push(`${file.replace(SRC, 'src')}: ${name}`);
        }
      }
    }
    expect(missing).toEqual([]);
  });
});
