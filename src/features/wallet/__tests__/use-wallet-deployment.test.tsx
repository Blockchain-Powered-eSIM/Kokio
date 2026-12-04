import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';
import * as SecureStore from 'expo-secure-store';
import { useKokio } from '@/hooks/use-kokio';
import { requestWalletDeployment } from '@/lib/api/bff/wallet';
import { BffError } from '@/lib/api/bff/client';
import { MissingSignupDataError, useWalletDeployment } from '../hooks/use-wallet-deployment';

jest.mock('@/hooks/use-kokio', () => ({ useKokio: jest.fn() }));
jest.mock('@/lib/api/bff/wallet', () => ({ requestWalletDeployment: jest.fn() }));
jest.mock('expo-secure-store', () => ({ getItemAsync: jest.fn() }));

const ADDRESS = '0x00000000000000000000000000000000000000aa';
const restoreAccountProfile = jest.fn();
const beginWalletDeploymentWatch = jest.fn();
const setupKokioUserWallet = jest.fn();

function deployWith(kokio: Record<string, unknown>) {
  jest.mocked(useKokio).mockReturnValue({
    kokio, restoreAccountProfile, beginWalletDeploymentWatch, setupKokioUserWallet,
  } as unknown as ReturnType<typeof useKokio>);
  const result: { current?: ReturnType<typeof useWalletDeployment> } = {};
  const Probe = () => {
    result.current = useWalletDeployment();
    return null;
  };
  act(() => {
    TestRenderer.create(<Probe />);
  });
  return result.current!.deployDeviceWallet();
}

beforeEach(() => {
  jest.clearAllMocks();
  jest.mocked(requestWalletDeployment).mockResolvedValue(undefined as never);
});

describe('deployDeviceWallet', () => {
  it('asks to sign up when this device never signed up', async () => {
    await expect(deployWith({})).rejects.toBeInstanceOf(MissingSignupDataError);
    expect(restoreAccountProfile).not.toHaveBeenCalled();
  });

  it('asks to sign up when no passkey is saved to restore with', async () => {
    jest.mocked(SecureStore.getItemAsync).mockResolvedValue(null);
    await expect(deployWith({ deviceWalletAddress: ADDRESS })).rejects.toBeInstanceOf(MissingSignupDataError);
  });

  it('restores missing wallet details after a reinstall, then requests the wallet', async () => {
    jest.mocked(SecureStore.getItemAsync).mockResolvedValue('cred-1');
    await expect(deployWith({ deviceWalletAddress: ADDRESS })).resolves.toEqual({
      status: 'submitted', walletAddress: ADDRESS,
    });
    expect(restoreAccountProfile).toHaveBeenCalledWith('cred-1');
    expect(requestWalletDeployment).toHaveBeenCalled();
    expect(beginWalletDeploymentWatch).toHaveBeenCalled();
  });

  it('passes on a failed restore instead of asking to sign up', async () => {
    jest.mocked(SecureStore.getItemAsync).mockResolvedValue('cred-1');
    restoreAccountProfile.mockRejectedValueOnce(new BffError('ACCOUNT_NOT_FOUND', 401, 'No user account was found'));
    await expect(deployWith({ deviceWalletAddress: ADDRESS })).rejects.toBeInstanceOf(BffError);
    expect(requestWalletDeployment).not.toHaveBeenCalled();
  });

  it('reports an already deployed wallet after a restore and leaves deriving it to the provider', async () => {
    jest.mocked(SecureStore.getItemAsync).mockResolvedValue('cred-1');
    jest.mocked(requestWalletDeployment).mockRejectedValue(new BffError('WALLET_ALREADY_DEPLOYED', 409));
    await expect(deployWith({ deviceWalletAddress: ADDRESS })).resolves.toEqual({
      status: 'already_deployed', walletAddress: ADDRESS,
    });
    expect(setupKokioUserWallet).not.toHaveBeenCalled();
  });
});
