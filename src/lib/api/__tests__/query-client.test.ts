import { stripActivationCodes } from '../query-client';

describe('stripActivationCodes', () => {
  const esim = {
    iccid: '8944110068000000001',
    smdpAddress: 'rsp.example',
    matchingId: 'QR-1',
    installationDetails: { qrcode: 'LPA:1$rsp.example$QR-1', appleInstallationUrl: 'https://esimsetup.apple.com/x' },
  };

  it('removes code fields from an eSIM list and from orders nested in infinite pages', () => {
    const data = { pages: [{ orders: [{ id: 'o1', esim }] }], pageParams: [0] };
    const saved = JSON.stringify(stripActivationCodes(data));
    expect(saved).not.toContain('rsp.example');
    expect(saved).not.toContain('QR-1');
    expect(saved).toContain('8944110068000000001');
    expect(stripActivationCodes([esim])).toEqual([{ iccid: '8944110068000000001' }]);
  });

  it('leaves the live data untouched', () => {
    const data = [esim];
    stripActivationCodes(data);
    expect(data[0].matchingId).toBe('QR-1');
  });

  it('passes undefined through', () => {
    expect(stripActivationCodes(undefined)).toBeUndefined();
  });
});
