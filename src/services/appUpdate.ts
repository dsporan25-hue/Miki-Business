import { APP_INFO, sanitizeGithubRepo } from '../config/appInfo';
import { compareSemver } from '../utils/semver';

export interface GithubReleaseAsset {
  name: string;
  downloadUrl: string;
  sizeBytes: number;
  contentType: string;
}

export interface GithubReleaseInfo {
  tagName: string;
  version: string;
  name: string;
  body: string;
  publishedAt: string;
  htmlUrl: string;
  apkAsset: GithubReleaseAsset | null;
  aabAsset: GithubReleaseAsset | null;
}

export type UpdateCheckStatus =
  | 'idle'
  | 'checking'
  | 'unconfigured'
  | 'offline'
  | 'up-to-date'
  | 'update-available'
  | 'no-release'
  | 'error';

export interface UpdateCheckResult {
  status: UpdateCheckStatus;
  hasUpdate: boolean;
  checkedAt: string;
  repo: string;
  currentVersion: string;
  release: GithubReleaseInfo | null;
  errorMessage?: string;
}

interface RawGithubAsset {
  name?: string;
  browser_download_url?: string;
  size?: number;
  content_type?: string;
}

interface RawGithubRelease {
  tag_name?: string;
  name?: string;
  body?: string;
  published_at?: string;
  html_url?: string;
  draft?: boolean;
  prerelease?: boolean;
  assets?: RawGithubAsset[];
}

export async function checkLatestGithubRelease(rawRepo: string): Promise<UpdateCheckResult> {
  const checkedAt = new Date().toISOString();
  const repo = sanitizeGithubRepo(rawRepo || '') || '';

  if (!repo) {
    return {
      status: 'unconfigured',
      hasUpdate: false,
      checkedAt,
      repo: '',
      currentVersion: APP_INFO.version,
      release: null,
    };
  }

  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return {
      status: 'offline',
      hasUpdate: false,
      checkedAt,
      repo,
      currentVersion: APP_INFO.version,
      release: null,
      errorMessage: 'ইন্টারনেট সংযোগ নেই। অনলাইনে এসে পুনরায় চেষ্টা করুন।',
    };
  }

  try {
    const response = await fetch(`https://api.github.com/repos/${repo}/releases/latest`, {
      headers: {
        Accept: 'application/vnd.github+json',
      },
      cache: 'no-store',
    });

    if (response.status === 404) {
      return {
        status: 'no-release',
        hasUpdate: false,
        checkedAt,
        repo,
        currentVersion: APP_INFO.version,
        release: null,
        errorMessage: 'এই রিপোজিটরিতে এখনো কোনো পাবলিক Release পাওয়া যায়নি।',
      };
    }

    if (!response.ok) {
      return {
        status: 'error',
        hasUpdate: false,
        checkedAt,
        repo,
        currentVersion: APP_INFO.version,
        release: null,
        errorMessage: `GitHub সার্ভার থেকে তথ্য পাওয়া যায়নি (কোড ${response.status})।`,
      };
    }

    const data = (await response.json()) as RawGithubRelease;
    const tagName = (data.tag_name || '').trim();
    if (!tagName || data.draft) {
      return {
        status: 'no-release',
        hasUpdate: false,
        checkedAt,
        repo,
        currentVersion: APP_INFO.version,
        release: null,
      };
    }

    const assets = Array.isArray(data.assets) ? data.assets : [];
    const apkRaw = assets.find((a) => typeof a.name === 'string' && a.name.toLowerCase().endsWith('.apk'));
    const aabRaw = assets.find((a) => typeof a.name === 'string' && a.name.toLowerCase().endsWith('.aab'));

    const release: GithubReleaseInfo = {
      tagName,
      version: tagName.replace(/^v/i, ''),
      name: data.name?.trim() || `Version ${tagName}`,
      body: (data.body || '').trim(),
      publishedAt: data.published_at || '',
      htmlUrl: data.html_url || `https://github.com/${repo}/releases`,
      apkAsset:
        apkRaw && apkRaw.browser_download_url
          ? {
              name: apkRaw.name || 'milk-business-hisab.apk',
              downloadUrl: apkRaw.browser_download_url,
              sizeBytes: Number(apkRaw.size) || 0,
              contentType: apkRaw.content_type || 'application/vnd.android.package-archive',
            }
          : null,
      aabAsset:
        aabRaw && aabRaw.browser_download_url
          ? {
              name: aabRaw.name || 'milk-business-hisab.aab',
              downloadUrl: aabRaw.browser_download_url,
              sizeBytes: Number(aabRaw.size) || 0,
              contentType: aabRaw.content_type || 'application/octet-stream',
            }
          : null,
    };

    const isNewer = compareSemver(release.version, APP_INFO.version) === 1;

    return {
      status: isNewer ? 'update-available' : 'up-to-date',
      hasUpdate: isNewer,
      checkedAt,
      repo,
      currentVersion: APP_INFO.version,
      release,
    };
  } catch {
    return {
      status: 'error',
      hasUpdate: false,
      checkedAt,
      repo,
      currentVersion: APP_INFO.version,
      release: null,
      errorMessage: 'আপডেট যাচাই করা যায়নি। নেটওয়ার্ক বা রিপোজিটরি নাম পরীক্ষা করুন।',
    };
  }
}
