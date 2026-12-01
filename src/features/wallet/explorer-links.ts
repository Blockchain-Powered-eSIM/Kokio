import * as WebBrowser from 'expo-web-browser';
import { base } from 'viem/chains';
import { logger } from '@/lib/logger';
import { Config } from '@/lib/config';
import {
  BASE_SEPOLIA_TESTNET,
  BASE_SEPOLIA_TESTNET_TX,
  BASE_MAINNET_EXPLORER,
  BASE_MAINNET_EXPLORER_TX,
} from '@/lib/constants/wallet';

async function openExplorer(url: string): Promise<void> {
  try {
    await WebBrowser.openBrowserAsync(url);
  } catch (error) {
    logger.error('BROWSER_OPEN_FAILED', { error });
  }
}

export const openAddressInExplorer = (address: string) => openExplorer(`${getExplorerAddressBase()}/${address}`);
export const openTxInExplorer = (txHash: string) => openExplorer(`${getExplorerTxBase()}/${txHash}`);

// Same chain pick as providers/kokio-provider.tsx's RPC client.
export function getExplorerAddressBase(): string {
  return Config.CHAIN_ID === base.id ? BASE_MAINNET_EXPLORER : BASE_SEPOLIA_TESTNET;
}

export function getExplorerTxBase(): string {
  return Config.CHAIN_ID === base.id ? BASE_MAINNET_EXPLORER_TX : BASE_SEPOLIA_TESTNET_TX;
}
