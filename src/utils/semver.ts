/**
 * Normalizes a tag like "v1.2.3", "V1.2.3-beta", or "1.2" into clean numeric parts.
 */
export function normalizeVersionParts(version: string): number[] {
  const cleaned = version.trim().replace(/^v/i, '').split('-')[0].split('+')[0];
  if (!cleaned) return [0, 0, 0];
  return cleaned
    .split('.')
    .map((segment) => {
      const parsed = Number.parseInt(segment, 10);
      return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
    });
}

/**
 * Compares two semantic version strings.
 * Returns 1 if a > b, -1 if a < b, 0 if equal.
 */
export function compareSemver(a: string, b: string): -1 | 0 | 1 {
  const pa = normalizeVersionParts(a);
  const pb = normalizeVersionParts(b);
  const maxLen = Math.max(pa.length, pb.length, 3);
  for (let i = 0; i < maxLen; i++) {
    const va = pa[i] ?? 0;
    const vb = pb[i] ?? 0;
    if (va > vb) return 1;
    if (va < vb) return -1;
  }
  return 0;
}

export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return 'অজানা আকার';
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  const mb = kb / 1024;
  return `${mb.toFixed(1)} MB`;
}
