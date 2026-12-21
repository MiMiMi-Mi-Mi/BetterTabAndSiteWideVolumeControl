'use strict';

const overrides = new Map();
const framesByTab = new Map();
const rules = createRuleStore(browser.storage.local, refreshRules);

// UI ports carry invalidations only. No URLs, rule lists or audio are broadcast.
const views = new Map();
function notify(view) {
  for (const [port, key] of views) {
    if (key !== view) continue;
    try {
      port.postMessage('refresh');
    } catch {
      views.delete(port);
    }
  }
}

function levels(id, name) {
  return resolveVolume(rules.get(name), overrides.get(id), name);
}

function state(id, name) {
  const frames = framesByTab.get(id);
  const active = [...(frames?.values() ?? [])].filter((frame) => frame.name === name);
  return {
    ...levels(id, name),
    connected: active.some((frame) => frame.top),
    issues: [...new Set(active.map((frame) => frame.issue).filter(Boolean))],
  };
}

function sendLevel(port, frame) {
  const { value } = levels(frame.id, frame.name);
  if (frame.last === value) return;
  try {
    port.postMessage(value);
    frame.last = value;
  } catch {
    frame.drop();
  }
}

function refreshRules() {
  notify('settings');
  for (const [id, frames] of framesByTab) {
    for (const [port, frame] of frames) sendLevel(port, frame);
    notify('popup-' + id);
  }
}

function connectAudio(port) {
  const { tab, frameId, url } = port.sender;
  if (!tab) return;
  const id = tab.id;
  // Never apply an embedded player's own site rule to its parent page.
  const name = host(frameId === 0 ? url : tab.url);
  if (!name) return;
  const frames = framesByTab.get(id) ?? new Map();
  framesByTab.set(id, frames);
  const refresh = () => notify('popup-' + id);
  function drop() {
    frames.delete(port);
    if (!frames.size && framesByTab.get(id) === frames) framesByTab.delete(id);
    refresh();
  }
  const frame = { id, name, top: frameId === 0, drop };
  frames.set(port, frame);
  port.onDisconnect.addListener(drop);
  port.onMessage.addListener((issue) => {
    if (typeof issue !== 'string') return;
    frame.issue = issue.slice(0, 150);
    refresh();
  });
  rules.ready.then(
    () => {
      if (frames.has(port)) {
        sendLevel(port, frame);
        refresh();
      }
    },
    () => {
      frame.issue = 'Saved rules unavailable.';
      refresh();
    },
  );
}

browser.runtime.onConnect.addListener((port) => {
  if (port.name === 'audio') return connectAudio(port);
  if (!/^(settings|popup-\d+)$/.test(port.name)) return;
  if (!port.sender.url?.startsWith(browser.runtime.getURL(''))) return;
  views.set(port, port.name);
  port.onDisconnect.addListener(() => views.delete(port));
  port.postMessage('refresh');
});

browser.tabs.onRemoved.addListener((id) => {
  overrides.delete(id);
  framesByTab.delete(id);
});

browser.tabs.onUpdated.addListener((id, change) => {
  if (change.url && overrides.has(id) && overrides.get(id).name !== host(change.url))
    overrides.delete(id);
});

function adjust(id, name, value) {
  if (value === null) {
    if (overrides.get(id)?.name === name) overrides.delete(id);
  } else if (isVolume(value) && name) overrides.set(id, { name, value });
  else throw new TypeError('Invalid volume');
  for (const [port, frame] of framesByTab.get(id) ?? []) {
    if (frame.name === name) sendLevel(port, frame);
  }
}

// Recheck the live tab before persisting a popup action. It may have navigated.
async function saveFromTab(id, name, value) {
  const tab = await browser.tabs.get(id);
  if (tab.incognito !== false || host(tab.url) !== name || !isVolume(value))
    throw new Error('Cannot save from this tab');
  await rules.save(name, value);
}

window.volumeControl = Object.freeze({
  ready: rules.ready,
  state,
  host,
  adjust,
  saveFromTab,
  save: rules.save,
  list: rules.list,
  clear: rules.clear,
});
