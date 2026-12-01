import { contactNameError } from '../hooks/use-contacts';

jest.mock('expo-router', () => ({ useFocusEffect: jest.fn() }));

describe('contactNameError', () => {
  it.each(['Bob', 'a'.repeat(24), `  ${'a'.repeat(24)}  `])('allows %j', (name) => {
    expect(contactNameError(name)).toBeNull();
  });

  it.each(['', '   ', 'a'.repeat(25)])('refuses %j', (name) => {
    expect(contactNameError(name)).not.toBeNull();
  });
});
