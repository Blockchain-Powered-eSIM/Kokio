import { sendAndConfirmUserOperation } from '../send-user-operation';
import { DisallowedCallError, type SigningIntent } from '../allowed-calls';

const RECIPIENT = '0x0000000000000000000000000000000000000001' as const;
const CALL = { to: RECIPIENT, value: 5n };
const INTENT: SigningIntent = { kind: 'send', token: undefined, recipient: RECIPIENT, amount: 5n };

function setup(success: boolean) {
  const deviceWallet = { sendUserOperation: jest.fn().mockResolvedValue('0xuserop') };
  const smartAccountClient = {
    waitForUserOperationReceipt: jest.fn().mockResolvedValue({ success, receipt: { transactionHash: '0xtx' } }),
  };
  const sdk = { deviceWallet, smartAccountClient } as never as Parameters<typeof sendAndConfirmUserOperation>[0];
  return { sdk, deviceWallet, smartAccountClient };
}

describe('sendAndConfirmUserOperation', () => {
  it('returns both hashes once the operation is mined successfully', async () => {
    const { sdk, smartAccountClient } = setup(true);
    await expect(sendAndConfirmUserOperation(sdk, [CALL], INTENT)).resolves.toEqual({
      userOpHash: '0xuserop',
      transactionHash: '0xtx',
    });
    expect(smartAccountClient.waitForUserOperationReceipt).toHaveBeenCalledWith({ hash: '0xuserop' });
  });

  it('throws when the mined operation reverted', async () => {
    const { sdk } = setup(false);
    await expect(sendAndConfirmUserOperation(sdk, [CALL], INTENT)).rejects.toThrow('reverted');
  });

  it('never reaches the passkey prompt for calls the intent does not allow', async () => {
    const { sdk, deviceWallet } = setup(true);
    await expect(sendAndConfirmUserOperation(sdk, [{ ...CALL, value: 6n }], INTENT)).rejects.toBeInstanceOf(
      DisallowedCallError,
    );
    expect(deviceWallet.sendUserOperation).not.toHaveBeenCalled();
  });
});
