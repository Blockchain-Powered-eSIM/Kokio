import fs from 'fs';
import path from 'path';

const SRC = path.resolve(__dirname, '../../..');

function filesIn(dir: string): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return entry.name === '__tests__' ? [] : filesIn(full);
    return /\.(ts|tsx)$/.test(entry.name) ? [full] : [];
  });
}

describe('react-native-svg/css shim', () => {
  // The shim has no CSS parser, so an SVG logo inside a QR code would fail at runtime.
  it('is safe because no QR code passes an SVG logo', () => {
    const offenders = filesIn(SRC).filter((file) => /\blogoSVG\b/.test(fs.readFileSync(file, 'utf8')));
    expect(offenders).toEqual([]);
  });
});
