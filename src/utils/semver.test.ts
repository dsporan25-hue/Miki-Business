import test from 'node:test';
import assert from 'node:assert/strict';
import { compareSemver, formatFileSize, normalizeVersionParts } from './semver';

test('normalizeVersionParts handles v prefix, prerelease suffix, and short tags', () => {
  assert.deepEqual(normalizeVersionParts('v1.2.3'), [1, 2, 3]);
  assert.deepEqual(normalizeVersionParts('V2.0.1-beta.1'), [2, 0, 1]);
  assert.deepEqual(normalizeVersionParts('1.4'), [1, 4]);
});

test('compareSemver accurately detects newer, equal, and older releases', () => {
  assert.equal(compareSemver('v1.0.1', '1.0.0'), 1);
  assert.equal(compareSemver('1.2.0', '1.1.9'), 1);
  assert.equal(compareSemver('v2.0.0', '1.9.9'), 1);
  assert.equal(compareSemver('v1.0.0', '1.0.0'), 0);
  assert.equal(compareSemver('1.0', '1.0.0'), 0);
  assert.equal(compareSemver('0.9.5', '1.0.0'), -1);
});

test('formatFileSize displays human readable MB/KB', () => {
  assert.equal(formatFileSize(0), 'অজানা আকার');
  assert.equal(formatFileSize(512), '512 B');
  assert.equal(formatFileSize(2048), '2.0 KB');
  assert.equal(formatFileSize(12 * 1024 * 1024), '12.0 MB');
});
