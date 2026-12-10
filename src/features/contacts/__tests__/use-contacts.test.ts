import type { WalletActivityDisplayItem } from '@/features/wallet/wallet-activity-display';
import {
  contactNameError, sortContactsByName, sortContactsByRecentUse, type Contact,
} from '../hooks/use-contacts';

jest.mock('expo-router', () => ({ useFocusEffect: jest.fn() }));
jest.mock('@/hooks/use-kokio', () => ({ useKokio: jest.fn() }));
jest.mock('@/hooks/use-is-app-active', () => ({ useIsAppActive: jest.fn() }));

const contact = (alias: string, overrides: Partial<Contact> = {}): Contact => ({
  id: alias, alias, walletAddress: `0x${alias}`, ...overrides,
});
const names = (contacts: Contact[]) => contacts.map((c) => c.alias);

describe('contactNameError', () => {
  it.each(['Bob', 'a'.repeat(24), `  ${'a'.repeat(24)}  `])('allows %j', (name) => {
    expect(contactNameError(name)).toBeNull();
  });

  it.each(['', '   ', 'a'.repeat(25)])('refuses %j', (name) => {
    expect(contactNameError(name)).not.toBeNull();
  });
});

describe('sortContactsByName', () => {
  it('ignores case and leaves the original list alone', () => {
    const contacts = ['bob', 'Zoe', 'Alice', 'carl'].map((name) => contact(name));
    expect(names(sortContactsByName(contacts))).toEqual(['Alice', 'bob', 'carl', 'Zoe']);
    expect(names(contacts)).toEqual(['bob', 'Zoe', 'Alice', 'carl']);
  });
});

describe('sortContactsByRecentUse', () => {
  const transfer = (alias: string, time: number, type: string) =>
    ({ id: `${alias}-${time}`, walletId: `0x${alias}`, time, type }) as WalletActivityDisplayItem;

  it('counts transfers in both directions and saved sends', () => {
    const contacts = [
      contact('unused'),
      contact('sent'),
      contact('received'),
      contact('saved', {
        transactions: [{
          id: '0x1', dateTime: new Date(2000).toISOString(), amount: '1 USDC', tokenAmount: '1 USDC',
          status: 'completed', type: 'sent',
        }],
      }),
    ];
    const activity = [transfer('sent', 1000, 'sent'), transfer('received', 3000, 'received')];
    expect(names(sortContactsByRecentUse(contacts, activity))).toEqual(['received', 'saved', 'sent', 'unused']);
  });

  it('puts the newest contact first among the unused', () => {
    const contacts = [
      contact('old', { createdAt: '2026-01-01T00:00:00Z' }),
      contact('new', { createdAt: '2026-06-01T00:00:00Z' }),
      contact('unknown'),
    ];
    expect(names(sortContactsByRecentUse(contacts, []))).toEqual(['new', 'old', 'unknown']);
  });
});
