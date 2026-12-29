declare const __APP_VERSION__: string | undefined;
declare const __APP_BUILD__: string | undefined;

export const APP_INFO = {
  appName: 'Milk Business হিসাব',
  developerName: 'Poran Studio',
  tagline: 'স্মার্ট হিসাব, সফল ব্যবসা',
  version: typeof __APP_VERSION__ !== 'undefined' ? __APP_VERSION__ : '1.0.0',
  buildNumber: typeof __APP_BUILD__ !== 'undefined' ? __APP_BUILD__ : '1',
  year: 2026,
  defaultGithubRepo:
    (typeof import.meta !== 'undefined' && import.meta.env?.VITE_GITHUB_REPO) || '',
};

const GITHUB_REPO_STORAGE_KEY = 'milk_business_github_repo';

/**
 * Validates and normalizes an "owner/repo" slug or full GitHub URL.
 * Returns null if invalid or empty.
 */
export function sanitizeGithubRepo(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;

  const urlMatch = trimmed.match(/^https?:\/\/github\.com\/([^/\s]+)\/([^/\s#?]+?)(?:\.git)?\/?$/i);
  if (urlMatch) {
    return `${urlMatch[1]}/${urlMatch[2]}`;
  }

  const slugMatch = trimmed.match(/^([a-zA-Z0-9_.-]+)\/([a-zA-Z0-9_.-]+)$/);
  if (slugMatch) {
    return `${slugMatch[1]}/${slugMatch[2]}`;
  }

  return null;
}

export function getConfiguredGithubRepo(): string {
  if (typeof window !== 'undefined') {
    try {
      const saved = window.localStorage.getItem(GITHUB_REPO_STORAGE_KEY);
      if (saved) {
        const clean = sanitizeGithubRepo(saved);
        if (clean) return clean;
      }
    } catch {
      // ignore storage errors
    }
  }
  return sanitizeGithubRepo(APP_INFO.defaultGithubRepo) || '';
}

export function setConfiguredGithubRepo(input: string): string | null {
  if (typeof window === 'undefined') return null;
  const trimmed = input.trim();
  if (!trimmed) {
    try {
      window.localStorage.removeItem(GITHUB_REPO_STORAGE_KEY);
    } catch {
      // ignore
    }
    return '';
  }
  const clean = sanitizeGithubRepo(trimmed);
  if (!clean) return null;
  try {
    window.localStorage.setItem(GITHUB_REPO_STORAGE_KEY, clean);
  } catch {
    // ignore
  }
  return clean;
}
