import React from 'react';
import { AppState } from 'react-native';
import TestRenderer, { act } from 'react-test-renderer';
import { confirmUser } from '@/lib/auth/confirm-user';
import { useCodeUnlock } from '../hooks/use-code-unlock';

let blurScreen: (() => void) | undefined;
jest.mock('expo-router', () => ({
  useFocusEffect: (effect: () => () => void) => {
    const { useEffect } = jest.requireActual('react');
    useEffect(() => {
      blurScreen = effect();
    }, [effect]);
  },
}));
jest.mock('@/lib/auth/confirm-user', () => ({ confirmUser: jest.fn() }));

let appStateListener: ((state: string) => void) | undefined;
jest.spyOn(AppState, 'addEventListener').mockImplementation((_type, listener) => {
  appStateListener = listener as (state: string) => void;
  return { remove: jest.fn() } as never;
});

function setup() {
  const result: { current?: ReturnType<typeof useCodeUnlock> } = {};
  const Probe = () => {
    result.current = useCodeUnlock();
    return null;
  };
  act(() => {
    TestRenderer.create(<Probe />);
  });
  return result as { current: ReturnType<typeof useCodeUnlock> };
}

async function unlockWith(result: { current: ReturnType<typeof useCodeUnlock> }, confirmed: boolean) {
  jest.mocked(confirmUser).mockResolvedValue(confirmed);
  await act(async () => {
    await result.current.unlock();
  });
}

describe('useCodeUnlock', () => {
  it('starts locked and stays locked when the user cancels', async () => {
    const result = setup();
    expect(result.current.isUnlocked).toBe(false);
    await unlockWith(result, false);
    expect(result.current.isUnlocked).toBe(false);
  });

  it('locks again when the screen loses focus', async () => {
    const result = setup();
    await unlockWith(result, true);
    expect(result.current.isUnlocked).toBe(true);
    act(() => blurScreen?.());
    expect(result.current.isUnlocked).toBe(false);
  });

  it('locks again in the background but not while the Face ID prompt makes the app inactive', async () => {
    const result = setup();
    await unlockWith(result, true);
    act(() => appStateListener?.('inactive'));
    expect(result.current.isUnlocked).toBe(true);
    act(() => appStateListener?.('background'));
    expect(result.current.isUnlocked).toBe(false);
  });
});
