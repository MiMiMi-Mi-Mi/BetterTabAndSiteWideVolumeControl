'use strict';

// One writer per Firefox profile. Keep the 1.0.x "sites" array format.
function createRuleStore(storage, onCommit) {
  let rules = new Map();
  const ready = storage.get('sites').then(({ sites }) => {
    if (!Array.isArray(sites)) return;
    for (const pair of sites) {
      if (!Array.isArray(pair)) continue;
      const [name, value] = pair;
      if (isRuleHost(name) && isVolume(value)) rules.set(name, value);
    }
  });

  // Publish only after a successful disk write. One failed edit must not
  // poison the queue, but a failed initial read must never trigger a rewrite.
  let pending = Promise.resolve();
  function commit(edit) {
    const task = pending.then(async () => {
      await ready;
      const next = new Map(rules);
      edit(next);
      await storage.set({ sites: [...next] });
      rules = next;
      onCommit();
    });
    pending = task.catch(() => {});
    return task;
  }

  function save(name, value) {
    return commit((next) => {
      if (!isRuleHost(name) || (value !== null && !isVolume(value))) {
        throw new TypeError('Invalid rule');
      }
      if (value === null) next.delete(name);
      else next.set(name, value);
    });
  }

  return {
    ready,
    get: (name) => rules.get(name),
    list: () => [...rules],
    save,
    clear: () => commit((next) => next.clear()),
  };
}
