import { compareVersions, updateKind } from '../app-version';

describe('compareVersions', () => {
  it.each([
    ['2.1.0', '2.1.0', 0],
    ['2.1.0', '2.2.0', -1],
    ['2.10.0', '2.9.0', 1],
    ['2.1', '2.1.0', 0],
    ['3.0.0', '2.99.99', 1],
    ['2.1.0-beta.1', '2.1.0', 0],
  ])('%s vs %s', (a, b, sign) => {
    expect(Math.sign(compareVersions(a, b))).toBe(sign);
  });

  it('treats an unreadable version as equal, so nothing is shown for it', () => {
    expect(compareVersions('abc', '2.1.0')).toBe(0);
    expect(compareVersions('', '2.1.0')).toBe(0);
  });
});

describe('updateKind', () => {
  const installed = '2.1.0';

  it('blocks below the minimum, even when the latest was dismissed', () => {
    expect(updateKind({ installed, minClientVersion: '2.2.0', latestClientVersion: '2.3.0', dismissedVersion: '2.3.0' })).toBe('hard');
  });

  it('offers the latest when above the minimum', () => {
    expect(updateKind({ installed, minClientVersion: '2.0.0', latestClientVersion: '2.2.0' })).toBe('soft');
  });

  it('does not offer a version already dismissed, but offers the next one', () => {
    expect(updateKind({ installed, latestClientVersion: '2.2.0', dismissedVersion: '2.2.0' })).toBeNull();
    expect(updateKind({ installed, latestClientVersion: '2.3.0', dismissedVersion: '2.2.0' })).toBe('soft');
  });

  it('shows nothing when up to date', () => {
    expect(updateKind({ installed, minClientVersion: '2.1.0', latestClientVersion: '2.1.0' })).toBeNull();
  });

  it('shows nothing when the backend sends no versions or the installed version is unknown', () => {
    expect(updateKind({ installed })).toBeNull();
    expect(updateKind({ installed: null, minClientVersion: '9.0.0' })).toBeNull();
  });
});
