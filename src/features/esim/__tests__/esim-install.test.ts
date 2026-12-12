import { Platform } from 'react-native';
import { directInstallUrl } from '../esim-install';

jest.mock('expo-router', () => ({ router: {} }));

const LPA = 'LPA:1$rsp.example$QR-1';

describe('directInstallUrl', () => {
  const originalOS = Platform.OS;
  afterEach(() => {
    Platform.OS = originalOS;
  });

  it.each([
    ['ios', 'https://esimsetup.apple.com/esim_qrcode_provisioning?carddata=LPA:1$rsp.example$QR-1'],
    ['android', 'https://esimsetup.android.com/esim_qrcode_provisioning?carddata=LPA:1$rsp.example$QR-1'],
  ] as const)('gives the %s system link', (os, url) => {
    Platform.OS = os;
    expect(directInstallUrl(LPA)).toBe(url);
  });

  it.each(['LPA:1$rsp.example$', 'LPA:1$$QR-1', ''])('is empty for the incomplete code %p', (lpa) => {
    expect(directInstallUrl(lpa)).toBe('');
  });
});
