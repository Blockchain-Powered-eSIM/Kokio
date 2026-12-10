import { getAddress, isAddress, zeroAddress, type Address } from "viem";

export function shortenAddress(
  address: string | undefined,
  startLength = 6,
  endLength = 4,
): string {
  if (!address) return "";
  return `${address.slice(0, startLength)}...${address.slice(-endLength)}`;
}

/**
 * The address in its checksummed form. Anything else is returned unchanged, including an address whose
 * checksum is wrong: giving it a new one would make a typo look valid.
 */
export function checksumAddress(address: string): string {
  return isAddress(address) ? getAddress(address) : address;
}

/** Reads an address a user entered: checksummed when it is safe to save, otherwise why it is not. */
export function parseAddressInput(input: string): { address: Address } | { error: string } {
  const address = normalizeAddressInput(input.trim());
  if (address === null) return { error: "Only Base addresses can be used" };
  if (!isAddress(address, { strict: false })) return { error: "Enter a valid wallet address" };
  // Mixed case carries a checksum, so a mismatch means a character was changed.
  if (!isAddress(address)) return { error: "This address has a typo. Check it and try again." };
  if (address.toLowerCase() === zeroAddress) return { error: "This address can't receive funds" };
  return { address: getAddress(address) };
}

// Display/clipboard only - never used in logic.
export const BASE_ADDRESS_PREFIX = "base:";
export const CHAIN_PREFIXED_ADDRESS = /([a-z][a-z0-9-]*):(0x[0-9a-fA-F]{40})/i;

export function withBasePrefix(address: string | undefined): string {
  return address ? `${BASE_ADDRESS_PREFIX}${address}` : "";
}

// Input rule for address fields: "base:0x…" -> "0x…"
// Any other chain prefix -> null (rejected - transfers only happen on Base)
// no prefix -> returned unchanged.
export function normalizeAddressInput(input: string): string | null {
  const match = input.match(CHAIN_PREFIXED_ADDRESS);
  if (!match) return input;
  return match[1].toLowerCase() === "base" ? match[2] : null;
}
