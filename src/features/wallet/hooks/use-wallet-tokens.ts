/**
 * Balances of every token the wallet can hold or pay with, for a device wallet address.
 *
 * Built-in ERC-20s (USDC, USDT, DAI, and USDCt in __DEV__) are resolved through the
 * on-chain PaymentAdapter registry and read with `balanceOf`. Custom tokens (added via
 * Add Token, see use-custom-tokens.ts) skip the registry entirely and are read
 * directly at their stored contract address, since the registry only resolves symbols
 * it was explicitly configured with. ETH is the smart account's native balance, since
 * gas for personal transfers is paid from it.
 *
 * There is no ETH price source in the app (no on-chain oracle, no third-party feed
 * wired up), so ETH is shown by amount only - `usd` is always undefined for it and it
 * is left out of `totalUsd`, which sums the stablecoins only. A token the registry
 * doesn't allow shows zero. One that fails to read shows no amount and is left out of the total.
 *
 * Not persisted: balances are on-chain state and must never be restored from disk.
 */

import { useQuery } from '@tanstack/react-query';
import { erc20Abi, formatUnits, type Address } from 'viem';
import { toAssetId } from '@/lib/chain/asset-id';
import type { ImageSourcePropType } from 'react-native';
import { useKokio } from '@/hooks/use-kokio';
import { useIsAppActive } from '@/hooks/use-is-app-active';
import type { CustomToken } from './use-custom-tokens';
import { logger } from '@/lib/logger';
import { WALLET_TOKENS_KEY } from '@/lib/query-keys';

export interface WalletToken {
  symbol: string;
  name: string;
  /** Absent for a custom-added token - there's no bundled icon asset for an arbitrary contract. */
  icon?: ImageSourcePropType;
  amount: string | undefined;
  usd: string | undefined;
  isStablecoin: boolean;
  decimals: number;
  /** The ERC-20 contract address this balance was read from. Undefined for ETH, which is native. */
  address?: Address;
}

interface TokenDefinition {
  symbol: string;
  name: string;
  icon?: ImageSourcePropType;
  isStablecoin: boolean;
  /** Direct contract address - set for a custom-added token, bypassing the registry. */
  address?: Address;
  /** Only needed alongside `address`: a custom token has no registry `Asset` to read decimals from. */
  decimals?: number;
}

const TOKEN_DEFINITIONS: TokenDefinition[] = [
  { symbol: 'USDC', name: 'USD Coin', icon: require('@/assets/images/wallet/usdc.png'), isStablecoin: true },
  { symbol: 'USDT', name: 'Tether', icon: require('@/assets/images/wallet/usdt.png'), isStablecoin: true },
  { symbol: 'DAI', name: 'Dai', icon: require('@/assets/images/wallet/dai.png'), isStablecoin: true },
  { symbol: 'ETH', name: 'Ether', icon: require('@/assets/images/wallet/eth.png'), isStablecoin: false },
];

const DEV_TOKEN_DEFINITIONS: TokenDefinition[] = [
  { symbol: 'USDCt', name: 'USD Coin (test)', icon: require('@/assets/images/wallet/usdc.png'), isStablecoin: true },
];

const BUILT_IN_TOKEN_DEFINITIONS = __DEV__ ? [...TOKEN_DEFINITIONS, ...DEV_TOKEN_DEFINITIONS] : TOKEN_DEFINITIONS;

type RawBalance = { raw: bigint; decimals: number; address?: Address } | undefined;

// Truncates rather than rounds: a displayed balance must never overstate what the wallet holds.
export function truncateDecimals(value: string, places: number): string {
  const [whole, frac = ''] = value.split('.');
  if (places === 0) return whole;
  return `${whole}.${frac.slice(0, places).padEnd(places, '0')}`;
}

function sumStablecoinsCents(balances: RawBalance[]): string | undefined {
  const present = balances.filter((b): b is NonNullable<RawBalance> => b !== undefined);
  if (present.length === 0) return undefined;
  const cents = present.reduce(
    (acc, { raw, decimals }) => acc + (raw * 100n) / 10n ** BigInt(decimals),
    0n,
  );
  return `${cents / 100n}.${(cents % 100n).toString().padStart(2, '0')}`;
}

/** Unique per token: its contract address, or "ETH" for native ETH. A custom token can reuse any symbol. */
export function tokenId(token: WalletToken): string {
  return token.address ?? token.symbol;
}

export function parsedAmount(token: WalletToken): number | undefined {
  if (token.amount === undefined) return undefined;
  const value = parseFloat(token.amount);
  return Number.isNaN(value) ? undefined : value;
}

/** True only for a resolved balance that is numerically zero; an unresolved (undefined/NaN) amount is not zero. */
export function isZeroBalance(token: WalletToken): boolean {
  return parsedAmount(token) === 0;
}

/**
 * Largest balance first, compared by raw amount. A token whose amount is
 * unresolved (undefined or unparseable) sorts last. Returns a new array.
 */
export function sortTokensByBalance(tokens: WalletToken[]): WalletToken[] {
  return [...tokens].sort((a, b) => {
    const left = parsedAmount(a);
    const right = parsedAmount(b);
    if (left === undefined && right === undefined) return 0;
    if (left === undefined) return 1;
    if (right === undefined) return -1;
    return right - left;
  });
}

const BUILT_IN_GRID_SYMBOLS = new Set(['USDC', 'USDT', 'DAI', 'ETH']);

/**
 * The wallet grid's tokens: the four built-ins, with the lowest swapped for the largest
 * custom token when that holds more. Matched by contract address, since a custom token
 * can reuse a built-in's symbol.
 */
export function selectGridTokens(tokens: WalletToken[], customAddresses: ReadonlySet<string>): WalletToken[] {
  const isCustom = (token: WalletToken) => !!token.address && customAddresses.has(token.address.toLowerCase());
  const builtIns = tokens.filter((token) => BUILT_IN_GRID_SYMBOLS.has(token.symbol) && !isCustom(token));
  const bestCustom = sortTokensByBalance(tokens.filter(isCustom))[0];
  const lowestBuiltIn = sortTokensByBalance(builtIns)[builtIns.length - 1];
  const bestCustomAmount = bestCustom ? parsedAmount(bestCustom) : undefined;
  const lowestBuiltInAmount = lowestBuiltIn ? parsedAmount(lowestBuiltIn) : undefined;
  const shouldSwap =
    bestCustom && lowestBuiltIn && bestCustomAmount !== undefined && lowestBuiltInAmount !== undefined &&
    bestCustomAmount > lowestBuiltInAmount;
  return sortTokensByBalance(
    shouldSwap
      ? builtIns.filter((token) => tokenId(token) !== tokenId(lowestBuiltIn)).concat(bestCustom)
      : builtIns,
  );
}

/**
 * Drops a custom token whose contract is also a built-in one. Built-ins come first in `tokens`. A built-in's
 * address is only known once its balance is read, so until then a copy can still show.
 */
export function withoutCustomCopies(tokens: WalletToken[], builtInCount: number): WalletToken[] {
  const builtInAddresses = new Set(
    tokens.slice(0, builtInCount).flatMap((token) => (token.address ? [token.address.toLowerCase()] : [])),
  );
  return tokens.filter(
    (token, index) => index < builtInCount || !token.address || !builtInAddresses.has(token.address.toLowerCase()),
  );
}

export function useWalletTokens(address?: string, customTokens: CustomToken[] = []) {
  const { kokio } = useKokio();
  const isActive = useIsAppActive();
  const client = kokio.sdk?.smartAccountClient;
  const paymentAdapter = kokio.sdk?.paymentAdapter;

  const customDefinitions: TokenDefinition[] = customTokens.map((t) => ({
    symbol: t.symbol,
    name: t.symbol,
    isStablecoin: false,
    address: t.address,
    decimals: t.decimals,
  }));
  const allDefinitions = [...BUILT_IN_TOKEN_DEFINITIONS, ...customDefinitions];

  const query = useQuery<RawBalance[]>({
    // Custom-token addresses are part of the key: a newly added token must
    // read its own balance rather than reuse a cache entry keyed only by
    // wallet address.
    queryKey: [WALLET_TOKENS_KEY, address, customTokens.map((t) => t.address).join(',')],
    queryFn: () =>
      Promise.all(
        allDefinitions.map(async (definition): Promise<RawBalance> => {
          const { symbol } = definition;
          try {
            if (!client || !address) {
              throw new Error('Token balance query ran without required inputs');
            }
            if (symbol === 'ETH') {
              const raw = await client.getBalance({ address: address as Address });
              return { raw, decimals: 18 };
            }
            if (definition.address) {
              const raw = await client.readContract({
                address: definition.address,
                abi: erc20Abi,
                functionName: 'balanceOf',
                args: [address as Address],
              });
              return { raw, decimals: definition.decimals!, address: definition.address };
            }
            if (!paymentAdapter) {
              throw new Error('Token balance query ran without required inputs');
            }
            const asset = await paymentAdapter.resolveAsset(toAssetId(symbol));
            const raw = await client.readContract({
              address: asset.token,
              abi: erc20Abi,
              functionName: 'balanceOf',
              args: [address as Address],
            });
            return { raw, decimals: asset.decimals, address: asset.token };
          } catch (error) {
            if (error instanceof Error && error.message.includes('AssetNotAllowed')) {
              // Not set up on this network, so there is no contract to read and nothing to spend.
              logger.debug('WALLET_TOKEN_NOT_ALLOWED', { symbol });
              return { raw: 0n, decimals: 6 };
            } else {
              logger.error('WALLET_TOKEN_READ_FAILED', { symbol, error });
            }
            return undefined;
          }
        }),
      ),
    enabled: isActive && !!client && !!address && (customDefinitions.length > 0 || !!paymentAdapter),
    staleTime: 30_000,
    gcTime: 5 * 60_000,
    refetchOnMount: true,
    retry: 1,
  });

  const balances = query.data;

  const allTokens: WalletToken[] = allDefinitions.map((definition, index) => {
    const balance = balances?.[index];
    if (!balance) {
      return {
        symbol: definition.symbol,
        name: definition.name,
        icon: definition.icon,
        amount: undefined,
        usd: undefined,
        isStablecoin: definition.isStablecoin,
        decimals: definition.decimals ?? (definition.symbol === 'ETH' ? 18 : 6),
        address: definition.address,
      };
    }
    // An empty balance reads 0.00 whatever the token.
    const decimalPlaces = definition.isStablecoin || balance.raw === 0n ? 2 : 6;
    const amount = truncateDecimals(formatUnits(balance.raw, balance.decimals), decimalPlaces);
    return {
      symbol: definition.symbol,
      name: definition.name,
      icon: definition.icon,
      amount,
      usd: definition.isStablecoin ? amount : undefined,
      isStablecoin: definition.isStablecoin,
      decimals: balance.decimals,
      address: balance.address,
    };
  });
  const tokens = withoutCustomCopies(allTokens, BUILT_IN_TOKEN_DEFINITIONS.length);

  const stablecoinBalances =balances?.filter((_, index) => allDefinitions[index].isStablecoin);

  return {
    tokens,
    totalUsd: stablecoinBalances ? sumStablecoinsCents(stablecoinBalances) : undefined,
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    isError: query.isError,
    refetch: query.refetch,
  };
}
