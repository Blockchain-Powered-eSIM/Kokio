import { checksumAddress, parseAddressInput } from '../address';

// From the EIP-55 test vectors.
const CHECKSUMMED = '0x5aAeb6053F3E94C9b9A09f33669435E7Ef1BeAed';
const LOWER = CHECKSUMMED.toLowerCase();

describe('checksumAddress', () => {
  it('checksums an address and leaves anything else alone', () => {
    expect(checksumAddress(LOWER)).toBe(CHECKSUMMED);
    expect(checksumAddress(CHECKSUMMED)).toBe(CHECKSUMMED);
    expect(checksumAddress('bob')).toBe('bob');
  });

  it('does not repair a wrong checksum', () => {
    const typo = CHECKSUMMED.replace('5aA', '5aa');
    expect(checksumAddress(typo)).toBe(typo);
  });
});

describe('parseAddressInput', () => {
  it.each([CHECKSUMMED, LOWER, ` ${LOWER}\n`, `base:${LOWER}`, `base:${CHECKSUMMED}`])('reads %j', (input) => {
    expect(parseAddressInput(input)).toEqual({ address: CHECKSUMMED });
  });

  it.each([
    ['a changed character', CHECKSUMMED.replace('5aA', '5aa'), /typo/],
    ['another chain', `ethereum:${LOWER}`, /Only Base/],
    ['one that is too short', LOWER.slice(0, -1), /valid wallet address/],
    ['one that is too long', `${LOWER}0`, /valid wallet address/],
    ['a non-hex character', LOWER.replace('5a', 'zz'), /valid wallet address/],
    ['no 0x', LOWER.slice(2), /valid wallet address/],
    ['a name', 'bob.eth', /valid wallet address/],
    ['nothing', '', /valid wallet address/],
    ['the zero address', `0x${'0'.repeat(40)}`, /can't receive/],
  ])('refuses %s', (_case, input, error) => {
    expect(parseAddressInput(input)).toEqual({ error: expect.stringMatching(error) });
  });
});
