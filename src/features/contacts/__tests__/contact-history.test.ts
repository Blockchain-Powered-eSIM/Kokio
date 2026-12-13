import type { WalletActivityDisplayItem } from '@/features/wallet/wallet-activity-display';
import { mergeContactHistory, type ContactTransaction } from '../contact-history';

jest.mock('@/hooks/use-kokio', () => ({ useKokio: jest.fn() }));
jest.mock('@/hooks/use-is-app-active', () => ({ useIsAppActive: jest.fn() }));

const BOB = { alias: 'Bob', walletAddress: '0xAbCdef0000000000000000000000000000000001' };

const item = (id: string, time: number, overrides: Partial<WalletActivityDisplayItem> = {}) =>
  ({ id, time, type: 'sent', walletId: BOB.walletAddress.toLowerCase(), ...overrides }) as WalletActivityDisplayItem;

const saved = (id: string, time: number): ContactTransaction => ({
  id, dateTime: new Date(time).toISOString(), amount: '10 USDCt', tokenAmount: '10 USDCt', name: 'Old name',
  status: 'completed', type: 'sent',
});

const ids = (items: WalletActivityDisplayItem[]) => items.map((i) => i.id);

describe('mergeContactHistory', () => {
  it('includes transfers in both directions, newest first', () => {
    const activity = [item('0x1', 1000), item('0x2', 3000, { type: 'received' })];
    expect(ids(mergeContactHistory(activity, [saved('0x3', 2000)], BOB))).toEqual(['0x2', '0x3', '0x1']);
  });

  it('shows a send once when it is both saved and in the activity', () => {
    expect(ids(mergeContactHistory([item('0xab', 1000)], [saved('0xAB', 1000)], BOB))).toEqual(['0xab']);
  });

  it("leaves out other people's transfers and wallet events", () => {
    const activity = [
      item('0x1', 1, { walletId: '0xother' }),
      item('0x2', 2, { walletId: undefined }),
      item('0x3', 3, { type: 'price cap' }),
    ];
    expect(mergeContactHistory(activity, [], BOB)).toEqual([]);
  });

  it('keeps a saved send after the contact was given another address', () => {
    const activity = [item('0x1', 1000, { walletId: '0xold' })];
    expect(ids(mergeContactHistory(activity, [saved('0x1', 1000)], BOB))).toEqual(['0x1']);
  });

  it("shows a saved send like the others, under the contact's current name", () => {
    expect(mergeContactHistory([], [saved('0x1', 1000)], BOB)[0]).toMatchObject({
      name: 'Bob', amount: '10.00 USDCt', statusLabel: 'Sent', status: 'completed', walletId: BOB.walletAddress, time: 1000,
    });
  });
});
