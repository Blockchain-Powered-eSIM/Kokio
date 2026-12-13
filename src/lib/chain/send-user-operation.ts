import type { Hex } from "viem";
import type { Kokio } from "kokio-sdk";
import { WALLET_NOT_READY_MESSAGE } from "@/lib/constants/wallet";
import { assertCallsAllowed, type Call, type SigningIntent } from "./allowed-calls";

/**
 * Sends the calls from the device wallet as one user operation, in order, and waits until it is mined.
 * Refuses calls that do not match `intent` before the passkey prompt appears. Throws if the calls
 * reverted, so callers never report a failed transfer as sent.
 */
export async function sendAndConfirmUserOperation(
  sdk: Kokio,
  calls: Call[],
  intent: SigningIntent,
): Promise<{ userOpHash: Hex; transactionHash: Hex }> {
  const { deviceWallet, smartAccountClient } = sdk;
  if (!deviceWallet || !smartAccountClient) {
    throw new Error(WALLET_NOT_READY_MESSAGE);
  }

  await assertCallsAllowed(sdk, calls, intent);

  const userOpHash = await deviceWallet.sendUserOperation(calls);
  const receipt = await smartAccountClient.waitForUserOperationReceipt({ hash: userOpHash });

  // A user operation whose calls revert is still mined and still returns a receipt.
  if (!receipt.success) {
    throw new Error("User operation reverted on-chain");
  }
  return { userOpHash, transactionHash: receipt.receipt.transactionHash };
}
