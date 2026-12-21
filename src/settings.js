'use strict';

const form = document.querySelector('form');
const domainField = document.querySelector('#domain');
const volumeField = document.querySelector('#amount');
const consent = document.querySelector('#accept');
const notice = document.querySelector('#notice');
const clearButton = document.querySelector('#clear');
const list = document.querySelector('#rules');

function updateWarning() {
  consent.checked = false;
  consent.required = volumeField.valueAsNumber > NORMAL_VOLUME;
  document.querySelector('.warning').hidden = !consent.required;
}

function editRule(name, value) {
  domainField.value = name;
  volumeField.value = value;
  updateWarning();
  volumeField.focus();
  volumeField.select();
}

function ruleRow(name, value, removeRule) {
  const row = document.createElement('div');
  row.className = 'row';
  const label = document.createElement('strong');
  const volume = document.createElement('b');
  label.textContent = name;
  label.title = name;
  volume.textContent = value + '%';

  const edit = document.createElement('button');
  edit.textContent = 'Edit';
  edit.setAttribute('aria-label', 'Edit ' + name);
  edit.onclick = () => editRule(name, value);

  const remove = document.createElement('button');
  remove.textContent = 'Remove';
  remove.setAttribute('aria-label', 'Remove ' + name);
  remove.onclick = () => removeRule(name);
  row.append(label, volume, edit, remove);
  return row;
}

async function start() {
  if (browser.extension.inIncognitoContext) {
    notice.textContent = 'Open settings in a regular window to manage saved websites.';
    return;
  }
  const api = (await browser.runtime.getBackgroundPage()).volumeControl;
  await api.ready;

  function renderRules() {
    const rules = api.list().sort(([a], [b]) => a.localeCompare(b));
    document.querySelector('#count').textContent = rules.length;
    clearButton.hidden = rules.length === 0;
    list.replaceChildren(...rules.map(([name, value]) => ruleRow(name, value, removeRule)));
    if (!rules.length) list.textContent = 'No rules yet. Add your first website above.';
  }

  async function removeRule(name) {
    try {
      await api.save(name, null);
      if (domainField.value === name) {
        form.reset();
        updateWarning();
      }
      notice.textContent = 'Removed ' + name;
    } catch {
      notice.textContent = 'Could not remove the rule.';
    }
  }

  clearButton.onclick = async () => {
    if (!window.confirm('Delete all saved site rules? Current tab overrides will stay active.'))
      return;
    try {
      await api.clear();
      form.reset();
      updateWarning();
      notice.textContent = 'All saved site rules removed.';
    } catch {
      notice.textContent = 'Could not clear the rules.';
    }
  };

  form.onsubmit = async (event) => {
    event.preventDefault();
    const name = parseRuleHost(domainField.value);
    const value = volumeField.valueAsNumber;
    if (!name) {
      notice.textContent = 'Enter a hostname or HTTP(S) link without credentials.';
      return;
    }
    if (!isVolume(value)) return;
    if (value > NORMAL_VOLUME && !consent.checked) {
      updateWarning();
      return;
    }
    domainField.value = name;
    const submit = form.querySelector('button');
    submit.disabled = true;
    try {
      await api.save(name, value);
      notice.textContent = 'Saved ' + name + ' at ' + value + '%';
      if (domainField.value === name && volumeField.valueAsNumber === value) {
        form.reset();
        updateWarning();
      }
    } catch {
      notice.textContent = 'Could not save your rule.';
    } finally {
      submit.disabled = false;
    }
  };

  domainField.oninput = volumeField.oninput = updateWarning;
  updateWarning();
  const updates = browser.runtime.connect({ name: 'settings' });
  updates.onMessage.addListener(renderRules);
  renderRules();
  document.querySelector('main').hidden = false;
}

start().catch(() => {
  notice.textContent = 'Could not load your rules.';
});
