import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { DISMISSED_UPDATE_VERSION_KEY } from '@/lib/storage/keys';
import { useAppUpdate, type AppUpdate, type ClientVersions } from '../hooks/use-app-update';

jest.mock('expo-application', () => ({ nativeApplicationVersion: '2.1.0' }));

async function render(versions: ClientVersions) {
  const result: { current?: AppUpdate } = {};
  const Probe = () => {
    result.current = useAppUpdate(versions);
    return null;
  };
  await act(async () => {
    TestRenderer.create(<Probe />);
  });
  return result as { current: AppUpdate };
}

beforeEach(() => AsyncStorage.clear());

describe('useAppUpdate', () => {
  it('offers a newer version once storage has been read', async () => {
    const update = await render({ latestClientVersion: '2.2.0' });
    expect(update.current.kind).toBe('soft');
    expect(update.current.installedVersion).toBe('2.1.0');
  });

  it('hides the offer after dismissing and remembers it', async () => {
    const update = await render({ latestClientVersion: '2.2.0' });
    await act(async () => update.current.dismiss());
    expect(update.current.kind).toBeNull();
    expect(await AsyncStorage.getItem(DISMISSED_UPDATE_VERSION_KEY)).toBe('2.2.0');
  });

  it('stays hidden for a version dismissed on an earlier launch', async () => {
    await AsyncStorage.setItem(DISMISSED_UPDATE_VERSION_KEY, '2.2.0');
    const update = await render({ latestClientVersion: '2.2.0' });
    expect(update.current.kind).toBeNull();
  });

  it('blocks below the minimum even when dismissed', async () => {
    await AsyncStorage.setItem(DISMISSED_UPDATE_VERSION_KEY, '2.3.0');
    const update = await render({ minClientVersion: '2.2.0', latestClientVersion: '2.3.0' });
    expect(update.current.kind).toBe('hard');
  });
});
