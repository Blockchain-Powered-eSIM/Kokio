import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';
import * as SecureStore from 'expo-secure-store';
import { useIsReturningUser } from '../hooks/use-is-returning-user';

jest.mock('expo-secure-store', () => ({ getItemAsync: jest.fn() }));

function render(address: string) {
  const result: { current?: boolean | null } = {};
  const Probe = ({ value }: { value: string }) => {
    result.current = useIsReturningUser(value);
    return null;
  };
  let renderer!: TestRenderer.ReactTestRenderer;
  act(() => {
    renderer = TestRenderer.create(<Probe value={address} />);
  });
  const update = async (next: string) => {
    await act(async () => {
      renderer.update(<Probe value={next} />);
    });
  };
  return { result, update };
}

beforeEach(() => jest.clearAllMocks());

describe('useIsReturningUser', () => {
  it('is a returning user straight away when the address is known', () => {
    const { result } = render('0xabc');
    expect(result.current).toBe(true);
    expect(SecureStore.getItemAsync).not.toHaveBeenCalled();
  });

  it('asks SecureStore on a cold launch, and is unknown until it answers', async () => {
    jest.mocked(SecureStore.getItemAsync).mockResolvedValue('0xabc');
    const { result, update } = render('');
    expect(result.current).toBeNull();
    await update('');
    expect(result.current).toBe(true);
  });

  it('is a new user when SecureStore has no address', async () => {
    jest.mocked(SecureStore.getItemAsync).mockResolvedValue(null);
    const { result, update } = render('');
    await update('');
    expect(result.current).toBe(false);
  });

  it('trusts a cleared address without asking SecureStore again', async () => {
    const { result, update } = render('0xabc');
    await update('');
    expect(result.current).toBe(false);
    expect(SecureStore.getItemAsync).not.toHaveBeenCalled();
  });
});
