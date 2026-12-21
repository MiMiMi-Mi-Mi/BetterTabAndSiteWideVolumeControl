'use strict';

// The fallback caps native volume. Restore it only if the page hasn't changed it.
function createVolumeCap(report) {
  const EPSILON = 0.00001;
  const MAX_CONFLICTS = 5;
  const CONFLICT_WINDOW_MS = 750;
  const limited = new WeakMap();
  const conflicts = new WeakMap();
  function release(player) {
    conflicts.delete(player);
    const original = limited.get(player);
    if (!original) return;
    limited.delete(player);
    if (Math.abs(player.volume - original.applied) < EPSILON) player.volume = original.before;
  }

  // A native volume cap cannot override a player that continually rewrites it.
  function apply(player, level) {
    const ceiling = Math.min(level / NORMAL_VOLUME, 1);
    const old = limited.get(player);
    if (old && Math.abs(player.volume - old.applied) > EPSILON) {
      limited.delete(player);
      const now = performance.now();
      let tally = conflicts.get(player);
      if (!tally || now - tally.start > CONFLICT_WINDOW_MS) tally = { start: now, count: 0 };
      if (player.volume > ceiling) tally.count++;
      conflicts.set(player, tally);
    }
    const before = limited.get(player)?.before ?? player.volume;
    if (before <= ceiling) {
      release(player);
      report('Limited player · volume cap only, no boost.');
    } else if (conflicts.get(player)?.count >= MAX_CONFLICTS) {
      report('Player controls its own volume. Use its controls or Firefox tab mute.');
    } else {
      if (player.volume !== ceiling) {
        limited.set(player, { before, applied: ceiling });
        player.volume = ceiling;
      }
      report('Limited player · volume cap only, no boost.');
    }
  }

  return {
    apply,
    release,
    has: (player) => limited.has(player),
    retry: (player) => conflicts.delete(player),
  };
}
