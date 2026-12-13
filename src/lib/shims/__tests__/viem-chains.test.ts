import fs from 'fs';
import path from 'path';

const ROOT = path.resolve(__dirname, '../../../..');
const SHIM = path.join(ROOT, 'src/lib/shims/viem-chains.ts');
// The app's own code and the SDK build Metro bundles.
const SEARCH_DIRS = [path.join(ROOT, 'src'), path.join(ROOT, 'node_modules/kokio-sdk/dist')];

function filesIn(dir: string): string[] {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return entry.name === '__tests__' ? [] : filesIn(full);
    return /\.(ts|tsx|js)$/.test(entry.name) ? [full] : [];
  });
}

describe('viem chains shim', () => {
  it('exports every chain the app and kokio-sdk import from viem/chains', () => {
    const exported = new Set([...fs.readFileSync(SHIM, 'utf8').matchAll(/export \{ (\w+) \}/g)].map(([, name]) => name));
    const imported = new Set<string>();
    for (const file of SEARCH_DIRS.flatMap(filesIn)) {
      const source = fs.readFileSync(file, 'utf8');
      for (const [, list] of source.matchAll(/import\s*\{([^}]+)\}\s*from\s*["']viem\/chains["']/g)) {
        list.split(',').map((name) => name.trim().split(/\s+as\s+/)[0]).filter(Boolean).forEach((name) => imported.add(name));
      }
    }

    expect(imported.size).toBeGreaterThan(0);
    expect([...imported].filter((name) => !exported.has(name))).toEqual([]);
  });
});
