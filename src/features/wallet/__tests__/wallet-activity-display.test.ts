import type { ActivityEntry } from '@/lib/api/bff/account';
import {
  activityEntryToDisplayItem, formatTokenAmount, walletActivityEntryToDisplayItem, withContactNames,
} from '../wallet-activity-display';

jest.mock('@/hooks/use-kokio', () => ({ useKokio: jest.fn() }));
jest.mock('@/hooks/use-is-app-active', () => ({ useIsAppActive: jest.fn() }));

const BOB = '0xAbCdef0000000000000000000000000000000001';

const received = {
  type: 'TRANSFER', direction: 'IN', txHash: '0x1', time: '2026-12-01T10:00:00Z', from: BOB.toLowerCase(), to: '0xme',
  token: '0xtoken', symbol: 'USDC', decimals: 6, amount: '1500000', eSIMWallet: null, priceCapUSDCents: null,
} as unknown as ActivityEntry;

const sent = {
  id: 'local-1', type: 'SENT' as const, timestamp: 1, txHash: '0x2', amount: '10000000', decimals: 6, symbol: 'USDCt',
  counterparty: BOB, label: 'Bob',
};

describe('formatTokenAmount', () => {
  it.each([
    ['10', 'USDC', '10.00 USDC'],
    ['10.999999', 'USDT', '10.99 USDT'],
    ['10', 'DAI', '10.00 DAI'],
    ['10', 'USDCt', '10.00 USDCt'],
    ['0.1234567', 'ETH', '0.123456 ETH'],
    ['1', '0x1234...abcd', '1.000000 0x1234...abcd'],
  ])('shows %s %s as %s', (value, label, expected) => {
    expect(formatTokenAmount(value, label)).toBe(expected);
  });
});

describe('display items', () => {
  it('names a sent transfer by its contact alone', () => {
    expect(walletActivityEntryToDisplayItem(sent)).toMatchObject({
      id: '0x2', name: 'Bob', type: 'sent', amount: '10.00 USDCt', walletId: BOB, time: 1,
    });
  });

  it('reads a received transfer', () => {
    expect(activityEntryToDisplayItem(received)).toMatchObject({
      type: 'received', amount: '1.50 USDC', walletId: '0xaBCdEf0000000000000000000000000000000001', time: Date.parse('2026-12-01T10:00:00Z'),
    });
  });
});

describe('the wallet being created', () => {
  const created = walletActivityEntryToDisplayItem({ id: 'w', type: 'WALLET_DEPLOYED', timestamp: 1 }, BOB.toLowerCase());

  it('carries the wallet address instead of an amount', () => {
    expect(created).toMatchObject({ type: 'setup', amount: '', walletId: expect.stringMatching(/^0x/i) });
  });

  it('keeps its own name when that address is also a saved contact', () => {
    expect(withContactNames([created], [{ alias: 'Me', walletAddress: BOB }])[0].name).toBe('Wallet created');
  });
});

describe('withContactNames', () => {
  const contacts = [{ alias: 'Robert', walletAddress: ` ${BOB} ` }];

  it('names transfers by address, whatever its case', () => {
    expect(withContactNames([activityEntryToDisplayItem(received)], contacts)[0].name).toBe('Robert');
  });

  it('prefers the current contact name over the one saved with the send', () => {
    expect(withContactNames([walletActivityEntryToDisplayItem(sent)], contacts)[0].name).toBe('Robert');
  });

  it('leaves everything else as it is', () => {
    const items = [
      walletActivityEntryToDisplayItem(sent),
      walletActivityEntryToDisplayItem({ id: 'w', type: 'WALLET_DEPLOYED', timestamp: 1 }),
    ];
    expect(withContactNames(items, [])).toEqual(items);
  });
});
