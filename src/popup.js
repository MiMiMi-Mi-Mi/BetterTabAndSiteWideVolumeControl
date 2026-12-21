'use strict';

const slider = document.querySelector('#slider');
const boost = document.querySelector('#boost');
const saveButton = document.querySelector('#save');
const resetButton = document.querySelector('#reset');
const notice = document.querySelector('#notice');
const presets = document.querySelectorAll('[data-n]');

document.querySelector('#options').onclick = async () => {
  await browser.runtime.openOptionsPage();
  window.close();
};

function createMeter() {
  const wave = document.querySelector('#wave');
  const bars = Array.from({ length: 29 }, (_, index) => {
    const bar = document.createElement('i');
    const height = Math.abs(Math.sin(index * 0.65) * Math.sin(index * 0.14));
    bar.style.height = 5 + height * 41 + 'px';
    wave.append(bar);
    return bar;
  });
  return (value) => {
    if (value > NORMAL_VOLUME) boost.checked = true;
    slider.max = boost.checked ? MAX_VOLUME : NORMAL_VOLUME;
    slider.value = value;
    slider.setAttribute('aria-valuetext', value + ' percent');
    document.querySelector('output').textContent = value;
    document.querySelector('.warning').hidden = !boost.checked;
    document.body.classList.toggle('hot', value > NORMAL_VOLUME);
    const fill = value / Number(slider.max);
    slider.style.setProperty('--fill', fill * 100 + '%');
    const litCount = Math.round(fill * bars.length);
    bars.forEach((bar, index) => bar.classList.toggle('lit', index < litCount));
    for (const button of presets)
      button.setAttribute('aria-pressed', String(Number(button.dataset.n) === value));
  };
}

function renderSource({ tab, site }) {
  const custom = tab !== undefined;
  const source = document.querySelector('#source');
  source.textContent = site === undefined ? 'Default' : 'Site rule';
  if (custom) source.textContent = 'Tab override';
  resetButton.textContent = site === undefined ? 'Use default' : 'Use site · ' + site + '%';
  resetButton.disabled = !custom;
}

async function start() {
  const api = (await browser.runtime.getBackgroundPage()).volumeControl;
  await api.ready;
  const [tab] = await browser.tabs.query({ currentWindow: true, active: true });
  const name = api.host(tab?.url);
  if (!name) {
    notice.textContent = 'Open a regular website to adjust its volume.';
    return;
  }
  const privateTab = tab.incognito || browser.extension.inIncognitoContext;
  saveButton.hidden = privateTab;
  if (privateTab) notice.textContent = 'Private window · tab changes only';
  browser.tabs.onUpdated.addListener((id, change) => {
    if (id === tab.id && change.url && api.host(change.url) !== name) window.close();
  });
  const hostname = document.querySelector('#host');
  hostname.textContent = hostname.title = name;
  const state = () => api.state(tab.id, name);
  const renderMeter = createMeter();
  let confirmedValue;
  let saving = false;

  function render() {
    const current = state();
    const { value, site, connected, issues } = current;
    renderSource(current);
    renderMeter(value);
    document.querySelector('#status').textContent = connected
      ? issues.join(' ')
      : 'Reload this page to connect. Firefox restricts some pages.';
    if (confirmedValue !== value) confirmedValue = undefined;
    saveButton.disabled = saving || site === value;
    saveButton.textContent =
      site === value ? 'Saved for this site' : 'Save ' + value + '% for this site';
    if (confirmedValue === value) saveButton.textContent = 'Confirm ' + value + '% on every visit';
  }

  function change(value) {
    confirmedValue = undefined;
    api.adjust(tab.id, name, value);
    render();
  }

  slider.oninput = () => change(slider.valueAsNumber);
  for (const button of presets) button.onclick = () => change(Number(button.dataset.n));
  resetButton.onclick = () => {
    boost.checked = false;
    change(null);
  };
  boost.onchange = () => {
    if (!boost.checked && state().value > NORMAL_VOLUME) change(NORMAL_VOLUME);
    else render();
  };

  saveButton.onclick = async () => {
    if (privateTab || saving) return;
    const { value } = state();
    if (value > NORMAL_VOLUME && confirmedValue !== value) {
      confirmedValue = value;
      render();
      return;
    }
    confirmedValue = undefined;
    saving = true;
    saveButton.disabled = true;
    notice.textContent = '';
    try {
      await api.saveFromTab(tab.id, name, value);
      // A newer slider position must win over the completed write.
      if (state().tab === value) api.adjust(tab.id, name, null);
    } catch {
      notice.textContent = 'Could not save this rule.';
    } finally {
      saving = false;
      render();
    }
  };
  const updates = browser.runtime.connect({ name: 'popup-' + tab.id });
  updates.onMessage.addListener(render);
  document.querySelector('main').hidden = false;
  render();
}

start().catch(() => {
  notice.textContent = 'Could not load volume settings.';
});
