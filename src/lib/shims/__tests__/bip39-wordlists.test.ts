import fs from 'fs';
import path from 'path';
import { wordlist } from '../bip39-wordlists';

const SRC = path.resolve(__dirname, '../../..');

function filesIn(dir: string): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return entry.name === '__tests__' ? [] : filesIn(full);
    return /\.(ts|tsx)$/.test(entry.name) ? [full] : [];
  });
}

describe('bip39 wordlists shim', () => {
  it('throws when read, so a stubbed wordlist can never be used by mistake', () => {
    expect(() => wordlist.length).toThrow(/not bundled/);
  });

  // The shim is only safe while the app signs with passkeys and never with a seed phrase.
  it('is safe because the app uses no seed-phrase functions', () => {
    const offenders = filesIn(SRC).filter((file) =>
      /\b(mnemonicToAccount|generateMnemonic|english|wordlist)\b.*from ['"]viem/.test(fs.readFileSync(file, 'utf8')),
    );
    expect(offenders).toEqual([]);
  });
});
