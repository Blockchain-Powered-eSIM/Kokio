/** Which update prompt to show: a blocking one, a dismissible one, or none. */
export type UpdateKind = 'hard' | 'soft' | null;

export interface UpdateCheck {
  /** The installed store version, e.g. "2.1.0". */
  installed: string | null;
  /** Below this the app must be updated. */
  minClientVersion?: string | null;
  /** Below this a newer version is offered. */
  latestClientVersion?: string | null;
  /** The latest version the user already dismissed the soft prompt for. */
  dismissedVersion?: string | null;
}

// "2.1.0" -> [2, 1, 0]. Anything after a "-" or "+" (pre-release, build) is ignored.
function parts(version: string): number[] | null {
  const core = version.trim().split(/[-+]/)[0];
  const numbers = core.split('.').map(Number);
  return core && numbers.every((n) => Number.isInteger(n) && n >= 0) ? numbers : null;
}

/** Compares two dotted versions. Negative if a is older, positive if newer, 0 if equal or either is unreadable. */
export function compareVersions(a: string, b: string): number {
  const pa = parts(a);
  const pb = parts(b);
  if (!pa || !pb) return 0;
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const diff = (pa[i] ?? 0) - (pb[i] ?? 0);
    if (diff !== 0) return diff;
  }
  return 0;
}

/**
 * Hard when the installed version is below the minimum, soft when it is below the latest and that version
 * was not dismissed. Missing or unreadable versions show nothing, so a backend problem never blocks the app.
 */
export function updateKind({ installed, minClientVersion, latestClientVersion, dismissedVersion }: UpdateCheck): UpdateKind {
  if (!installed) return null;
  if (minClientVersion && compareVersions(installed, minClientVersion) < 0) return 'hard';
  if (
    latestClientVersion &&
    compareVersions(installed, latestClientVersion) < 0 &&
    latestClientVersion !== dismissedVersion
  ) {
    return 'soft';
  }
  return null;
}
