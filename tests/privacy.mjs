import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

const src = new URL('../src/', import.meta.url);
const read = (file) => readFileSync(new URL(file, src), 'utf8');
test('Local-only permissions, declaration and extension page policy', () => {
  const manifest = JSON.parse(read('manifest.json'));
  assert.deepEqual(manifest.permissions, ['storage', 'https://*/*', 'http://*/*']);
  assert.deepEqual(manifest.browser_specific_settings.gecko.data_collection_permissions, {
    required: ['none'],
  });
  assert.match(manifest.content_security_policy, /connect-src 'none';/);
});
test('Check for common outbound APIs, sync storage and remote resources', () => {
  for (const file of readdirSync(src)) {
    if (file.endsWith('.js'))
      assert.doesNotMatch(
        read(file),
        /\b(fetch|XMLHttpRequest|sendBeacon|WebSocket|EventSource|RTCPeerConnection|sendNativeMessage|connectNative)\b|storage\.sync/,
        file,
      );
    if (/\.(html|svg|css)$/.test(file))
      assert.doesNotMatch(read(file), /(?:src=|href=|url\()[\s"']*(?:https?:)?\/\//i, file);
  }
});
