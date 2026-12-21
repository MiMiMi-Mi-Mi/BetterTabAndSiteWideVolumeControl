import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const read = (file) => readFileSync(new URL('../src/' + file, import.meta.url), 'utf8');
const { parseRuleHost, createVolumeCap } = runInNewContext(
  [read('policy.js'), read('volume-cap.js'), '({parseRuleHost,createVolumeCap})'].join('\n'),
  { URL, performance },
);

test('Only hostnames survive parsing, including IDNs and IPv6', () => {
  assert.equal(parseRuleHost('https://Bücher.de:8443/secret?key=abc#token'), 'xn--bcher-kva.de');
  assert.equal(parseRuleHost('http://[::1]:8000/test'), '[::1]');
  assert.equal(parseRuleHost('Example.ORG.'), 'example.org');
  for (const input of [
    'ftp://host.test',
    'https://user:pass@a.test',
    '*.test',
    'a..test',
    'file:///file',
    'https://',
    'javascript:alert(1)',
  ]) {
    assert.equal(parseRuleHost(input), '');
  }
});

test('A fallback cap restores the original level and respects later player changes', () => {
  const cap = createVolumeCap(() => {});
  const player = { volume: 0.8 };
  cap.apply(player, 25);
  cap.apply(player, 50);
  assert.equal(player.volume, 0.5);
  cap.release(player);
  assert.equal(player.volume, 0.8);
  cap.apply(player, 0);
  player.volume = 0.15;
  cap.release(player);
  assert.equal(player.volume, 0.15);
  cap.apply(player, 200);
  assert.equal(player.volume, 0.15);
});

test('Competing native volume updates stop until a manual retry', () => {
  const messages = [];
  const cap = createVolumeCap((issue) => messages.push(issue));
  const player = { volume: 1 };
  for (let i = 0; i < 10; i++) {
    player.volume = 1;
    cap.apply(player, 25);
  }
  assert.equal(player.volume, 1);
  assert.match(messages.at(-1), /controls its own volume/);
  cap.retry(player);
  cap.apply(player, 25);
  assert.equal(player.volume, 0.25);
});
