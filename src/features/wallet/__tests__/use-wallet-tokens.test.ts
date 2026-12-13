import { selectGridTokens, tokenId, withoutCustomCopies, type WalletToken } from '../hooks/use-wallet-tokens';

const CUSTOM_USDC = '0x1111111111111111111111111111111111111111';

function token(symbol: string, amount: string, address?: string): WalletToken {
  return { symbol, name: symbol, amount, usd: undefined, isStablecoin: true, decimals: 6, address: address as WalletToken['address'] };
}

const builtIns = (usdc: string) => [
  token('USDC', usdc, '0xa0b8000000000000000000000000000000000000'),
  token('USDT', '1.00', '0xb0b8000000000000000000000000000000000000'),
  token('DAI', '1.00', '0xc0b8000000000000000000000000000000000000'),
  token('ETH', '0.50'),
];

describe('selectGridTokens', () => {
  it('shows a custom token named like a built-in once, in place of the lowest built-in', () => {
    const grid = selectGridTokens([...builtIns('2.00'), token('USDC', '10.00', CUSTOM_USDC)], new Set([CUSTOM_USDC]));

    expect(grid.map(tokenId)).toEqual([CUSTOM_USDC, '0xa0b8000000000000000000000000000000000000', '0xb0b8000000000000000000000000000000000000', '0xc0b8000000000000000000000000000000000000']);
  });

  it('keeps the built-ins when the custom token holds less', () => {
    const grid = selectGridTokens([...builtIns('2.00'), token('USDC', '0.10', CUSTOM_USDC)], new Set([CUSTOM_USDC]));

    expect(grid.map((t) => t.symbol).sort()).toEqual(['DAI', 'ETH', 'USDC', 'USDT']);
    expect(grid.map(tokenId)).not.toContain(CUSTOM_USDC);
  });

  it('removes only the lowest built-in when the custom token shares its symbol', () => {
    const grid = selectGridTokens([...builtIns('0.00'), token('USDC', '10.00', CUSTOM_USDC)], new Set([CUSTOM_USDC]));

    expect(grid).toHaveLength(4);
    expect(grid.map(tokenId)).toEqual([CUSTOM_USDC, '0xb0b8000000000000000000000000000000000000', '0xc0b8000000000000000000000000000000000000', 'ETH']);
  });
});

describe('withoutCustomCopies', () => {
  it('hides a custom token with the same contract as a built-in, whatever its symbol or case', () => {
    const copy = token('USDC', '2.00', '0xA0B8000000000000000000000000000000000000');
    expect(withoutCustomCopies([...builtIns('2.00'), copy], 4).map(tokenId)).toEqual(builtIns('2.00').map(tokenId));
  });

  it('keeps a custom token with its own contract', () => {
    const own = token('USDC', '10.00', CUSTOM_USDC);
    expect(withoutCustomCopies([...builtIns('2.00'), own], 4)).toContain(own);
  });
});
