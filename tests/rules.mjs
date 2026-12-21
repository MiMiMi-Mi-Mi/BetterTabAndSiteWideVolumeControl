import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const manifest = JSON.parse(readFileSync(new URL('../src/manifest.json', import.meta.url)));
const source = manifest.background.scripts
  .map((file) => readFileSync(new URL('../src/' + file, import.meta.url), 'utf8'))
  .join('\n');
function event() {
  const handlers = [];
  return {
    addListener: (fn) => handlers.push(fn),
    emit: (...args) => handlers.forEach((fn) => fn(...args)),
  };
}

async function setup(sites = []) {
  const browser = {
    storage: {
      local: {
        get: async () => ({ sites }),
        set: async (data) => {
          sites = data.sites;
        },
      },
    },
    runtime: { onConnect: event() },
    tabs: { onUpdated: event(), onRemoved: event() },
  };
  const window = {};
  runInNewContext(source, { browser, window, URL });
  await window.volumeControl.ready;
  return { api: window.volumeControl, browser, stored: () => sites };
}

test('Exact hosts, normalization and bad input', async () => {
  const { api } = await setup([null, ['a.test', 301], ['b.test', 0]]);
  assert.equal(api.host('https://WWW.Example.org.:8443/a'), 'www.example.org');
  assert.equal(api.host('about:config'), '');
  assert.equal(api.state(1, 'a.test').value, 100);
  assert.equal(api.state(1, 'b.test').value, 0);
  for (const n of [-1, 0.1, 301, '50', NaN]) await assert.rejects(api.save('a.test', n));
  for (const name of ['', '*.test', 'a.test/path', 'a@b.test'])
    await assert.rejects(api.save(name, 50));
});

test('Mute wins over a saved rule, then clears on navigation or close', async () => {
  const { api, browser } = await setup();
  const site = 'a.test';
  api.adjust(1, site, 0);
  await api.save(site, 80);
  browser.tabs.onUpdated.emit(1, { url: 'https://a.test/next' });
  assert.equal(api.state(1, site).value, 0);
  assert.equal(api.state(2, site).value, 80);
  assert.equal(api.state(2, 'www.a.test').value, 100);
  browser.tabs.onUpdated.emit(1, { url: 'https://other.test/' });
  assert.equal(api.state(1, site).value, 80);
  api.adjust(1, site, 150);
  browser.tabs.onRemoved.emit(1);
  assert.equal(api.state(1, site).value, 80);
});

test('Concurrent edits, deletion and recovery from storage failure', async () => {
  const { api, browser, stored } = await setup();
  await Promise.all([api.save('a.test', 20), api.save('b.test', 300)]);
  assert.equal(stored().length, 2);
  const write = browser.storage.local.set;
  browser.storage.local.set = async () => {
    throw Error('quota');
  };
  await assert.rejects(api.save('b.test', null));
  assert.equal(api.state(1, 'b.test').value, 300);
  browser.storage.local.set = write;
  await api.save('b.test', null);
  assert.equal(stored().length, 1);
});

test('Embedded players use the top site and skip redundant updates', async () => {
  const { api, browser } = await setup();
  const sent = [];
  const port = {
    name: 'audio',
    sender: { frameId: 2, tab: { id: 5, url: 'https://a.test/' }, url: 'https://b.test/' },
    onMessage: event(),
    onDisconnect: event(),
    postMessage: (value) => sent.push(value),
  };
  browser.runtime.onConnect.emit(port);
  await api.ready;
  await api.save('b.test', 180);
  await api.save('a.test', 80);
  api.adjust(5, 'a.test', 0);
  await api.save('a.test', 60);
  api.adjust(5, 'a.test', null);
  port.onDisconnect.emit();
  api.adjust(5, 'a.test', 200);
  assert.deepEqual(sent, [100, 80, 0, 60]);
});

test('Save from popup checks private mode and live hostname at write time', async () => {
  const { api, browser, stored } = await setup();
  const url = 'https://a.test/confidential?code=example';
  for (const tab of [
    { url, incognito: true },
    { url },
    { url: 'https://b.test/', incognito: false },
  ]) {
    browser.tabs.get = async () => tab;
    await assert.rejects(api.saveFromTab(3, 'a.test', 50));
    assert.equal(stored().length, 0);
  }
  browser.tabs.get = async () => ({ url, incognito: false });
  await api.saveFromTab(3, 'a.test', 50);
  assert.equal(JSON.stringify(stored()), '[["a.test",50]]');
});

test('Queued erase clears saved settings and preserves tab choices', async () => {
  const { api, stored } = await setup([['a.test', 88]]);
  api.adjust(2, 'a.test', 0);
  await Promise.all([api.save('b.test', 150), api.clear()]);
  assert.equal(stored().length, 0);
  assert.equal(api.state(2, 'a.test').value, 0);
  assert.equal(api.state(3, 'a.test').value, 100);
});

test('Read failure never replaces existing settings with empty defaults', async () => {
  let writes = 0;
  const store = runInNewContext(
    readFileSync(new URL('../src/rule-store.js', import.meta.url), 'utf8') + '\ncreateRuleStore',
    { URL },
  );
  const repo = store(
    {
      get: async () => {
        throw Error('read failed');
      },
      set: async () => {
        writes++;
      },
    },
    () => {},
  );
  await assert.rejects(repo.ready);
  await assert.rejects(repo.clear());
  await assert.rejects(repo.save('a.test', 25));
  assert.equal(writes, 0);
});
