/**
 * useEsimCompatibility tests
 *
 * The hook itself is a thin react-query wrapper with no test-hook harness
 * (e.g. @testing-library/react-hooks) set up in this repo, so coverage here
 * targets partitionCompatibilityResults, the exported pure function that
 * does the compatibleEsims/checkErrors filtering. Per the CompatibilityResult
 * spec, compatible/vendorMismatch/checkError are mutually exclusive per-result flags.
 */

import { partitionCompatibilityResults } from '../hooks/use-esim-compatibility';
import type { CompatibilityResult } from '@/lib/api/bff/esim';

function result(overrides: Partial<CompatibilityResult> = {}): CompatibilityResult {
  return {
    eSimRef: 'esim-ref-1',
    esimId: '0xdef456abc123def456abc123def456abc123def4',
    iccid: '8944110068000000001',
    vendor: 'VENDOR1',
    compatible: false,
    vendorMismatch: false,
    checkError: false,
    ...overrides,
  };
}

const EMPTY = { compatibleEsims: [], checkErrors: [] };

describe('partitionCompatibilityResults', () => {
  it('returns empty slices when called with no results', () => {
    expect(partitionCompatibilityResults()).toEqual(EMPTY);
  });

  it('returns empty slices for an empty results array', () => {
    expect(partitionCompatibilityResults([])).toEqual(EMPTY);
  });

  it('puts a compatible result into compatibleEsims only', () => {
    const compatible = result({ esimId: 'esim-1', compatible: true });
    expect(partitionCompatibilityResults([compatible])).toEqual({ ...EMPTY, compatibleEsims: [compatible] });
  });

  it('puts a failed-check result into checkErrors only', () => {
    const errored = result({ esimId: 'esim-3', checkError: true });
    expect(partitionCompatibilityResults([errored])).toEqual({ ...EMPTY, checkErrors: [errored] });
  });

  it('correctly partitions a mixed batch of results', () => {
    const compatible = result({ esimId: 'esim-1', compatible: true });
    const mismatched = result({ esimId: 'esim-2', vendorMismatch: true });
    const errored = result({ esimId: 'esim-3', checkError: true });
    const incompatible = result({ esimId: 'esim-4' });

    expect(partitionCompatibilityResults([compatible, mismatched, errored, incompatible])).toEqual({
      compatibleEsims: [compatible],
      checkErrors: [errored],
    });
  });

  it.each([
    ['vendor-mismatched', result({ vendorMismatch: true })],
    ['plain incompatible', result()],
  ])('puts a %s result in neither slice', (_kind, item) => {
    expect(partitionCompatibilityResults([item])).toEqual(EMPTY);
  });
});
