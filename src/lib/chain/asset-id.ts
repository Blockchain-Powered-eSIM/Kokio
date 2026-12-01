import { stringToHex, type Hex } from 'viem';

/** The id the onchain payment adapter uses for a token symbol such as "USDC". */
export function toAssetId(symbol: string): Hex {
  return stringToHex(symbol, { size: 32 });
}
