import fs from 'fs';
import path from 'path';

const ROOT = path.resolve(__dirname, '../../../..');
const HELIO_DIST = path.join(ROOT, 'node_modules/@heliofi/checkout-react-native/dist');
const SHIM = path.join(ROOT, 'src/lib/shims/lucide-icons.ts');

function filesIn(dir: string): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return filesIn(full);
    return entry.name.endsWith('.js') ? [full] : [];
  });
}

// Both builds: Metro picks the CommonJS one, the ES module one is checked in case that changes.
function iconsHelioUses(): Set<string> {
  const names = new Set<string>();
  for (const file of [...filesIn(path.join(HELIO_DIST, 'module')), ...filesIn(path.join(HELIO_DIST, 'commonjs'))]) {
    const source = fs.readFileSync(file, 'utf8');
    for (const [, list] of source.matchAll(/import \{([^}]+)\} from "lucide-react-native"/g)) {
      list.split(',').forEach((name) => names.add(name.trim()));
    }
    for (const [, name] of source.matchAll(/_lucideReactNative\.(\w+)/g)) names.add(name);
  }
  return names;
}

describe('lucide icons shim', () => {
  it('exports every icon the Helio checkout uses', () => {
    const exported = new Set([...fs.readFileSync(SHIM, 'utf8').matchAll(/as (\w+) \}/g)].map(([, name]) => name));
    const used = iconsHelioUses();

    expect(used.size).toBeGreaterThan(0);
    expect([...used].filter((name) => !exported.has(name))).toEqual([]);
  });
});
